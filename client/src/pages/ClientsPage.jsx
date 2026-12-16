import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Paper,
  Table,
  Badge,
  Button,
  TextInput,
  SegmentedControl,
  Modal,
  Select,
  MultiSelect,
  Group,
  Avatar,
  Text,
  Loader,
  CloseButton,
} from '@mantine/core';
import { useDebouncedValue } from '@mantine/hooks';
import { Plus, Search, Users } from 'lucide-react';
import { toast } from 'sonner';
import { apiFetch } from '../lib/api';
import { formatDate } from '../lib/format';
import { useAuth } from '../context/AuthContext';

const PRIVILEGED_ROLES = ['BM'];
const PROD_OPTIONS = [
  'Giro',
  'Tabungan',
  'Deposito',
  'm-Banking',
  'Kopra',
  'QRIS',
  'Payroll',
];

const renderStatusBadge = (status) => {
  if (status === 'OVERDUE')
    return (
      <Badge color='red' variant='light' radius='sm'>
        Overdue
      </Badge>
    );
  if (status === 'TODAY')
    return (
      <Badge color='yellow' variant='light' radius='sm'>
        Due Today
      </Badge>
    );
  if (status === 'UPCOMING')
    return (
      <Badge color='teal' variant='light' radius='sm'>
        Scheduled
      </Badge>
    );
  return (
    <Badge color='gray' variant='light' radius='sm'>
      No Schedule
    </Badge>
  );
};

