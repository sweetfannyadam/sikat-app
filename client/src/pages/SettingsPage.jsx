import { useEffect, useState } from 'react';
import {
  Paper,
  Tabs,
  NumberInput,
  TextInput,
  Button,
  Group,
  Text,
  Table,
  Badge,
  Loader,
} from '@mantine/core';
import { Target, Users, Save } from 'lucide-react';
import { toast } from 'sonner';
import { apiFetch } from '../lib/api';
import { useAuth } from '../context/AuthContext';

const TARGET_FIELDS = [
  {
    code: 'DPK_WHOLESALE',
    label: 'Target Total DPK Wholesale',
    type: 'NOMINAL',
  },
  {
    code: 'CASA_WHOLESALE',
    label: 'Target Total CASA Wholesale',
    type: 'NOMINAL',
  },
  { code: 'GIRO_WHOLESALE', label: 'Target Giro Wholesale', type: 'NOMINAL' },
  {
    code: 'TABUNGAN_WHOLESALE',
    label: 'Target Tabungan Wholesale',
    type: 'NOMINAL',
  },
  {
    code: 'DEPOSITO_WHOLESALE',
    label: 'Target Deposito Wholesale',
    type: 'NOMINAL',
  },
  { code: 'DPK_RETAIL', label: 'Target Total DPK Retail', type: 'NOMINAL' },
  { code: 'CASA_RETAIL', label: 'Target Total CASA Retail', type: 'NOMINAL' },
  { code: 'GIRO_RETAIL', label: 'Target Giro Retail', type: 'NOMINAL' },
  { code: 'TABUNGAN_RETAIL', label: 'Target Tabungan Retail', type: 'NOMINAL' },
  { code: 'DEPOSITO_RETAIL', label: 'Target Deposito Retail', type: 'NOMINAL' },
  {
    code: 'MBANKING_UNIT',
    label: 'Target Akuisisi m-Banking (NOA)',
    type: 'UNIT',
  },
  { code: 'KOPRA_UNIT', label: 'Target Akuisisi Kopra (NOA)', type: 'UNIT' },
  {
    code: 'QRIS_UNIT',
    label: 'Target Merchant QRIS / EDC (NOA)',
    type: 'UNIT',
  },
  {
    code: 'PAYROLL_UNIT',
    label: 'Target Akuisisi Payroll (NOA)',
    type: 'UNIT',
  },
];

export default function SettingsPage() {
  const { user } = useAuth();
  const isKacab = user?.role === 'KACAB';

  const now = new Date();
  const defaultMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

  const [month, setMonth] = useState(defaultMonth);
  const [values, setValues] = useState({});
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadSettings = async () => {
    try {
      setLoading(true);
      const [tgRes, usRes] = await Promise.all([
        apiFetch(`/targets?month=${month}`),
        apiFetch('/users'),
      ]);
      const map = {};
      (tgRes.data || []).forEach((t) => {
        map[t.metric_code] = Number(t.target_value) || 0;
      });
      setValues(map);
      setUsers(usRes.data || []);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSettings();
  }, [month]);

  const handleSaveTargets = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      const payload = TARGET_FIELDS.map((f) => ({
        metric_code: f.code,
        target_value: Number(values[f.code]) || 0,
      }));
      await apiFetch('/targets', {
        method: 'PUT',
        body: JSON.stringify({ period_month: month, targets: payload }),
      });
      toast.success(`Target cabang periode ${month} berhasil disimpan.`);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className='space-y-5'>
      <div>
        <h1 className='text-xl font-bold text-slate-900 tracking-tight'>
          Branch Settings
        </h1>
        <p className='text-sm text-slate-500'>
          Pengaturan target bisnis Funding bulanan dan daftar tim cabang.
        </p>
      </div>

      <Tabs defaultValue='targets'>
        <Tabs.List>
          <Tabs.Tab value='targets' leftSection={<Target size={15} />}>
            Target Bisnis Funding
          </Tabs.Tab>
          <Tabs.Tab value='users' leftSection={<Users size={15} />}>
            Daftar Pegawai Cabang
          </Tabs.Tab>
        </Tabs.List>

        <Tabs.Panel value='targets' pt='md'>
          <Paper withBorder p='lg' radius='md' className='bg-white'>
            <form onSubmit={handleSaveTargets} className='space-y-5'>
              <Group justify='space-between'>
                <div>
                  <Text fw={600} size='sm'>
                    Periode Target Bulanan
                  </Text>
                  <Text size='xs' c='dimmed'>
                    {isKacab
                      ? 'Isi target cabang lalu klik Simpan Target.'
                      : 'Hanya Kacab yang dapat mengubah angka target.'}
                  </Text>
                </div>
                <TextInput
                  type='month'
                  size='xs'
                  value={month}
                  onChange={(e) =>
                    setMonth(e.currentTarget.value || defaultMonth)
                  }
                />
              </Group>

              {loading ? (
                <div className='py-8 flex justify-center'>
                  <Loader size='sm' />
                </div>
              ) : (
                <div className='grid grid-cols-1 sm:grid-cols-2 gap-4'>
                  {TARGET_FIELDS.map((f) => (
                    <NumberInput
                      key={f.code}
                      label={f.label}
                      disabled={!isKacab}
                      min={0}
                      hideControls
                      thousandSeparator='.'
                      decimalSeparator=','
                      prefix={f.type === 'NOMINAL' ? 'Rp ' : ''}
                      suffix={f.type === 'UNIT' ? ' NOA' : ''}
                      value={values[f.code] ?? 0}
                      onChange={(val) =>
                        setValues((p) => ({ ...p, [f.code]: val }))
                      }
                    />
                  ))}
                </div>
              )}

              {isKacab && (
                <Group justify='flex-end'>
                  <Button
                    type='submit'
                    loading={saving}
                    leftSection={<Save size={15} />}
                  >
                    Simpan Target
                  </Button>
                </Group>
              )}
            </form>
          </Paper>
        </Tabs.Panel>

        <Tabs.Panel value='users' pt='md'>
          <Paper withBorder radius='md' className='bg-white overflow-hidden'>
            <Table verticalSpacing='sm' horizontalSpacing='md'>
              <Table.Thead className='bg-slate-50 text-xs uppercase text-slate-500'>
                <Table.Tr>
                  <Table.Th>Nama Pegawai</Table.Th>
                  <Table.Th>Email</Table.Th>
                  <Table.Th>Role</Table.Th>
                  <Table.Th>Status</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {users.map((u) => (
                  <Table.Tr key={u.id}>
                    <Table.Td className='font-medium text-sm'>
                      {u.full_name}
                    </Table.Td>
                    <Table.Td className='text-sm text-slate-600'>
                      {u.email}
                    </Table.Td>
                    <Table.Td>
                      <Badge variant='light' color='indigo'>
                        {u.role}
                      </Badge>
                    </Table.Td>
                    <Table.Td>
                      <Badge
                        variant='dot'
                        color={u.is_active ? 'teal' : 'gray'}
                      >
                        {u.is_active ? 'Active' : 'Inactive'}
                      </Badge>
                    </Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          </Paper>
        </Tabs.Panel>
      </Tabs>
    </div>
  );
}
