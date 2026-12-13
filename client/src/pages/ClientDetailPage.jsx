import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Paper,
  Badge,
  Button,
  Group,
  Avatar,
  Text,
  Modal,
  Select,
  Textarea,
  NumberInput,
  TextInput,
  Timeline,
  ActionIcon,
  Loader,
} from '@mantine/core';
import {
  Phone,
  MapPin,
  User,
  Plus,
  Check,
  Calendar,
  MessageSquare,
  FileText,
  Trash2,
  Pencil,
} from 'lucide-react';
import { toast } from 'sonner';
import { apiFetch } from '../lib/api';
import { formatDate, formatRupiah } from '../lib/format';
import { useAuth } from '../context/AuthContext';

const CHANNELS = [
  { key: 'ALL', label: 'Semua' },
  { key: 'KUNJUNGAN', label: 'Kunjungan' },
  { key: 'TELEPON', label: 'Telepon' },
  { key: 'WHATSAPP', label: 'WhatsApp' },
  { key: 'CATATAN', label: 'Catatan' },
];

const PRODUCT_CONFIG = [
  { code: 'GIRO', label: 'Giro (Nominal Rp)', value_type: 'NOMINAL' },
  { code: 'TABUNGAN', label: 'Tabungan (Nominal Rp)', value_type: 'NOMINAL' },
  { code: 'DEPOSITO', label: 'Deposito (Nominal Rp)', value_type: 'NOMINAL' },
  { code: 'MBANKING', label: 'm-Banking (Unit)', value_type: 'UNIT' },
  { code: 'KOPRA', label: 'Kopra (Unit)', value_type: 'UNIT' },
  { code: 'QRIS', label: 'QRIS / EDC (Unit)', value_type: 'UNIT' },
  { code: 'PAYROLL', label: 'Payroll (Unit)', value_type: 'UNIT' },
];

