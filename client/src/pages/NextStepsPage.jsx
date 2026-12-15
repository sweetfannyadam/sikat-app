import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Paper, Badge, Button, Group, Text, Loader } from '@mantine/core';
import { Calendar, Check, ArrowUpRight } from 'lucide-react';
import { toast } from 'sonner';
import { apiFetch } from '../lib/api';
import { formatDate } from '../lib/format';

export default function NextStepsPage() {
  const [groups, setGroups] = useState({
    OVERDUE: [],
    TODAY: [],
    UPCOMING: [],
  });
  const [loading, setLoading] = useState(true);

  const loadSteps = async () => {
    try {
      setLoading(true);
      const res = await apiFetch('/next-steps');
      setGroups(res.data || { OVERDUE: [], TODAY: [], UPCOMING: [] });
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSteps();
  }, []);

  const markStatus = async (id, status) => {
    try {
      await apiFetch(`/next-steps/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      toast.success(
        status === 'DONE'
          ? 'Action item ditandai selesai.'
          : 'Action item dilewati.',
      );
      loadSteps();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const SECTIONS = [
    { key: 'OVERDUE', title: 'Overdue (Melewati Tenggat)', color: 'red' },
    { key: 'TODAY', title: 'Due Today (Hari Ini)', color: 'yellow' },
    { key: 'UPCOMING', title: 'Upcoming (Terjadwal)', color: 'teal' },
  ];

  return (
    <div className='space-y-5'>
      <div>
        <h1 className='text-xl font-bold text-slate-900 tracking-tight'>
          Action Items (Next Steps)
        </h1>
        <p className='text-sm text-slate-500'>
          Daftar seluruh rencana kunjungan dan tindak lanjut yang masih terbuka.
        </p>
      </div>

      {loading ? (
        <div className='py-12 flex justify-center'>
          <Loader size='sm' />
        </div>
      ) : (
        <div className='space-y-6'>
          {SECTIONS.map((sec) => {
            const items = groups[sec.key] || [];
            return (
              <div key={sec.key} className='space-y-2.5'>
                <Group gap='xs'>
                  <Text fw={700} size='sm'>
                    {sec.title}
                  </Text>
                  <Badge color={sec.color} variant='light' size='sm'>
                    {items.length}
                  </Badge>
                </Group>

                {items.length === 0 ? (
                  <Paper withBorder p='md' radius='md' className='bg-white'>
                    <Text size='xs' c='dimmed'>
                      Tidak ada jadwal pada kategori ini.
                    </Text>
                  </Paper>
                ) : (
                  <div className='space-y-2'>
                    {items.map((item) => (
                      <Paper
                        key={item.id}
                        withBorder
                        p='md'
                        radius='md'
                        className='bg-white flex flex-wrap items-center justify-between gap-3'
                      >
                        <div>
                          <Group gap='xs'>
                            <Link
                              to={`/nasabah/${item.client?.id}`}
                              className='font-semibold text-sm text-indigo-600 hover:underline inline-flex items-center gap-1'
                            >
                              {item.client?.name} <ArrowUpRight size={14} />
                            </Link>
                            <Badge size='xs' variant='outline' color='gray'>
                              {item.client?.segment}
                            </Badge>
                          </Group>
                          <Text size='sm' fw={500} mt={2}>
                            {item.title}
                          </Text>
                          <Text
                            size='xs'
                            c='dimmed'
                            mt={2}
                            className='flex items-center gap-1.5'
                          >
                            <Calendar size={12} /> {formatDate(item.due_date)} ·
                            RM: {item.user?.full_name}
                          </Text>
                        </div>

                        <Group gap='xs'>
                          <Button
                            style={{ cursor: 'pointer' }}
                            component={Link}
                            to={`/nasabah/${item.client?.id}`}
                            size='xs'
                            variant='light'
                          >
                            Buka & Catat Hasil
                          </Button>
                          <Button
                            style={{ cursor: 'pointer' }}
                            size='xs'
                            variant='default'
                            onClick={() => markStatus(item.id, 'DONE')}
                            leftSection={<Check size={13} />}
                          >
                            Tandai Selesai
                          </Button>
                        </Group>
                      </Paper>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
