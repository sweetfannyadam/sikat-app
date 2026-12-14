import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Paper,
  Badge,
  Group,
  Text,
  Progress,
  Select,
  TextInput,
  SimpleGrid,
  Loader,
  Button,
  Alert,
} from '@mantine/core';
import {
  AlertCircle,
  TrendingUp,
  Users,
  ArrowRight,
  Settings,
} from 'lucide-react';
import { toast } from 'sonner';
import { apiFetch } from '../lib/api';
import { formatRupiah } from '../lib/format';
import { useAuth } from '../context/AuthContext';

const VOLUME_SECTIONS = [
  {
    segment: 'WHOLESALE',
    title: 'Wholesale Funding',
    color: 'indigo',
    topline: [
      {
        code: 'DPK_WHOLESALE',
        label: 'Total DPK Wholesale',
        sub: 'CASA + Deposito Wholesale',
      },
      {
        code: 'CASA_WHOLESALE',
        label: 'Total CASA Wholesale',
        sub: 'Giro + Tabungan Wholesale',
      },
    ],
    breakdown: [
      { code: 'GIRO_WHOLESALE', label: 'Giro Wholesale' },
      { code: 'TABUNGAN_WHOLESALE', label: 'Tabungan Wholesale' },
      { code: 'DEPOSITO_WHOLESALE', label: 'Deposito Wholesale' },
    ],
  },
  {
    segment: 'RETAIL',
    title: 'Retail Funding',
    color: 'cyan',
    topline: [
      {
        code: 'DPK_RETAIL',
        label: 'Total DPK Retail',
        sub: 'CASA + Deposito Retail',
      },
      {
        code: 'CASA_RETAIL',
        label: 'Total CASA Retail',
        sub: 'Giro + Tabungan Retail',
      },
    ],
    breakdown: [
      { code: 'GIRO_RETAIL', label: 'Giro Retail' },
      { code: 'TABUNGAN_RETAIL', label: 'Tabungan Retail' },
      { code: 'DEPOSITO_RETAIL', label: 'Deposito Retail' },
    ],
  },
];

const NOA_METRICS = [
  { code: 'MBANKING_UNIT', label: 'Akuisisi m-Banking' },
  { code: 'KOPRA_UNIT', label: 'Akuisisi Kopra' },
  { code: 'QRIS_UNIT', label: 'Merchant QRIS / EDC' },
  { code: 'PAYROLL_UNIT', label: 'Akuisisi Payroll' },
];

const calcPct = (real, target) => {
  if (!target || target <= 0) return 0;
  return Math.min(100, Math.round((real / target) * 100));
};

