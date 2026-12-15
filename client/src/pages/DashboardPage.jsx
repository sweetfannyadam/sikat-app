import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Paper,
  Badge,
  Group,
  Text,
  TextInput,
  SimpleGrid,
  SegmentedControl,
  Loader,
  Button,
  Alert,
} from '@mantine/core';
import {
  AlertCircle,
  ArrowRight,
  Settings,
} from 'lucide-react';
import { toast } from 'sonner';
import { apiFetch } from '../lib/api';
import { useAuth } from '../context/AuthContext';

const createDemoDailyValues = (base) =>
  Array.from({ length: 31 }, (_, index) =>
    Math.max(
      0,
      Math.round(
        base +
          Math.sin((index + base) * 0.7) * 3 +
          (index % 6 === 0 ? 2 : 0),
      ),
    ),
  );

const REALIZATION_CHART_SERIES = [
  {
    label: 'GMM',
    color: '#6366f1',
    dailyValues: createDemoDailyValues(7),
    monthlyValues: [12, 14, 13, 16, 18, 17, 20, 19, 22, 24, 23, 26],
  },
  {
    label: 'LVM',
    color: '#06b6d4',
    dailyValues: createDemoDailyValues(5),
    monthlyValues: [7, 8, 7, 9, 10, 12, 11, 13, 12, 14, 16, 15],
  },
  {
    label: 'EDC',
    color: '#22c55e',
    dailyValues: createDemoDailyValues(3),
    monthlyValues: [3, 5, 4, 6, 7, 8, 7, 9, 10, 11, 10, 12],
  },
  {
    label: 'Emas',
    color: '#f59e0b',
    dailyValues: createDemoDailyValues(4),
    monthlyValues: [4, 3, 6, 5, 7, 8, 9, 8, 10, 12, 13, 15],
  },
  {
    label: 'Kopra',
    color: '#ec4899',
    dailyValues: createDemoDailyValues(6),
    monthlyValues: [8, 9, 11, 10, 12, 14, 13, 16, 18, 17, 19, 21],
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

function RealizationLineChart({ series, mode, daysCount }) {
  const width = 640;
  const height = 320;
  const margin = { top: 24, right: 16, bottom: 82, left: 44 };
  const chartWidth = width - margin.left - margin.right;
  const chartHeight = height - margin.top - margin.bottom;
  const chartBottom = margin.top + chartHeight;
  const [hoveredPoint, setHoveredPoint] = useState(null);
  const labels =
    mode === 'daily'
      ? Array.from({ length: daysCount }, (_, index) => String(index + 1))
      : MONTH_LABELS.slice(0, daysCount);
  const valuesFor = (item) =>
    mode === 'daily'
      ? item.dailyValues.slice(0, daysCount)
      : item.monthlyValues.slice(0, daysCount);
  const horizontalPadding = 12;
  const maxValue = Math.max(
    4,
    Math.ceil(
      Math.max(
        ...series.flatMap((item) => valuesFor(item)),
      ) / 4,
    ) * 4,
  );
  const xFor = (index) =>
    margin.left +
    horizontalPadding +
    ((chartWidth - horizontalPadding * 2) * index) /
      Math.max(labels.length - 1, 1);
  const yFor = (value) => chartBottom - (value / maxValue) * chartHeight;
  const ticks = [0, 0.25, 0.5, 0.75, 1];
  const hoveredValueY = hoveredPoint
    ? Math.max(margin.top + 8, hoveredPoint.y - 10)
    : 0;

  return (
    <svg
      className='block w-full max-w-full'
      viewBox={`0 0 ${width} ${height}`}
      role='img'
      aria-label={`Tren realisasi ${
        mode === 'daily' ? 'harian' : 'bulanan'
      } untuk GMM, LVM, EDC, Emas, dan Kopra`}
    >
      <title>
        Tren realisasi {mode === 'daily' ? 'harian' : 'bulanan'} per produk
      </title>
      <defs>
        <filter
          id='chart-value-shadow'
          x='-20%'
          y='-20%'
          width='140%'
          height='140%'
        >
          <feDropShadow
            dx='1'
            dy='2'
            stdDeviation='1.5'
            floodColor='#0f172a'
            floodOpacity='0.55'
          />
        </filter>
      </defs>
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
      {hoveredPoint && (
        <line
          x1={hoveredPoint.x}
          x2={hoveredPoint.x}
          y1={hoveredPoint.y}
          y2={chartBottom}
          stroke={hoveredPoint.color}
          strokeWidth='1'
          strokeDasharray='4 4'
          opacity='0.7'
          pointerEvents='none'
        />
      )}
      {series.map((item) => {
        const values = valuesFor(item);
        const points = values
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
            {values.map((value, index) => {
              const x = xFor(index);
              const y = yFor(value);
              const point = {
                x,
                y,
                value,
                color: item.color,
                series: item.label,
                label: labels[index],
              };

              return (
                <g
                  key={`${item.label}-${labels[index]}`}
                  onMouseEnter={() => setHoveredPoint(point)}
                  onMouseLeave={() => setHoveredPoint(null)}
                  onFocus={() => setHoveredPoint(point)}
                  onBlur={() => setHoveredPoint(null)}
                  tabIndex={0}
                  role='img'
                  aria-label={`${item.label}, ${
                    mode === 'daily' ? 'tanggal' : 'bulan'
                  } ${labels[index]}: ${value}`}
                  className='cursor-pointer'
                >
                  <circle
                    cx={x}
                    cy={y}
                    r='8'
                    fill='transparent'
                    pointerEvents='all'
                  />
                  <circle cx={x} cy={y} r='2.5' fill={item.color} />
                </g>
              );
            })}
          </g>
        );
      })}
      {hoveredPoint && (
        <g pointerEvents='none'>
          <text
            x={hoveredPoint.x}
            y={hoveredValueY}
            textAnchor='middle'
            fill={hoveredPoint.color}
            fontSize='12'
            fontWeight='700'
            filter='url(#chart-value-shadow)'
          >
            {hoveredPoint.value}
          </text>
        </g>
      )}
      {labels.map((label, index) => (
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
      <text
        x={margin.left + chartWidth / 2}
        y={chartBottom + 40}
        textAnchor='middle'
        fill='#64748b'
        fontSize='9'
      >
        {mode === 'daily' ? 'Tanggal' : 'Bulan'}
      </text>
      {series.map((item, index) => {
        const legendWidth = chartWidth / series.length;
        const legendX = margin.left + index * legendWidth;
        return (
          <g key={`${item.label}-legend`}>
            <rect
              x={legendX + 4}
              y={height - 20}
              width='8'
              height='8'
              rx='2'
              fill={item.color}
            />
            <text
              x={legendX + 17}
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
  const [chartMode, setChartMode] = useState('daily');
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

  const selectedYear = month.slice(0, 4);
  const selectedMonthIndex = Number(month.slice(5, 7)) - 1;
  const selectedMonthNumber = selectedMonthIndex + 1;
  const daysInSelectedMonth = new Date(
    Number(selectedYear),
    selectedMonthNumber,
    0,
  ).getDate();
  const isCurrentMonth =
    Number(selectedYear) === now.getFullYear() &&
    selectedMonthNumber === now.getMonth() + 1;
  const daysWithData = isCurrentMonth ? now.getDate() : daysInSelectedMonth;
  const monthsWithData = now.getMonth() + 1;
  const daysInCurrentMonth = new Date(
    now.getFullYear(),
    monthsWithData,
    0,
  ).getDate();
  const yearToDateSummarySeries = REALIZATION_CHART_SERIES.map((item) => ({
    ...item,
    monthlyValues: [
      ...item.monthlyValues.slice(0, now.getMonth()),
      Math.round(
        item.monthlyValues[now.getMonth()] *
          (now.getDate() / daysInCurrentMonth),
      ),
    ],
  }));
  const displayedSeries =
    chartMode === 'monthly'
      ? yearToDateSummarySeries
      : REALIZATION_CHART_SERIES;
  const displayedSummarySeries =
    chartMode === 'monthly' ? yearToDateSummarySeries : REALIZATION_CHART_SERIES;
  const displayedPeriods =
    chartMode === 'monthly' ? monthsWithData : daysWithData;

  return (
    <div className='space-y-6'>
      {/* Header & Filter Periode */}
      <div className='space-y-3'>
        <div>
          <h1 className='text-xl font-bold text-slate-900 tracking-tight'>
            Acquisition Performance Dashboard
          </h1>
          <p className='text-sm text-slate-500'>
            Realisasi otomatis teragregasi dari Call Report
          </p>
        </div>
        <Group gap='xs' className='min-w-0 max-w-full flex-wrap'>
          <SegmentedControl
            size='xs'
            data={[
              { label: 'Bulanan', value: 'monthly' },
              { label: 'Harian', value: 'daily' },
            ]}
            value={chartMode}
            onChange={setChartMode}
            styles={{ label: { cursor: 'pointer' } }}
          />
          {chartMode === 'daily' && (
            <TextInput
              size='xs'
              type='month'
              value={month}
              onClick={(event) => event.currentTarget.showPicker?.()}
              onChange={(e) =>
                setMonth(e.currentTarget.value || defaultMonth)
              }
              className='w-fit max-w-full'
              styles={{ input: { cursor: 'pointer' } }}
            />
          )}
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
            <div>
              <Text fw={700} size='md'>
                Realisasi Produk
              </Text>
              <Text size='xs' c='dimmed'>
                {chartMode === 'monthly'
                  ? `Total realisasi YTD Januari–${MONTH_LABELS[monthsWithData - 1]} ${now.getFullYear()} (MTD)`
                  : `Total realisasi ${isCurrentMonth ? `MTD sampai tanggal ${daysWithData}` : 'bulan penuh'} ${MONTH_LABELS[selectedMonthIndex]} ${selectedYear}.`}
              </Text>
            </div>

            <SimpleGrid cols={{ base: 1, sm: 2, lg: 5 }} spacing='md'>
              {displayedSummarySeries.map((item) => (
                <div
                  key={item.label}
                  className='border border-slate-200 rounded-lg p-3.5 space-y-2'
                >
                  <Text size='xs' fw={600} c='dimmed'>
                    {item.label}
                  </Text>
                  <p className='text-2xl font-bold text-slate-900'>
                    {chartMode === 'monthly'
                      ? item.monthlyValues
                          .slice(0, displayedPeriods)
                          .reduce((total, value) => total + value, 0)
                      : item.dailyValues
                          .slice(0, displayedPeriods)
                          .reduce((total, value) => total + value, 0)}
                  </p>
                </div>
              ))}
            </SimpleGrid>
          </Paper>

          <Paper withBorder p='lg' radius='md' className='bg-white space-y-4'>
            <Group justify='space-between'>
              <div>
                <Text fw={700} size='md'>
                  {chartMode === 'daily'
                    ? `Tren Realisasi Harian ${MONTH_LABELS[selectedMonthIndex]} ${selectedYear}`
                    : `Tren Realisasi Bulanan ${now.getFullYear()}`}
                </Text>
                <Text size='xs' c='dimmed'>
                  {chartMode === 'daily'
                    ? `Rincian realisasi harian ${MONTH_LABELS[selectedMonthIndex]} ${selectedYear}.`
                    : `Realisasi bulanan Januari–${MONTH_LABELS[monthsWithData - 1]}(MTD)`}
                </Text>
              </div>
              {/* <Badge variant='light' color='orange'>
                Dummy
              </Badge> */}
            </Group>
            <div className='min-w-0 w-full max-w-full overflow-hidden border border-slate-200 rounded-lg p-4 space-y-4'>
              <RealizationLineChart
                series={displayedSeries}
                mode={chartMode}
                daysCount={displayedPeriods}
              />
            </div>
          </Paper>
        </>
      )}
    </div>
  );
}