export default function ClientsPage() {
  const { user } = useAuth();
  const isPrivileged = PRIVILEGED_ROLES.includes(user?.role);

  const [clients, setClients] = useState([]);
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');
  const [debouncedSearch] = useDebouncedValue(search, 350);
  const [segment, setSegment] = useState('');
  const [selectedPicId, setSelectedPicId] = useState('');
  const [loading, setLoading] = useState(true);
  const [opened, setOpened] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const initialForm = {
    name: '',
    segment: 'WHOLESALE',
    pic_name: '',
    pic_phone: '',
    address: '',
    assigned_to: user?.id || '',
    existing_products: [],
  };
  const [form, setForm] = useState(initialForm);

  const loadData = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (debouncedSearch) params.set('search', debouncedSearch);
      if (segment) params.set('segment', segment);
      if (isPrivileged && selectedPicId) params.set('picId', selectedPicId);

      const requests = [apiFetch(`/clients?${params.toString()}`)];
      if (isPrivileged && users.length === 0) requests.push(apiFetch('/users'));

      const [clRes, usRes] = await Promise.all(requests);
      setClients(clRes.data || []);
      if (usRes) setUsers(usRes.data || []);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [segment, debouncedSearch, selectedPicId]);

  const openCreateModal = () => {
    setForm({ ...initialForm, assigned_to: user?.id || '' });
    setOpened(true);
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      await apiFetch('/clients', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          assigned_to: isPrivileged ? form.assigned_to || user.id : user.id,
        }),
      });
      toast.success('Client berhasil ditambahkan ke pipeline.');
      setOpened(false);
      loadData();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const userOptions = [
    { value: user.id, label: `${user.full_name} (Saya - ${user.role})` },
    ...users
      .filter((u) => u.id !== user.id)
      .map((u) => ({ value: u.id, label: `${u.full_name} (${u.role})` })),
  ];

  const getAssignedRmLabel = (client) => {
    if (client.assigned_users?.length > 0) {
      return client.assigned_users.map((u) => u.full_name).join(', ');
    }
    return client.pic_user?.full_name || '-';
  };

  return (
    <div className='space-y-5'>
      <div className='flex flex-wrap items-center justify-between gap-3'>
        <div>
          <h1 className='text-xl font-bold text-slate-900 tracking-tight'>
            Clients & Pipeline
          </h1>
          <p className='text-sm text-slate-500'>
            Kelola portofolio nasabah cabang, Assigned RM, dan status follow-up.
          </p>
        </div>
        <Button leftSection={<Plus size={16} />} onClick={openCreateModal}>
          Add Client
        </Button>
      </div>

      {/* Live Search, Filter PIC Cabang & Segment Filter */}
      <Paper
        withBorder
        p='sm'
        radius='md'
        className='bg-white flex flex-wrap items-center justify-between gap-3'
      >
        <div className='flex flex-wrap items-center gap-2.5 flex-1 min-w-[260px]'>
          <div className='flex-1 min-w-[220px] max-w-sm'>
            <TextInput
              placeholder='Cari nasabah, Key Person (PIC), atau alamat...'
              leftSection={<Search size={15} className='text-slate-400' />}
              rightSection={
                search ? (
                  <CloseButton size='sm' onClick={() => setSearch('')} />
                ) : null
              }
              value={search}
              onChange={(e) => setSearch(e.currentTarget.value)}
            />
          </div>

          {isPrivileged && (
            <Select
              placeholder='Semua PIC Cabang'
              searchable
              clearable
              leftSection={<Users size={15} className='text-slate-400' />}
              value={selectedPicId || null}
              onChange={(val) => setSelectedPicId(val || '')}
              data={users.map((u) => ({
                value: u.id,
                label: `${u.full_name} (${u.role})`,
              }))}
              className='w-full sm:w-56'
            />
          )}
        </div>

        <SegmentedControl
          size='xs'
          value={segment}
          onChange={setSegment}
          data={[
            { label: 'All Segments', value: '' },
            { label: 'Wholesale', value: 'WHOLESALE' },
            { label: 'Retail', value: 'RETAIL' },
          ]}
        />
      </Paper>

      {/* Tabel Portofolio (Mobile Scrollable) */}
      <Paper withBorder radius='md' className='bg-white overflow-hidden'>
        <Table.ScrollContainer minWidth={720}>
          <Table verticalSpacing='sm' horizontalSpacing='md' highlightOnHover>
            <Table.Thead className='bg-slate-50/80 text-xs uppercase text-slate-500'>
              <Table.Tr>
                <Table.Th>Client Name</Table.Th>
                <Table.Th>Segment</Table.Th>
                <Table.Th>Key Person (PIC)</Table.Th>
                <Table.Th>Assigned RM</Table.Th>
                <Table.Th>Last Touch</Table.Th>
                <Table.Th>Follow-up Status</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {loading ? (
                <Table.Tr>
                  <Table.Td colSpan={6} className='py-10 text-center'>
                    <Loader size='sm' />
                  </Table.Td>
                </Table.Tr>
              ) : clients.length === 0 ? (
                <Table.Tr>
                  <Table.Td
                    colSpan={6}
                    className='py-10 text-center text-slate-400 text-sm'
                  >
                    Tidak ada nasabah yang cocok dengan filter.
                  </Table.Td>
                </Table.Tr>
              ) : (
                clients.map((c) => (
                  <Table.Tr key={c.id}>
                    <Table.Td>
                      <Group gap='sm' wrap='nowrap'>
                        <Avatar
                          color='indigo'
                          radius='md'
                          name={c.name}
                          size='sm'
                        />
                        <div>
                          <Link
                            to={`/nasabah/${c.id}`}
                            className='font-semibold text-sm text-slate-900 hover:text-indigo-600 transition-colors'
                          >
                            {c.name}
                          </Link>
                          {c.address && (
                            <Text size='xs' c='dimmed' lineClamp={1}>
                              {c.address}
                            </Text>
                          )}
                        </div>
                      </Group>
                    </Table.Td>
                    <Table.Td>
                      <Badge
                        variant='dot'
                        color={c.segment === 'WHOLESALE' ? 'indigo' : 'cyan'}
                        size='sm'
                      >
                        {c.segment}
                      </Badge>
                    </Table.Td>
                    <Table.Td>
                      <Text size='sm' fw={500}>
                        {c.pic_name || '-'}
                      </Text>
                      {c.pic_phone && (
                        <Text size='xs' c='dimmed'>
                          {c.pic_phone}
                        </Text>
                      )}
                    </Table.Td>
                    <Table.Td>
                      <Text size='sm' c='dimmed'>
                        {getAssignedRmLabel(c)}
                      </Text>
                    </Table.Td>
                    <Table.Td>
                      <Text size='sm' c='dimmed'>
                        {formatDate(c.last_contact_date)}
                      </Text>
                    </Table.Td>
                    <Table.Td>{renderStatusBadge(c.deadline_status)}</Table.Td>
                  </Table.Tr>
                ))
              )}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
      </Paper>

      {/* Modal Add Client */}
      <Modal
        opened={opened}
        onClose={() => setOpened(false)}
        title={
          <span className='font-semibold text-slate-900'>
            Add New Client / Prospect
          </span>
        }
        size='lg'
        centered
      >
        <form onSubmit={handleCreate} className='space-y-3.5'>
          <div className='grid grid-cols-1 sm:grid-cols-3 gap-3'>
            <div className='sm:col-span-2'>
              <TextInput
                label='Client / Company Name'
                placeholder='PT Arunika Logistik Nusantara'
                required
                value={form.name}
                onChange={(e) =>
                  setForm({ ...form, name: e.currentTarget.value })
                }
              />
            </div>
            <Select
              label='Segment'
              required
              value={form.segment}
              onChange={(val) =>
                setForm({ ...form, segment: val || 'WHOLESALE' })
              }
              data={[
                { value: 'WHOLESALE', label: 'Wholesale' },
                { value: 'RETAIL', label: 'Retail' },
              ]}
            />
          </div>

          <div className='grid grid-cols-1 sm:grid-cols-2 gap-3'>
            <TextInput
              label='Key Person / PIC'
              placeholder='Ibu Rina (Finance Manager)'
              value={form.pic_name}
              onChange={(e) =>
                setForm({ ...form, pic_name: e.currentTarget.value })
              }
            />
            <TextInput
              label='Phone / WhatsApp'
              placeholder='0812xxxxxxx'
              value={form.pic_phone}
              onChange={(e) =>
                setForm({ ...form, pic_phone: e.currentTarget.value })
              }
            />
          </div>

          <TextInput
            label='Address / Area'
            placeholder='Gedung Wisma Alia, Gambir'
            value={form.address}
            onChange={(e) =>
              setForm({ ...form, address: e.currentTarget.value })
            }
          />

          {isPrivileged && (
            <Select
              label='Assigned RM'
              description='Khusus BM: pilih RM yang bertanggung jawab mengelola nasabah ini.'
              searchable
              value={form.assigned_to}
              onChange={(val) =>
                setForm({ ...form, assigned_to: val || user.id })
              }
              data={userOptions}
            />
          )}

          <MultiSelect
            label='Existing Product Holding'
            placeholder='Pilih produk eksisting...'
            data={PROD_OPTIONS}
            value={form.existing_products}
            onChange={(val) => setForm({ ...form, existing_products: val })}
            searchable
            clearable
          />

          <Group justify='flex-end' mt='md'>
            <Button
              variant='subtle'
              color='gray'
              onClick={() => setOpened(false)}
            >
              Cancel
            </Button>
            <Button type='submit' loading={submitting}>
              Save Client
            </Button>
          </Group>
        </form>
      </Modal>
    </div>
  );
}
