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
import { formatRupiah } from '../lib/format';
import { useAuth } from '../context/AuthContext';

const NOA_METRICS = [
  { code: 'MBANKING_UNIT', label: 'Akuisisi m-Banking' },
  { code: 'KOPRA_UNIT', label: 'Akuisisi Kopra' },
  { code: 'QRIS_UNIT', label: 'Merchant QRIS / EDC' },
  { code: 'PAYROLL_UNIT', label: 'Akuisisi Payroll' },
];

const ANNUAL_TARGETS_DUMMY = {
  MBANKING_UNIT: 120,
  KOPRA_UNIT: 24,
  QRIS_UNIT: 60,
  PAYROLL_UNIT: 12,
};

const ANNUAL_TARGET_GROUP = {
  title: 'Product & Digital Acquisition (NOA)',
  color: 'teal',
  type: 'UNIT',
  metrics: NOA_METRICS,
};

const ANNUAL_CHART_LABELS = {
  MBANKING_UNIT: 'm-Banking',
  KOPRA_UNIT: 'Kopra',
  QRIS_UNIT: 'QRIS/EDC',
  PAYROLL_UNIT: 'Payroll',
};

const ANNUAL_CHART_COLORS = {
  indigo: '#6366f1',
  cyan: '#06b6d4',
  teal: '#14b8a6',
};

const calcPct = (real, target) => {
  if (!target || target <= 0) return 0;
  return Math.min(100, Math.round((real / target) * 100));
};

function AnnualTargetChart({ group }) {
  const width = 640;
  const height = 280;
  const margin = { top: 28, right: 16, bottom: 58, left: 44 };
  const chartWidth = width - margin.left - margin.right;
  const chartHeight = height - margin.top - margin.bottom;
  const chartBottom = margin.top + chartHeight;
  const maxTarget = Math.max(
    ...group.metrics.map((metric) => ANNUAL_TARGETS_DUMMY[metric.code]),
  );
  const slotWidth = chartWidth / group.metrics.length;
  const barWidth = Math.min(48, slotWidth * 0.55);
  const ticks = [0, 0.25, 0.5, 0.75, 1];

  const formatValue = (value) => {
    return String(value);
  };

  return (
    <svg
      className='w-full'
      viewBox={`0 0 ${width} ${height}`}
      role='img'
      aria-label={`Grafik target tahunan dummy ${group.title}`}
    >
      <title>{`Target tahunan ${group.title}`}</title>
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
              {`${Math.round(tick * 100)}%`}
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
      {group.metrics.map((metric, index) => {
        const target = ANNUAL_TARGETS_DUMMY[metric.code];
        const barHeight = (target / maxTarget) * chartHeight;
        const centerX = margin.left + slotWidth * (index + 0.5);
        const barY = chartBottom - barHeight;
        return (
          <g key={metric.code}>
            <title>{`${metric.label}: ${
              group.type === 'NOMINAL' ? formatRupiah(target) : `${target} NOA`
            }`}</title>
            <rect
              x={centerX - barWidth / 2}
              y={barY}
              width={barWidth}
              height={barHeight}
              rx='4'
              fill={ANNUAL_CHART_COLORS[group.color]}
            />
            <text
              x={centerX}
              y={Math.max(margin.top - 4, barY - 7)}
              textAnchor='middle'
              fill='#334155'
              fontSize='10'
              fontWeight='600'
            >
              {formatValue(target)}
            </text>
            <text
              x={centerX}
              y={chartBottom + 22}
              textAnchor='middle'
              fill='#64748b'
              fontSize='10'
            >
              {ANNUAL_CHART_LABELS[metric.code]}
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
                  Target Tahunan Area {selectedYear}
                </Text>
                <Text size='xs' c='dimmed'>
                  Target akuisisi NOA dari Area. Data dummy sementara.
                </Text>
              </div>
              {/* <Badge variant='light' color='orange'>
                Dummy
              </Badge> */}
            </Group>
            <div className='w-full border border-slate-200 rounded-lg p-4 space-y-4'>
              <Text fw={600} size='sm'>
                {ANNUAL_TARGET_GROUP.title}
              </Text>
              <AnnualTargetChart group={ANNUAL_TARGET_GROUP} />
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