export default function ClientDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const isKacab = user?.role === 'KACAB';

  const [client, setClient] = useState(null);
  const [users, setUsers] = useState([]);
  const [filterCh, setFilterCh] = useState('ALL');
  const [loading, setLoading] = useState(true);

  const [showLogModal, setShowLogModal] = useState(false);
  const [editingPic, setEditingPic] = useState(false);
  const [selectedPic, setSelectedPic] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const defaultActForm = {
    channel: 'KUNJUNGAN',
    outcome: 'BERMINAT',
    notes: '',
    next_title: '',
    next_due: '',
    closings: [{ product_type: 'GIRO', value_type: 'NOMINAL', amount: '' }],
  };
  const [actForm, setActForm] = useState(defaultActForm);

  const loadDetail = async () => {
    try {
      setLoading(true);
      const reqs = [apiFetch(`/clients/${id}`)];
      if (isKacab) reqs.push(apiFetch('/users'));

      const [clRes, usRes] = await Promise.all(reqs);
      setClient(clRes.data);
      setSelectedPic(clRes.data?.assigned_to || '');
      if (usRes) setUsers(usRes.data || []);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDetail();
  }, [id]);

  const handleUpdatePic = async () => {
    try {
      await apiFetch(`/clients/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ assigned_to: selectedPic }),
      });
      toast.success('PIC Cabang berhasil diperbarui.');
      setEditingPic(false);
      loadDetail();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleMarkStep = async (stepId, status) => {
    try {
      await apiFetch(`/next-steps/${stepId}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      toast.success(
        status === 'DONE'
          ? 'Tindak lanjut ditandai selesai.'
          : 'Tindak lanjut dilewati.',
      );
      loadDetail();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleAddClosingRow = () => {
    setActForm((p) => ({
      ...p,
      closings: [
        ...p.closings,
        { product_type: 'TABUNGAN', value_type: 'NOMINAL', amount: '' },
      ],
    }));
  };

  const handleClosingChange = (idx, field, val) => {
    setActForm((p) => {
      const copy = [...p.closings];
      if (field === 'product_type') {
        const found = PRODUCT_CONFIG.find((x) => x.code === val);
        copy[idx] = {
          ...copy[idx],
          product_type: val,
          value_type: found?.value_type || 'NOMINAL',
        };
      } else {
        copy[idx] = { ...copy[idx], [field]: val };
      }
      return { ...p, closings: copy };
    });
  };

  const handleRemoveClosingRow = (idx) => {
    setActForm((p) => ({
      ...p,
      closings: p.closings.filter((_, i) => i !== idx),
    }));
  };

  const handleSubmitActivity = async (e) => {
    e.preventDefault();
    if (
      ['BERMINAT', 'FOLLOW_UP'].includes(actForm.outcome) &&
      (!actForm.next_title || !actForm.next_due)
    ) {
      return toast.error('Rencana dan tanggal tindak lanjut wajib diisi.');
    }

    const validClosings =
      actForm.outcome === 'CLOSING'
        ? actForm.closings.filter((c) => Number(c.amount) > 0)
        : [];

    if (actForm.outcome === 'CLOSING' && validClosings.length === 0) {
      return toast.error(
        'Isi minimal satu nominal atau unit produk yang closing.',
      );
    }

    try {
      setSubmitting(true);
      await apiFetch('/activities', {
        method: 'POST',
        body: JSON.stringify({
          client_id: id,
          channel: actForm.channel,
          outcome: actForm.outcome,
          notes: actForm.notes,
          closings: validClosings,
          next_step:
            actForm.next_title && actForm.next_due
              ? { title: actForm.next_title, due_date: actForm.next_due }
              : null,
        }),
      });
      toast.success('Aktivitas berhasil dicatat.');
      setShowLogModal(false);
      setActForm(defaultActForm);
      loadDetail();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading)
    return (
      <div className='py-12 flex justify-center'>
        <Loader size='sm' />
      </div>
    );
  if (!client)
    return (
      <div className='text-sm text-red-600 py-8'>Nasabah tidak ditemukan.</div>
    );

  const today = new Date().toISOString().split('T')[0];
  const openSteps = (client.next_steps || [])
    .filter((s) => s.status === 'OPEN')
    .sort((a, b) => a.due_date.localeCompare(b.due_date));

  const filteredActivities = (client.activities || []).filter(
    (a) => filterCh === 'ALL' || a.channel === filterCh,
  );

  const grouped = filteredActivities.reduce((acc, act) => {
    if (!acc[act.activity_date]) acc[act.activity_date] = [];
    acc[act.activity_date].push(act);
    return acc;
  }, {});

  const channelIcon = (ch) => {
    if (ch === 'TELEPON') return <Phone size={14} />;
    if (ch === 'WHATSAPP') return <MessageSquare size={14} />;
    if (ch === 'CATATAN') return <FileText size={14} />;
    return <MapPin size={14} />;
  };

  return (
    <div className='space-y-5'>
      {/* Breadcrumb */}
      <div className='text-xs text-slate-500 flex items-center gap-1.5'>
        <Link to='/nasabah' className='hover:text-indigo-600 transition-colors'>
          Nasabah
        </Link>
        <span>/</span>
        <span className='text-slate-900 font-medium'>{client.name}</span>
      </div>

      {/* Header Card (Mirip Referensi CRM) */}
      <Paper withBorder p='lg' radius='md' className='bg-white'>
        <div className='flex flex-wrap items-start justify-between gap-4'>
          <div className='flex items-start gap-4'>
            <Avatar color='indigo' radius='xl' size='lg' name={client.name} />
            <div>
              <Group gap='xs'>
                <h1 className='text-xl font-bold text-slate-900'>
                  {client.name}
                </h1>
                <Badge
                  variant='light'
                  color={client.segment === 'WHOLESALE' ? 'indigo' : 'cyan'}
                >
                  {client.segment}
                </Badge>
              </Group>

              {/* Baris PIC Cabang + Edit Khusus KACAB */}
              <div className='flex flex-wrap items-center gap-2 mt-1'>
                <Text size='sm' c='dimmed'>
                  PIC Cabang (RM):{' '}
                  <span className='font-medium text-slate-800'>
                    {client.pic_user?.full_name || '-'}
                  </span>
                </Text>
                {isKacab && !editingPic && (
                  <Button
                    variant='subtle'
                    size='compact-xs'
                    leftSection={<Pencil size={12} />}
                    onClick={() => setEditingPic(true)}
                  >
                    Ubah PIC
                  </Button>
                )}
                {isKacab && editingPic && (
                  <Group gap='xs'>
                    <Select
                      size='xs'
                      value={selectedPic}
                      onChange={(val) => setSelectedPic(val || '')}
                      data={users.map((u) => ({
                        value: u.id,
                        label: `${u.full_name} (${u.role})`,
                      }))}
                    />
                    <Button size='compact-xs' onClick={handleUpdatePic}>
                      Simpan
                    </Button>
                    <Button
                      size='compact-xs'
                      variant='subtle'
                      color='gray'
                      onClick={() => setEditingPic(false)}
                    >
                      Batal
                    </Button>
                  </Group>
                )}
              </div>

              {/* Metadata Kontak PIC Nasabah */}
              <div className='flex flex-wrap items-center gap-4 mt-3 text-xs text-slate-600'>
                {client.pic_name && (
                  <span className='inline-flex items-center gap-1.5'>
                    <User size={14} className='text-slate-400' />{' '}
                    {client.pic_name}
                  </span>
                )}
                {client.pic_phone && (
                  <span className='inline-flex items-center gap-1.5'>
                    <Phone size={14} className='text-slate-400' />{' '}
                    {client.pic_phone}
                  </span>
                )}
                {client.address && (
                  <span className='inline-flex items-center gap-1.5'>
                    <MapPin size={14} className='text-slate-400' />{' '}
                    {client.address}
                  </span>
                )}
              </div>

              {client.existing_products?.length > 0 && (
                <Group gap={6} mt='sm'>
                  {client.existing_products.map((p) => (
                    <Badge
                      key={p}
                      variant='outline'
                      color='gray'
                      size='xs'
                      radius='sm'
                    >
                      {p}
                    </Badge>
                  ))}
                </Group>
              )}
            </div>
          </div>

          <Button
            leftSection={<Plus size={16} />}
            onClick={() => setShowLogModal(true)}
          >
            Log Aktivitas
          </Button>
        </div>
      </Paper>

      {/* Grid 2 Kolom */}
      <div className='grid grid-cols-1 lg:grid-cols-3 gap-6 items-start'>
        {/* Kolom Kiri (2/3): Filter Pills + Timeline */}
        <div className='lg:col-span-2 space-y-3'>
          <div className='flex items-center justify-between flex-wrap gap-2'>
            <div className='flex items-center gap-1.5 flex-wrap'>
              {CHANNELS.map((c) => (
                <button
                  key={c.key}
                  onClick={() => setFilterCh(c.key)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-medium cursor-pointer transition-all ${
                    filterCh === c.key
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </div>

          <Paper withBorder p='lg' radius='md' className='bg-white'>
            {Object.keys(grouped).length === 0 ? (
              <div className='py-10 text-center text-sm text-slate-400'>
                Belum ada riwayat aktivitas pada kategori ini.
              </div>
            ) : (
              <div className='space-y-6'>
                {Object.entries(grouped).map(([date, acts]) => (
                  <div key={date}>
                    <Text
                      size='xs'
                      fw={700}
                      c='dimmed'
                      tt='uppercase'
                      mb='sm'
                      className='tracking-wider'
                    >
                      {date === today ? 'HARI INI' : formatDate(date)}
                    </Text>

                    <Timeline
                      active={acts.length}
                      bulletSize={28}
                      lineWidth={2}
                      color='indigo'
                    >
                      {acts.map((a) => (
                        <Timeline.Item
                          key={a.id}
                          bullet={channelIcon(a.channel)}
                          title={
                            <Group gap='xs'>
                              <span className='text-sm font-semibold text-slate-900'>
                                {a.channel}
                              </span>
                              <Badge
                                size='xs'
                                variant='light'
                                color={
                                  a.outcome === 'CLOSING'
                                    ? 'teal'
                                    : a.outcome === 'BERMINAT'
                                      ? 'indigo'
                                      : 'gray'
                                }
                              >
                                {a.outcome}
                              </Badge>
                            </Group>
                          }
                        >
                          {a.notes && (
                            <Text size='sm' c='dark.4' mt={4}>
                              {a.notes}
                            </Text>
                          )}

                          {a.closings?.length > 0 && (
                            <Group gap={6} mt={8}>
                              {a.closings.map((cl) => (
                                <Badge
                                  key={cl.id}
                                  color='teal'
                                  variant='outline'
                                  radius='sm'
                                >
                                  {cl.product_type}:{' '}
                                  {cl.value_type === 'NOMINAL'
                                    ? formatRupiah(cl.amount)
                                    : `${cl.amount} Unit`}
                                </Badge>
                              ))}
                            </Group>
                          )}

                          <Text size='xs' c='dimmed' mt={6}>
                            Dicatat oleh {a.user?.full_name || 'Pegawai'}
                          </Text>
                        </Timeline.Item>
                      ))}
                    </Timeline>
                  </div>
                ))}
              </div>
            )}
          </Paper>
        </div>

        {/* Kolom Kanan (1/3): Engagement & Next Step */}
        <div className='space-y-4'>
          <Paper withBorder p='lg' radius='md' className='bg-white'>
            <Text fw={600} size='sm'>
              Engagement
            </Text>
            <Text size='xs' c='dimmed' mt={2}>
              Kontak terakhir: {formatDate(client.summary?.last_contact_date)}
            </Text>

            <div className='grid grid-cols-2 gap-3 mt-4'>
              <div className='bg-slate-50 border border-slate-100 rounded-lg p-3'>
                <Text size='xs' c='dimmed'>
                  Total Aktivitas
                </Text>
                <p className='text-2xl font-bold text-slate-900 mt-0.5'>
                  {client.summary?.total_activities || 0}
                </p>
              </div>
              <div className='bg-slate-50 border border-slate-100 rounded-lg p-3'>
                <Text size='xs' c='dimmed'>
                  Produk Closing
                </Text>
                <p className='text-2xl font-bold text-teal-600 mt-0.5'>
                  {client.summary?.total_closings || 0}
                </p>
              </div>
            </div>
          </Paper>

          <Paper withBorder p='lg' radius='md' className='bg-white'>
            <Text fw={600} size='sm' mb='sm'>
              Next Step
            </Text>
            {openSteps.length === 0 ? (
              <Text size='xs' c='dimmed'>
                Tidak ada jadwal tindak lanjut terbuka.
              </Text>
            ) : (
              <div className='space-y-3'>
                {openSteps.map((s) => {
                  const isLate = s.due_date < today;
                  return (
                    <div
                      key={s.id}
                      className={`border rounded-lg p-3.5 space-y-3 ${
                        isLate
                          ? 'border-red-200 bg-red-50/30'
                          : 'border-slate-200'
                      }`}
                    >
                      <div>
                        <Text size='sm' fw={600}>
                          {s.title}
                        </Text>
                        <p
                          className={`text-xs mt-1 flex items-center gap-1 ${isLate ? 'text-red-600 font-medium' : 'text-slate-500'}`}
                        >
                          <Calendar size={13} />
                          {isLate ? 'Melewati batas waktu · ' : 'Jatuh tempo '}
                          {formatDate(s.due_date)}
                        </p>
                      </div>
                      <Group gap='xs'>
                        <Button
                          size='xs'
                          variant='default'
                          radius='xl'
                          onClick={() => handleMarkStep(s.id, 'SKIPPED')}
                        >
                          Lewati
                        </Button>
                        <Button
                          size='xs'
                          radius='xl'
                          leftSection={<Check size={14} />}
                          onClick={() => handleMarkStep(s.id, 'DONE')}
                        >
                          Selesai
                        </Button>
                      </Group>
                    </div>
                  );
                })}
              </div>
            )}
          </Paper>
        </div>
      </div>

      {/* Modal Log Aktivitas dengan Format Rupiah Otomatis */}
      <Modal
        opened={showLogModal}
        onClose={() => setShowLogModal(false)}
        title={
          <span className='font-semibold text-slate-900'>
            Log Aktivitas — {client.name}
          </span>
        }
        size='lg'
        centered
      >
        <form onSubmit={handleSubmitActivity} className='space-y-4'>
          <div className='grid grid-cols-2 gap-3'>
            <Select
              label='Jenis Kontak'
              value={actForm.channel}
              onChange={(val) =>
                setActForm({ ...actForm, channel: val || 'KUNJUNGAN' })
              }
              data={[
                { value: 'KUNJUNGAN', label: 'Kunjungan Tatap Muka' },
                { value: 'TELEPON', label: 'Telepon' },
                { value: 'WHATSAPP', label: 'WhatsApp' },
                { value: 'CATATAN', label: 'Catatan Internal' },
              ]}
            />
            <Select
              label='Hasil Interaksi'
              value={actForm.outcome}
              onChange={(val) =>
                setActForm({ ...actForm, outcome: val || 'BERMINAT' })
              }
              data={[
                { value: 'CLOSING', label: 'Closing (Berhasil)' },
                { value: 'BERMINAT', label: 'Berminat' },
                { value: 'FOLLOW_UP', label: 'Perlu Tindak Lanjut' },
                { value: 'BELUM_BERMINAT', label: 'Belum Berminat' },
              ]}
            />
          </div>

          {actForm.outcome === 'CLOSING' && (
            <Paper
              withBorder
              p='sm'
              radius='md'
              className='bg-teal-50/50 border-teal-200 space-y-2.5'
            >
              <Group justify='space-between'>
                <Text size='xs' fw={700} c='teal.9'>
                  Rincian Produk Closing
                </Text>
                <Button
                  variant='subtle'
                  size='compact-xs'
                  onClick={handleAddClosingRow}
                >
                  + Tambah Produk
                </Button>
              </Group>

              {actForm.closings.map((row, idx) => (
                <div key={idx} className='grid grid-cols-12 gap-2 items-center'>
                  <div className='col-span-5'>
                    <Select
                      size='xs'
                      value={row.product_type}
                      onChange={(val) =>
                        handleClosingChange(idx, 'product_type', val)
                      }
                      data={PRODUCT_CONFIG.map((p) => ({
                        value: p.code,
                        label: p.label,
                      }))}
                    />
                  </div>
                  <div className='col-span-6'>
                    <NumberInput
                      size='xs'
                      min={1}
                      hideControls
                      thousandSeparator='.'
                      decimalSeparator=','
                      prefix={row.value_type === 'NOMINAL' ? 'Rp ' : ''}
                      suffix={row.value_type === 'UNIT' ? ' Unit' : ''}
                      placeholder={
                        row.value_type === 'NOMINAL'
                          ? 'Rp 500.000.000'
                          : 'Jumlah Unit'
                      }
                      value={row.amount}
                      onChange={(val) =>
                        handleClosingChange(idx, 'amount', val)
                      }
                    />
                  </div>
                  <div className='col-span-1 flex justify-center'>
                    {actForm.closings.length > 1 && (
                      <ActionIcon
                        color='red'
                        variant='subtle'
                        onClick={() => handleRemoveClosingRow(idx)}
                      >
                        <Trash2 size={15} />
                      </ActionIcon>
                    )}
                  </div>
                </div>
              ))}
            </Paper>
          )}

          <Textarea
            label='Catatan Pembicaraan'
            placeholder='Tulis ringkasan singkat hasil diskusi dengan PIC...'
            minRows={2}
            value={actForm.notes}
            onChange={(e) =>
              setActForm({ ...actForm, notes: e.currentTarget.value })
            }
          />

          <div className='border-t border-slate-200 pt-3 space-y-2'>
            <Text size='xs' fw={600}>
              Jadwalkan Next Step{' '}
              {['BERMINAT', 'FOLLOW_UP'].includes(actForm.outcome)
                ? '(Wajib)'
                : '(Opsional)'}
            </Text>
            <div className='grid grid-cols-1 sm:grid-cols-3 gap-2.5'>
              <TextInput
                type='date'
                min={today}
                value={actForm.next_due}
                onChange={(e) =>
                  setActForm({ ...actForm, next_due: e.currentTarget.value })
                }
              />
              <div className='sm:col-span-2'>
                <TextInput
                  placeholder='Contoh: Kirim penawaran special rate Giro'
                  value={actForm.next_title}
                  onChange={(e) =>
                    setActForm({
                      ...actForm,
                      next_title: e.currentTarget.value,
                    })
                  }
                />
              </div>
            </div>
          </div>

          <Group justify='flex-end' mt='md'>
            <Button
              variant='subtle'
              color='gray'
              onClick={() => setShowLogModal(false)}
            >
              Batal
            </Button>
            <Button type='submit' loading={submitting}>
              Simpan Aktivitas
            </Button>
          </Group>
        </form>
      </Modal>
    </div>
  );
}