export default function DashboardPage() {
  const { user } = useAuth();
  const isManager = ['KACAB', 'BFTM'].includes(user?.role);

  const now = new Date();
  const defaultMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

  const [month, setMonth] = useState(defaultMonth);
  const [selectedUser, setSelectedUser] = useState('');
  const [users, setUsers] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadDashboard = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({ month });
      if (isManager && selectedUser) params.set('userId', selectedUser);

      const reqs = [apiFetch(`/dashboard/summary?${params.toString()}`)];
      if (isManager && users.length === 0) reqs.push(apiFetch('/users'));

      const [sumRes, usRes] = await Promise.all(reqs);
      setSummary(sumRes);
      if (usRes) setUsers(usRes.data || []);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, [month, selectedUser]);

  const realized = summary?.realized || {};
  const targets = summary?.targets || {};
  const hasAnyTarget = Object.values(targets).some((v) => Number(v) > 0);

  return (
    <div className='space-y-6'>
      {/* Header & Filter Periode */}
      <div className='flex flex-wrap items-center justify-between gap-4'>
        <div>
          <h1 className='text-xl font-bold text-slate-900 tracking-tight'>
            Funding Performance Dashboard
          </h1>
          <p className='text-sm text-slate-500'>
            Realisasi otomatis teragregasi dari Call Report (Giro + Tabungan =
            CASA, CASA + Deposito = DPK).
          </p>
        </div>

        <Group gap='sm'>
          {isManager && (
            <Select
              size='xs'
              placeholder='Semua RM / Pegawai'
              clearable
              leftSection={<Users size={14} />}
              value={selectedUser}
              onChange={(val) => setSelectedUser(val || '')}
              data={users.map((u) => ({
                value: u.id,
                label: `${u.full_name} (${u.role})`,
              }))}
              className='w-52'
            />
          )}
          <TextInput
            size='xs'
            type='month'
            value={month}
            onChange={(e) => setMonth(e.currentTarget.value || defaultMonth)}
          />
        </Group>
      </div>

      {loading ? (
        <div className='py-16 flex justify-center'>
          <Loader size='sm' />
        </div>
      ) : (
        <>
          {/* Alert Overdue Action Items */}
          {summary?.overdue_next_steps > 0 && (
            <Alert
              color='red'
              variant='light'
              radius='md'
              icon={<AlertCircle size={18} />}
            >
              <div className='flex flex-wrap items-center justify-between gap-2'>
                <Text size='sm' fw={500} c='red.9'>
                  Terdapat{' '}
                  <b>{summary.overdue_next_steps} Action Items (Next Step)</b>{' '}
                  yang melewati batas waktu (Overdue).
                </Text>
                <Button
                  component={Link}
                  to='/tindak-lanjut'
                  size='compact-xs'
                  color='red'
                  variant='subtle'
                  rightSection={<ArrowRight size={13} />}
                >
                  Lihat Action Items
                </Button>
              </div>
            </Alert>
          )}

          {/* Info jika Kacab belum mengisi target bulan ini */}
          {!hasAnyTarget && user?.role === 'KACAB' && (
            <Paper
              withBorder
              p='md'
              radius='md'
              className='bg-indigo-50/50 border-indigo-200 flex flex-wrap items-center justify-between gap-3'
            >
              <div>
                <Text size='sm' fw={600} c='indigo.9'>
                  Target cabang periode {month} belum diatur
                </Text>
                <Text size='xs' c='indigo.7'>
                  Atur target bulanan DPK, CASA, dan NOA agar persentase
                  pencapaian tampil akurat.
                </Text>
              </div>
              <Button
                component={Link}
                to='/pengaturan'
                size='xs'
                variant='light'
                leftSection={<Settings size={14} />}
              >
                Atur Target Sekarang
              </Button>
            </Paper>
          )}

          {/* Volume Funding: Wholesale & Retail */}
          <div className='grid grid-cols-1 lg:grid-cols-2 gap-6'>
            {VOLUME_SECTIONS.map((sec) => (
              <Paper
                key={sec.segment}
                withBorder
                p='lg'
                radius='md'
                className='bg-white space-y-5'
              >
                <Group justify='space-between'>
                  <Group gap='xs'>
                    <TrendingUp size={18} className='text-indigo-600' />
                    <Text fw={700} size='md'>
                      {sec.title}
                    </Text>
                  </Group>
                  <Badge variant='light' color={sec.color}>
                    {sec.segment}
                  </Badge>
                </Group>

                {/* Kartu Utama DPK & CASA */}
                <div className='space-y-3'>
                  {sec.topline.map((m) => {
                    const real = realized[m.code] || 0;
                    const tgt = targets[m.code] || 0;
                    const pct = calcPct(real, tgt);
                    return (
                      <div
                        key={m.code}
                        className='bg-slate-50 border border-slate-200/70 rounded-lg p-3.5 space-y-2'
                      >
                        <div className='flex items-baseline justify-between gap-2'>
                          <div>
                            <Text size='xs' fw={600} c='dimmed'>
                              {m.label}
                            </Text>
                            <p className='text-lg font-bold text-slate-900'>
                              {formatRupiah(real)}
                            </p>
                          </div>
                          <div className='text-right'>
                            <Badge
                              size='sm'
                              variant='light'
                              color={pct >= 100 ? 'teal' : sec.color}
                            >
                              {tgt > 0 ? `${pct}%` : 'No Target'}
                            </Badge>
                            <Text size='xs' c='dimmed' mt={2}>
                              Target: {tgt > 0 ? formatRupiah(tgt) : '-'}
                            </Text>
                          </div>
                        </div>
                        <Progress
                          value={pct}
                          color={pct >= 100 ? 'teal' : sec.color}
                          size='md'
                          radius='xl'
                        />
                      </div>
                    );
                  })}
                </div>

                {/* Breakdown Komponen Giro, Tabungan, Deposito */}
                <div className='border-t border-slate-100 pt-3 space-y-3'>
                  <Text size='xs' fw={700} c='dimmed' tt='uppercase'>
                    Product Breakdown
                  </Text>
                  {sec.breakdown.map((b) => {
                    const real = realized[b.code] || 0;
                    const tgt = targets[b.code] || 0;
                    const pct = calcPct(real, tgt);
                    return (
                      <div key={b.code} className='space-y-1'>
                        <div className='flex justify-between text-xs'>
                          <span className='font-medium text-slate-700'>
                            {b.label}
                          </span>
                          <span className='text-slate-600'>
                            <b className='text-slate-900'>
                              {formatRupiah(real)}
                            </b>
                            {tgt > 0 ? ` / ${formatRupiah(tgt)} (${pct}%)` : ''}
                          </span>
                        </div>
                        <Progress
                          value={pct}
                          color={sec.color}
                          size='sm'
                          radius='xl'
                        />
                      </div>
                    );
                  })}
                </div>
              </Paper>
            ))}
          </div>

          {/* Akuisisi Produk & Channel (NOA) */}
          <Paper withBorder p='lg' radius='md' className='bg-white space-y-4'>
            <div>
              <Text fw={700} size='md'>
                Product & Digital Acquisition (NOA)
              </Text>
              <Text size='xs' c='dimmed'>
                Pencapaian jumlah pembukaan akun / aktivasi produk.
              </Text>
            </div>

            <SimpleGrid cols={{ base: 1, sm: 2, lg: 4 }} spacing='md'>
              {NOA_METRICS.map((m) => {
                const real = realized[m.code] || 0;
                const tgt = targets[m.code] || 0;
                const pct = calcPct(real, tgt);
                return (
                  <div
                    key={m.code}
                    className='border border-slate-200 rounded-lg p-3.5 space-y-2'
                  >
                    <Text size='xs' fw={600} c='dimmed'>
                      {m.label}
                    </Text>
                    <div className='flex items-baseline justify-between'>
                      <p className='text-2xl font-bold text-slate-900'>
                        {real}{' '}
                        <span className='text-xs font-normal text-slate-500'>
                          NOA
                        </span>
                      </p>
                      {tgt > 0 && (
                        <Text size='xs' c='dimmed'>
                          / {tgt} ({pct}%)
                        </Text>
                      )}
                    </div>
                    <Progress
                      value={pct}
                      color={pct >= 100 ? 'teal' : 'indigo'}
                      size='sm'
                      radius='xl'
                    />
                  </div>
                );
              })}
            </SimpleGrid>
          </Paper>
        </>
      )}
    </div>
  );
}
