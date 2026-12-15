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
  Users,
  ArrowRight,
  Settings,
} from 'lucide-react';
import { toast } from 'sonner';
import { apiFetch } from '../lib/api';
import { useAuth } from '../context/AuthContext';

const NOA_METRICS = [
  { code: 'MBANKING_UNIT', label: 'Akuisisi m-Banking' },
  { code: 'KOPRA_UNIT', label: 'Akuisisi Kopra' },
  { code: 'QRIS_UNIT', label: 'Merchant QRIS / EDC' },
  { code: 'PAYROLL_UNIT', label: 'Akuisisi Payroll' },
];

const REALIZATION_CHART_SERIES = [
  {
    label: 'GMM',
    color: '#6366f1',
    values: [12, 14, 13, 16, 18, 17, 20, 19, 22, 24, 23, 26],
  },
  {
    label: 'LVM',
    color: '#06b6d4',
    values: [7, 8, 7, 9, 10, 12, 11, 13, 12, 14, 16, 15],
  },
  {
    label: 'EDC',
    color: '#22c55e',
    values: [3, 5, 4, 6, 7, 8, 7, 9, 10, 11, 10, 12],
  },
  {
    label: 'Emas',
    color: '#f59e0b',
    values: [4, 3, 6, 5, 7, 8, 9, 8, 10, 12, 13, 15],
  },
  {
    label: 'Kopra',
    color: '#ec4899',
    values: [8, 9, 11, 10, 12, 14, 13, 16, 18, 17, 19, 21],
  },
];

const MONTH_LABELS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

const calcPct = (real, target) => {
  if (!target || target <= 0) return 0;
  return Math.min(100, Math.round((real / target) * 100));
};

function RealizationLineChart({ series }) {
  const width = 640;
  const height = 320;
  const margin = { top: 24, right: 16, bottom: 82, left: 44 };
  const chartWidth = width - margin.left - margin.right;
  const chartHeight = height - margin.top - margin.bottom;
  const chartBottom = margin.top + chartHeight;
  const maxValue = Math.max(
    4,
    Math.ceil(Math.max(...series.flatMap((item) => item.values)) / 4) * 4,
  );
  const xFor = (index) =>
    margin.left + (chartWidth * index) / (MONTH_LABELS.length - 1);
  const yFor = (value) => chartBottom - (value / maxValue) * chartHeight;
  const ticks = [0, 0.25, 0.5, 0.75, 1];

  return (
    <svg
      className='w-full'
      viewBox={`0 0 ${width} ${height}`}
      role='img'
      aria-label='Contoh tren realisasi bulanan untuk GMM, LVM, EDC, Emas, dan Kopra'
    >
      <title>Contoh tren realisasi bulanan per produk</title>
      {ticks.map((tick) => {
        const y = chartBottom - tick * chartHeight;
        return (
          <g key={tick}>
            <line
              x1={margin.left}
              x2={width - margin.right}
              y1={y}
              y2={y}
              stroke='#e2e8f0'
              strokeDasharray={tick === 0 ? undefined : '3 4'}
            />
            <text
              x={margin.left - 8}
              y={y + 4}
              textAnchor='end'
              fill='#94a3b8'
              fontSize='10'
            >
              {Math.round(tick * maxValue)}
            </text>
          </g>
        );
      })}
      <line
        x1={margin.left}
        x2={margin.left}
        y1={margin.top}
        y2={chartBottom}
        stroke='#94a3b8'
      />
      {series.map((item, seriesIndex) => {
        const points = item.values
          .map((value, index) => `${xFor(index)},${yFor(value)}`)
          .join(' ');
        return (
          <g key={item.label}>
            <polyline
              points={points}
              fill='none'
              stroke={item.color}
              strokeWidth='1.5'
              strokeLinecap='round'
              strokeLinejoin='round'
            />
            {item.values.map((value, index) => {
              const x = xFor(index);
              const y = yFor(value);
              const labelOffset = seriesIndex % 2 === 0 ? -8 : 12;
              const labelY = Math.min(
                chartBottom - 2,
                Math.max(margin.top + 8, y + labelOffset),
              );

              return (
                <g key={`${item.label}-${MONTH_LABELS[index]}`}>
                  <circle cx={x} cy={y} r='2.5' fill={item.color} />
                  <text
                    x={x}
                    y={labelY}
                    textAnchor='middle'
                    fill='#334155'
                    fontSize='8'
                    fontWeight='600'
                    paintOrder='stroke'
                    stroke='white'
                    strokeWidth='2'
                  >
                    {value}
                  </text>
                </g>
              );
            })}
          </g>
        );
      })}
      {MONTH_LABELS.map((label, index) => (
        <text
          key={label}
          x={xFor(index)}
          y={chartBottom + 18}
          textAnchor='middle'
          fill='#64748b'
          fontSize='10'
        >
          {label}
        </text>
      ))}
      {series.map((item, index) => {
        const legendWidth = chartWidth / series.length;
        const legendX = margin.left + index * legendWidth;
        return (
          <g key={`${item.label}-legend`}>
            <line
              x1={legendX + 4}
              x2={legendX + 20}
              y1={height - 16}
              y2={height - 16}
              stroke={item.color}
              strokeWidth='1.5'
            />
            <text
              x={legendX + 25}
              y={height - 12}
              fill='#64748b'
              fontSize='10'
            >
              {item.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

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
  const selectedYear = month.slice(0, 4);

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

        {/* <Group gap='sm'>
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
        </Group> */}
      </div>
      <TextInput
        size='xs'
        type='month'
        value={month}
        onChange={(e) => setMonth(e.currentTarget.value || defaultMonth)}
        className='w-fit'
      />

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

          {/* Info jika Kacab belum mengisi target bulan ini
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
                  Atur target bulana NOA agar persentase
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
          )} */}

          <Paper withBorder p='lg' radius='md' className='bg-white space-y-4'>
            <Group justify='space-between'>
              <div>
                <Text fw={700} size='md'>
                  Tren Realisasi Bulanan {selectedYear}
                </Text>
                <Text size='xs' c='dimmed'>
                  Contoh tampilan grafik; data realisasi aktual menyusul.
                </Text>
              </div>
              {/* <Badge variant='light' color='orange'>
                Dummy
              </Badge> */}
            </Group>
            <div className='w-full border border-slate-200 rounded-lg p-4 space-y-4'>
              <Text fw={600} size='sm'>
                GMM · LVM · EDC · Emas · Kopra
              </Text>
              <RealizationLineChart series={REALIZATION_CHART_SERIES} />
            </div>
          </Paper>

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
