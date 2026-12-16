import { useEffect, useState } from 'react';
import {
  Paper,
  Table,
  Badge,
  Button,
  Group,
  Avatar,
  Text,
  Modal,
  TextInput,
  PasswordInput,
  Select,
  Switch,
  ActionIcon,
  Tooltip,
  Loader,
} from '@mantine/core';
import { UserPlus, Pencil, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { apiFetch } from '../lib/api';
import { useAuth } from '../context/AuthContext';

const BRANCH_ROLES = [
  { value: 'BM', label: 'BM' },
  { value: 'BOM', label: 'BOM' },
  { value: 'BFTM', label: 'BFTM' },
  { value: 'BBC', label: 'BBC' },
  { value: 'CScpv', label: 'CScpv' },
  { value: 'CSR', label: 'CSR' },
  { value: 'BFTS', label: 'BFTS' },
  { value: 'Teller', label: 'Teller' },
  { value: 'PLA', label: 'PLA' },
  { value: 'Admin', label: 'Admin' },
  { value: 'Axa', label: 'Axa' },
  { value: 'Security', label: 'Security' },
  { value: 'Driver', label: 'Driver' },
  { value: 'OB', label: 'OB' },
];

const ROLE_COLOR = {
  BM: 'indigo',
  BOM: 'indigo',
  BFTM: 'cyan',
  BBC: 'cyan',
  CScpv: 'violet',
  CSR: 'teal',
  BFTS: 'teal',
  Teller: 'blue',
  PLA: 'grape',
  Admin: 'orange',
  Axa: 'pink',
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

export default function SettingsPage() {
  const { user } = useAuth();
  const isBm = user?.role === 'BM';

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [createOpened, setCreateOpened] = useState(false);
  const [createForm, setCreateForm] = useState({
    full_name: '',
    email: '',
    password: '',
    role: 'CSR',
  });

  const [editUser, setEditUser] = useState(null);
  const [editForm, setEditForm] = useState({
    full_name: '',
    role: 'CSR',
    password: '',
  });

  const loadUsers = async () => {
    try {
      setLoading(true);
      const res = await apiFetch('/users?all=true');
      setUsers(res.data || []);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const handleCreateUser = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      await apiFetch('/users', {
        method: 'POST',
        body: JSON.stringify(createForm),
      });
      toast.success(
        `Akun ${createForm.full_name} berhasil dibuat dan siap digunakan login.`,
      );
      setCreateForm(INITIAL_CREATE_FORM);
      setCreateOpened(false);
      loadUsers();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const openEditModal = (u) => {
    setEditUser(u);
    setEditForm({
      full_name: u.full_name,
      role: u.role,
      password: '',
    });
  };

  const handleUpdateUser = async (e) => {
    e.preventDefault();
    if (!editUser) return;
    try {
      setSubmitting(true);
      const payload = {
        full_name: editForm.full_name,
        role: editForm.role,
      };
      if (editForm.password.trim()) {
        payload.password = editForm.password.trim();
      }

      await apiFetch(`/users/${editUser.id}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
      toast.success('Data pegawai berhasil diperbarui.');
      setEditUser(null);
      loadUsers();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (targetUser) => {
    if (targetUser.id === user.id) {
      return toast.error('Anda tidak dapat menonaktifkan akun sendiri.');
    }
    try {
      await apiFetch(`/users/${targetUser.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ is_active: !targetUser.is_active }),
      });
      toast.success(
        !targetUser.is_active
          ? `Akun ${targetUser.full_name} diaktifkan kembali.`
          : `Akun ${targetUser.full_name} dinonaktifkan.`,
      );
      loadUsers();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className='space-y-5'>
      <div className='flex flex-wrap items-center justify-between gap-3'>
        <div>
          <h1 className='text-xl font-bold text-slate-900 tracking-tight'>
            Team & Access Management
          </h1>
          <p className='text-sm text-slate-500'>
            Kelola akun dan hak akses tim cabang.
          </p>
        </div>

        {isBm && (
          <Button
            style={{ cursor: 'pointer' }}
            leftSection={<UserPlus size={16} />}
            onClick={() => setCreateOpened(true)}
          >
            Add Team Member
          </Button>
        )}
      </div>

      <Paper withBorder radius='md' className='bg-white overflow-hidden'>
        <Table.ScrollContainer minWidth={600}>
          <Table verticalSpacing='sm' horizontalSpacing='md' highlightOnHover>
            <Table.Thead className='bg-slate-50/80 text-xs uppercase text-slate-500'>
              <Table.Tr>
                <Table.Th>Nama Pegawai</Table.Th>
                <Table.Th>Email Login</Table.Th>
                <Table.Th>Role / Jabatan</Table.Th>
                <Table.Th>Status Akun</Table.Th>
                {isBm && <Table.Th className='text-right'>Aksi</Table.Th>}
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {loading ? (
                <Table.Tr>
                  <Table.Td
                    colSpan={isBm ? 5 : 4}
                    className='py-10 text-center'
                  >
                    <Loader size='sm' />
                  </Table.Td>
                </Table.Tr>
              ) : (
                users.map((u) => {
                  const color = ROLE_COLOR[u.role] || 'gray';
                  const isSelf = u.id === user?.id;
                  return (
                    <Table.Tr
                      key={u.id}
                      className={!u.is_active ? 'opacity-60' : ''}
                    >
                      <Table.Td>
                        <Group gap='sm' wrap='nowrap'>
                          <Avatar
                            color='indigo'
                            radius='xl'
                            size='sm'
                            name={u.full_name}
                          />
                          <div>
                            <Text size='sm' fw={600}>
                              {u.full_name}{' '}
                              {isSelf && (
                                <span className='text-xs font-normal text-indigo-600'>
                                  (Anda)
                                </span>
                              )}
                            </Text>
                          </div>
                        </Group>
                      </Table.Td>
                      <Table.Td>
                        <Text size='sm' c='dimmed'>
                          {u.email}
                        </Text>
                      </Table.Td>
                      <Table.Td>
                        <Badge variant='light' color={color} radius='sm'>
                          {u.role}
                        </Badge>
                      </Table.Td>
                      <Table.Td>
                        {isBm ? (
                          <Switch
                            size='xs'
                            color='teal'
                            checked={u.is_active}
                            disabled={isSelf}
                            onChange={() => handleToggleActive(u)}
                            label={u.is_active ? 'Active' : 'Inactive'}
                          />
                        ) : (
                          <Badge
                            variant='dot'
                            color={u.is_active ? 'teal' : 'gray'}
                          >
                            {u.is_active ? 'Active' : 'Inactive'}
                          </Badge>
                        )}
                      </Table.Td>
                      {isBm && (
                        <Table.Td className='text-right'>
                          <Tooltip label='Edit Profil / Reset Password'>
                            <ActionIcon
                              style={{ cursor: 'pointer' }}
                              variant='subtle'
                              color='gray'
                              onClick={() => openEditModal(u)}
                            >
                              <Pencil size={15} />
                            </ActionIcon>
                          </Tooltip>
                        </Table.Td>
                      )}
                    </Table.Tr>
                  );
                })
              )}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
      </Paper>

      <Modal
        opened={createOpened}
        onClose={() => setCreateOpened(false)}
        title={
          <span className='font-semibold text-slate-900'>
            Add New Team Member
          </span>
        }
        centered
      >
        <form onSubmit={handleCreateUser} className='space-y-3.5'>
          <TextInput
            label='Nama Lengkap Pegawai'
            placeholder='Contoh: Andi Pratama'
            required
            value={createForm.full_name}
            onChange={(e) =>
              setCreateForm({ ...createForm, full_name: e.currentTarget.value })
            }
          />
          <TextInput
            label='Email Kantor / Login'
            type='email'
            placeholder='andi@sikat.id'
            required
            value={createForm.email}
            onChange={(e) =>
              setCreateForm({ ...createForm, email: e.currentTarget.value })
            }
          />
          <PasswordInput
            label='Password Awal'
            description='Minimal 6 karakter. Berikan password ini ke pegawai terkait.'
            placeholder='Minimal 6 karakter'
            required
            minLength={6}
            value={createForm.password}
            onChange={(e) =>
              setCreateForm({ ...createForm, password: e.currentTarget.value })
            }
          />
          <Select
            label='Role / Jabatan'
            required
            searchable
            value={createForm.role}
            onChange={(val) =>
              setCreateForm({ ...createForm, role: val || 'CSR' })
            }
            data={BRANCH_ROLES}
          />

          <Group justify='flex-end' mt='md'>
            <Button
              style={{ cursor: 'pointer' }}
              variant='subtle'
              color='gray'
              onClick={() => setCreateOpened(false)}
            >
              Cancel
            </Button>
            <Button
              style={{ cursor: 'pointer' }}
              type='submit'
              loading={submitting}
            >
              Create Account
            </Button>
          </Group>
        </form>
      </Modal>

      <Modal
        opened={Boolean(editUser)}
        onClose={() => setEditUser(null)}
        title={
          <span className='font-semibold text-slate-900'>
            Edit Team Member — {editUser?.full_name}
          </span>
        }
        centered
      >
        <form onSubmit={handleUpdateUser} className='space-y-3.5'>
          <TextInput
            label='Nama Lengkap'
            required
            value={editForm.full_name}
            onChange={(e) =>
              setEditForm({ ...editForm, full_name: e.currentTarget.value })
            }
          />
          <Select
            label='Role / Jabatan'
            disabled={editUser?.id === user?.id}
            searchable
            value={editForm.role}
            onChange={(val) => setEditForm({ ...editForm, role: val || 'CSR' })}
            data={BRANCH_ROLES}
          />
          <PasswordInput
            label='Reset Password (Opsional)'
            description='Kosongkan jika tidak ingin mengubah password.'
            placeholder='Ketik password baru min. 6 karakter...'
            value={editForm.password}
            onChange={(e) =>
              setEditForm({ ...editForm, password: e.currentTarget.value })
            }
          />

          <Group justify='flex-end' mt='md'>
            <Button
              style={{ cursor: 'pointer' }}
              variant='subtle'
              color='gray'
              onClick={() => setEditUser(null)}
            >
              Cancel
            </Button>
            <Button
              style={{ cursor: 'pointer' }}
              type='submit'
              loading={submitting}
            >
              Save Changes
            </Button>
          </Group>
        </form>
      </Modal>
    </div>
  );
}
