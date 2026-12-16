import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Paper,
  Table,
  Badge,
  Button,
  TextInput,
  SegmentedControl,
  Modal,
  MultiSelect,
  Select,
  Group,
  Avatar,
  Text,
  Loader,
} from '@mantine/core';
import { Plus, Search } from 'lucide-react';
import { toast } from 'sonner';
import { apiFetch } from '../lib/api';
import { formatDate } from '../lib/format';
import { useAuth } from '../context/AuthContext';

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
        Terlambat
      </Badge>
    );
  if (status === 'TODAY')
    return (
      <Badge color='yellow' variant='light' radius='sm'>
        Hari Ini
      </Badge>
    );
  if (status === 'UPCOMING')
    return (
      <Badge color='teal' variant='light' radius='sm'>
        Terjadwal
      </Badge>
    );
  return (
    <Badge color='gray' variant='light' radius='sm'>
      Belum Ada Jadwal
    </Badge>
  );
};

const INITIAL_CREATE_FORM = {
  full_name: '',
  email: '',
  password: '',
  role: 'PEGAWAI',
};

const openCreateModal = () => {
  setCreateForm(INITIAL_CREATE_FORM);
  setCreateOpened(true);
};
const PRIVILEGED_ROLES = ['BM'];

export default function ClientsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const isPrivilegedRole = user?.role && PRIVILEGED_ROLES.includes(user.role);

  const [clients, setClients] = useState([]);
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');
  const [segment, setSegment] = useState('');
  const [loading, setLoading] = useState(true);
  const [opened, setOpened] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const initialForm = {
    name: '',
    segment: 'WHOLESALE',
    pic_name: '',
    pic_phone: '',
    address: '',
    assigned_user_ids: user?.id ? [user.id] : [],
    existing_products: [],
  };
  const [form, setForm] = useState(initialForm);

  const loadData = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      if (segment) params.set('segment', segment);

      const requests = [apiFetch(`/clients?${params.toString()}`)];
      if (isPrivilegedRole) requests.push(apiFetch('/users'));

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
  }, [segment]);

  const openCreateModal = () => {
    setForm({
      ...initialForm,
      assigned_user_ids: user?.id ? [user.id] : [],
    });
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
          // Selain BM, otomatis kunci assignee ke diri sendiri
          assigned_user_ids: isPrivilegedRole
            ? form.assigned_user_ids
            : [user.id],
        }),
      });
      toast.success('Nasabah berhasil ditambahkan.');
      setCreateForm(INITIAL_CREATE_FORM);
      setOpened(false);
      loadData();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const userOptions = [
    { value: user.id, label: `${user.full_name} (Saya - BM)` },
    ...users
      .filter((u) => u.id !== user.id)
      .map((u) => ({ value: u.id, label: `${u.full_name} (${u.role})` })),
  ];

  return (
    <div className='space-y-5'>
      <div className='flex flex-wrap items-center justify-between gap-3'>
        <div>
          <h1 className='text-xl font-bold text-slate-900 tracking-tight'>
            Nasabah & Prospek
          </h1>
          <p className='text-sm text-slate-500'>
            Kelola portofolio nasabah cabang dan pantau tenggat tindak lanjut.
          </p>
        </div>
        <Button
          style={{ cursor: 'pointer' }}
          leftSection={<Plus size={16} />}
          onClick={openCreateModal}
        >
          Tambah Nasabah
        </Button>
      </div>

      {/* Filter Bar Modern */}
      <Paper
        withBorder
        p='sm'
        radius='md'
        className='bg-white flex flex-wrap items-center justify-between gap-3'
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            loadData();
          }}
          className='flex-1 min-w-60] max-w-sm'
        >
          <TextInput
            placeholder='Cari nama nasabah lalu tekan Enter...'
            leftSection={<Search size={15} className='text-slate-400' />}
            value={search}
            onChange={(e) => setSearch(e.currentTarget.value)}
          />
        </form>

        <SegmentedControl
          size='xs'
          value={segment}
          onChange={setSegment}
          data={[
            { label: 'Semua Segmen', value: '' },
            { label: 'Wholesale', value: 'WHOLESALE' },
            { label: 'Retail', value: 'RETAIL' },
          ]}
        />
      </Paper>

      {/* Tabel Mantine Bersih */}
      <Paper withBorder radius='md' className='bg-white overflow-hidden'>
        <Table.ScrollContainer minWidth={600}>
          <Table verticalSpacing='sm' horizontalSpacing='md' highlightOnHover>
            <Table.Thead className='bg-slate-50/80 text-xs uppercase text-slate-500'>
              <Table.Tr>
                <Table.Th>Nasabah</Table.Th>
                <Table.Th>Segmen</Table.Th>
                <Table.Th>Kontak PIC</Table.Th>
                <Table.Th>PIC Cabang (RM)</Table.Th>
                <Table.Th>Kontak Terakhir</Table.Th>
                <Table.Th>Status Tenggat</Table.Th>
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
                    Belum ada data nasabah yang sesuai filter.
                  </Table.Td>
                </Table.Tr>
              ) : (
                clients.map((c) => (
                  <Table.Tr
                    key={c.id}
                    className='client-table-row'
                    onClick={() => navigate(`/nasabah/${c.id}`)}
                    onKeyDown={(event) => {
                      if (
                        event.key === 'Enter' &&
                        event.target === event.currentTarget
                      ) {
                        navigate(`/nasabah/${c.id}`);
                      }
                    }}
                    tabIndex={0}
                    aria-label={`Buka detail nasabah ${c.name}`}
                  >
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
                            onClick={(event) => event.stopPropagation()}
                            className='client-table-name font-semibold text-sm text-slate-900 transition-colors'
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
                        {c.assigned_users?.length
                          ? c.assigned_users
                              .map((assignedUser) => assignedUser.full_name)
                              .join(', ')
                          : c.pic_user?.full_name || '-'}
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

      {/* Modal Tambah Nasabah (Tidak hilang lagi saat pindah tab) */}
      <Modal
        opened={opened}
        onClose={() => setOpened(false)}
        title={
          <span className='font-semibold text-slate-900'>
            Tambah Nasabah / Prospek Baru
          </span>
        }
        size='lg'
        centered
      >
        <form onSubmit={handleCreate} className='space-y-3.5'>
          <div className='grid grid-cols-1 sm:grid-cols-3 gap-3'>
            <div className='sm:col-span-2'>
              <TextInput
                label='Nama Perusahaan / Nasabah'
                placeholder='PT Arunika Logistik Nusantara'
                required
                value={form.name}
                onChange={(e) =>
                  setForm({ ...form, name: e.currentTarget.value })
                }
              />
            </div>
            <Select
              label='Segmen'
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
              label='Nama PIC Nasabah'
              placeholder='Ibu Rina (Finance)'
              value={form.pic_name}
              onChange={(e) =>
                setForm({ ...form, pic_name: e.currentTarget.value })
              }
            />
            <TextInput
              label='No. Telepon / WhatsApp'
              placeholder='0812xxxxxxx'
              value={form.pic_phone}
              onChange={(e) =>
                setForm({ ...form, pic_phone: e.currentTarget.value })
              }
            />
          </div>

          <TextInput
            label='Alamat Lokasi'
            placeholder='Gedung Wisma Alia, Gambir'
            value={form.address}
            onChange={(e) =>
              setForm({ ...form, address: e.currentTarget.value })
            }
          />

          {/* Hanya muncul jika yang login adalah BM */}
          {isPrivilegedRole && (
            <MultiSelect
              label='PIC Cabang (RM Penanggung Jawab)'
              description='Pilih beberapa pegawai, atau kosongkan jika PIC belum ditentukan.'
              searchable
              clearable
              value={form.assigned_user_ids}
              onChange={(val) => setForm({ ...form, assigned_user_ids: val })}
              data={userOptions}
            />
          )}

          <MultiSelect
            label='Produk Eksisting yang Sudah Dimiliki'
            placeholder='Pilih produk jika sudah ada...'
            data={PROD_OPTIONS}
            value={form.existing_products}
            onChange={(val) => setForm({ ...form, existing_products: val })}
            searchable
            clearable
          />

          <Group justify='flex-end' mt='md'>
            <Button
              style={{ cursor: 'pointer' }}
              variant='subtle'
              color='gray'
              onClick={() => setOpened(false)}
            >
              Batal
            </Button>
            <Button
              style={{ cursor: 'pointer' }}
              type='submit'
              loading={submitting}
            >
              Simpan Nasabah
            </Button>
          </Group>
        </form>
      </Modal>
    </div>
  );
}
