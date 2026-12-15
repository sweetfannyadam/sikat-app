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
  MultiSelect,
  Textarea,
  NumberInput,
  TextInput,
  Timeline,
  ActionIcon,
  Loader,
  Tooltip,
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
  ArrowLeft,
} from 'lucide-react';
import { toast } from 'sonner';
import { apiFetch } from '../lib/api';
import { formatDate, formatRupiah } from '../lib/format';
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

const getTodayWIB = () =>
  new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' });

const CHANNELS = [
  { key: 'ALL', label: 'All Activity' },
  { key: 'KUNJUNGAN', label: 'On-site Visit' },
  { key: 'TELEPON', label: 'Call' },
  { key: 'WHATSAPP', label: 'WhatsApp' },
  { key: 'CATATAN', label: 'Internal Note' },
];

const OUTCOME_LABELS = {
  CLOSING: { label: 'Closed Won', color: 'teal' },
  BERMINAT: { label: 'Hot Prospect', color: 'indigo' },
  FOLLOW_UP: { label: 'Follow-up', color: 'yellow' },
  BELUM_BERMINAT: { label: 'Closed Lost / Drop', color: 'gray' },
};

const PRODUCT_CONFIG = [
  { code: 'GIRO', label: 'Giro (Volume Rp)', value_type: 'NOMINAL' },
  { code: 'TABUNGAN', label: 'Tabungan (Volume Rp)', value_type: 'NOMINAL' },
  { code: 'DEPOSITO', label: 'Deposito (Volume Rp)', value_type: 'NOMINAL' },
  { code: 'MBANKING', label: 'm-Banking (NOA)', value_type: 'UNIT' },
  { code: 'KOPRA', label: 'Kopra (NOA)', value_type: 'UNIT' },
  { code: 'QRIS', label: 'QRIS / EDC (NOA)', value_type: 'UNIT' },
  { code: 'PAYROLL', label: 'Payroll (NOA)', value_type: 'UNIT' },
];

export default function ClientDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const isPrivileged = PRIVILEGED_ROLES.includes(user?.role);
  const today = getTodayWIB();

  const [client, setClient] = useState(null);
  const [users, setUsers] = useState([]);
  const [filterCh, setFilterCh] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Modal Edit Profil Nasabah
  const [showEditClientModal, setShowEditClientModal] = useState(false);
  const [clientForm, setClientForm] = useState({
    name: '',
    segment: 'WHOLESALE',
    pic_name: '',
    pic_phone: '',
    address: '',
    assigned_to: '',
    existing_products: [],
  });

  // Modal Call Report
  const [showLogModal, setShowLogModal] = useState(false);
  const [editingActivityId, setEditingActivityId] = useState(null);
  const [completingStep, setCompletingStep] = useState(null);

  // Modal Add Next Step
  const [showStepModal, setShowStepModal] = useState(false);
  const [stepForm, setStepForm] = useState({ title: '', due_date: '' });

  const makeDefaultActForm = () => ({
    activity_date: getTodayWIB(),
    channel: 'KUNJUNGAN',
    outcome: 'BERMINAT',
    notes: '',
    next_title: '',
    next_due: '',
    closings: [{ product_type: 'GIRO', value_type: 'NOMINAL', amount: '' }],
  });
  const [actForm, setActForm] = useState(makeDefaultActForm);

  const loadDetail = async () => {
    try {
      setLoading(true);
      const reqs = [apiFetch(`/clients/${id}`)];
      if (isPrivileged && users.length === 0) reqs.push(apiFetch('/users'));

      const [clRes, usRes] = await Promise.all(reqs);
      setClient(clRes.data);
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

  // Buka Modal Edit Profil Nasabah
  const openEditClient = () => {
    setClientForm({
      name: client.name || '',
      segment: client.segment || 'WHOLESALE',
      pic_name: client.pic_name || '',
      pic_phone: client.pic_phone || '',
      address: client.address || '',
      assigned_to: client.assigned_to || '',
      existing_products: client.existing_products || [],
    });
    setShowEditClientModal(true);
  };

  const handleUpdateClient = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      const payload = {
        name: clientForm.name,
        segment: clientForm.segment,
        pic_name: clientForm.pic_name,
        pic_phone: clientForm.pic_phone,
        address: clientForm.address,
        existing_products: clientForm.existing_products,
        ...(isPrivileged ? { assigned_to: clientForm.assigned_to } : {}),
      };
      await apiFetch(`/clients/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
      toast.success('Profil nasabah berhasil diperbarui.');
      setShowEditClientModal(false);
      loadDetail();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const openNewLog = () => {
    setEditingActivityId(null);
    setCompletingStep(null);
    setActForm(makeDefaultActForm());
    setShowLogModal(true);
  };

  const openCompleteStepLog = (step) => {
    setEditingActivityId(null);
    setCompletingStep(step);
    setActForm({
      ...makeDefaultActForm(),
      channel: 'KUNJUNGAN',
      notes: `Tindak lanjut dari jadwal: "${step.title}" — `,
    });
    setShowLogModal(true);
  };

  const openEditActivity = (act) => {
    setCompletingStep(null);
    setEditingActivityId(act.id);
    setActForm({
      activity_date: act.activity_date || today,
      channel: act.channel,
      outcome: act.outcome,
      notes: act.notes || '',
      next_title: '',
      next_due: '',
      closings:
        act.closings && act.closings.length > 0
          ? act.closings.map((c) => ({
              product_type: c.product_type,
              value_type: c.value_type,
              amount: Number(c.amount),
            }))
          : [{ product_type: 'GIRO', value_type: 'NOMINAL', amount: '' }],
    });
    setShowLogModal(true);
  };

  const handleDeleteActivity = async (actId) => {
    if (
      !window.confirm(
        'Hapus Call Report ini? Data closing terkait juga akan ikut terhapus.',
      )
    )
      return;
    try {
      await apiFetch(`/activities/${actId}`, { method: 'DELETE' });
      toast.success('Call Report dihapus.');
      loadDetail();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleSkipStep = async (stepId) => {
    try {
      await apiFetch(`/next-steps/${stepId}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'SKIPPED' }),
      });
      toast.success('Jadwal dilewati.');
      loadDetail();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleCreateSchedule = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      await apiFetch('/next-steps', {
        method: 'POST',
        body: JSON.stringify({
          client_id: id,
          title: stepForm.title,
          due_date: stepForm.due_date,
        }),
      });
      toast.success('Rencana tindak lanjut berhasil dijadwalkan.');
      setShowStepModal(false);
      setStepForm({ title: '', due_date: '' });
      loadDetail();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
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
      !editingActivityId &&
      ['BERMINAT', 'FOLLOW_UP'].includes(actForm.outcome) &&
      (!actForm.next_title || !actForm.next_due)
    ) {
      return toast.error(
        'Rencana dan tanggal Next Step berikutnya wajib diisi.',
      );
    }

    const validClosings =
      actForm.outcome === 'CLOSING'
        ? actForm.closings.filter((c) => Number(c.amount) > 0)
        : [];

    if (actForm.outcome === 'CLOSING' && validClosings.length === 0) {
      return toast.error(
        'Isi minimal satu Volume (Rp) atau NOA produk yang Closed Won.',
      );
    }

    try {
      setSubmitting(true);

      if (editingActivityId) {
        await apiFetch(`/activities/${editingActivityId}`, {
          method: 'PATCH',
          body: JSON.stringify({
            activity_date: actForm.activity_date,
            channel: actForm.channel,
            outcome: actForm.outcome,
            notes: actForm.notes,
            closings: validClosings,
          }),
        });
        toast.success('Call Report berhasil diperbarui.');
      } else {
        await apiFetch('/activities', {
          method: 'POST',
          body: JSON.stringify({
            client_id: id,
            activity_date: actForm.activity_date,
            channel: actForm.channel,
            outcome: actForm.outcome,
            notes: actForm.notes,
            closings: validClosings,
            completed_next_step_id: completingStep?.id || null,
            next_step:
              actForm.next_title && actForm.next_due
                ? { title: actForm.next_title, due_date: actForm.next_due }
                : null,
          }),
        });
        toast.success(
          completingStep
            ? 'Jadwal selesai dan hasil kunjungan tercatat!'
            : 'Call Report berhasil dicatat.',
        );
      }

      setShowLogModal(false);
      setActForm(makeDefaultActForm());
      setEditingActivityId(null);
      setCompletingStep(null);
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

  const canEditClient = isPrivileged || client.assigned_to === user?.id;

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
      {/* Top Bar: Back Button + Breadcrumb */}
      <div className='flex items-center gap-3 text-xs text-slate-500'>
        <Button
          style={{ cursor: 'pointer' }}
          component={Link}
          to='/nasabah'
          variant='default'
          size='compact-xs'
          leftSection={<ArrowLeft size={13} />}
        >
          Back
        </Button>
        <div className='flex items-center gap-1.5 truncate'>
          <Link
            to='/nasabah'
            className='hover:text-indigo-600 transition-colors'
          >
            Clients & Pipeline
          </Link>
          <span>/</span>
          <span className='text-slate-900 font-medium truncate'>
            {client.name}
          </span>
        </div>
      </div>

      {/* Header Profil */}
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

              <Text size='sm' c='dimmed' mt={4}>
                Assigned RM:{' '}
                <span className='font-medium text-slate-800'>
                  {client.pic_user?.full_name || '-'}
                </span>
              </Text>

              <div className='flex flex-wrap items-center gap-4 mt-3 text-xs text-slate-600'>
                {client.pic_name && (
                  <span className='inline-flex items-center gap-1.5'>
                    <User size={14} className='text-slate-400' /> Key Person:{' '}
                    <b>{client.pic_name}</b>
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

          <Group gap='xs'>
            {canEditClient && (
              <Button
                style={{ cursor: 'pointer' }}
                variant='default'
                leftSection={<Pencil size={15} />}
                onClick={openEditClient}
              >
                Edit
              </Button>
            )}
            <Button
              style={{ cursor: 'pointer' }}
              leftSection={<Plus size={16} />}
              onClick={openNewLog}
            >
              Log Call Report
            </Button>
          </Group>
        </div>
      </Paper>

      {/* Grid 2 Kolom */}
      <div className='grid grid-cols-1 lg:grid-cols-3 gap-6 items-start'>
        {/* Kolom Kiri (2/3): Timeline Call Report */}
        <div className='lg:col-span-2 space-y-3'>
          <div className='flex items-center gap-1.5 flex-wrap'>
            {CHANNELS.map((c) => (
              <button
                style={{ cursor: 'pointer' }}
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

          <Paper withBorder p='lg' radius='md' className='bg-white'>
            {Object.keys(grouped).length === 0 ? (
              <div className='py-10 text-center text-sm text-slate-400'>
                Belum ada Call Report tercatat. Gunakan <b>+ Schedule</b> di
                kanan untuk merencanakan kunjungan, atau <b>Log Call Report</b>{' '}
                untuk mencatat hasil interaksi.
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
                      {date === today ? 'TODAY' : formatDate(date)}
                    </Text>

                    <Timeline
                      active={acts.length}
                      bulletSize={28}
                      lineWidth={2}
                      color='indigo'
                    >
                      {acts.map((a) => {
                        const outCfg = OUTCOME_LABELS[a.outcome] || {
                          label: a.outcome,
                          color: 'gray',
                        };
                        const canEdit = isPrivileged || a.user_id === user?.id;
                        return (
                          <Timeline.Item
                            key={a.id}
                            bullet={channelIcon(a.channel)}
                            title={
                              <div className='flex items-center justify-between gap-2'>
                                <Group gap='xs'>
                                  <span className='text-sm font-semibold text-slate-900'>
                                    {a.channel}
                                  </span>
                                  <Badge
                                    size='xs'
                                    variant='light'
                                    color={outCfg.color}
                                  >
                                    {outCfg.label}
                                  </Badge>
                                </Group>

                                {canEdit && (
                                  <Group gap={4}>
                                    <Tooltip label='Edit Call Report'>
                                      <ActionIcon
                                        variant='subtle'
                                        color='gray'
                                        size='sm'
                                        onClick={() => openEditActivity(a)}
                                      >
                                        <Pencil size={13} />
                                      </ActionIcon>
                                    </Tooltip>
                                    <Tooltip label='Hapus'>
                                      <ActionIcon
                                        variant='subtle'
                                        color='red'
                                        size='sm'
                                        onClick={() =>
                                          handleDeleteActivity(a.id)
                                        }
                                      >
                                        <Trash2 size={13} />
                                      </ActionIcon>
                                    </Tooltip>
                                  </Group>
                                )}
                              </div>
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
                                      : `${cl.amount} NOA`}
                                  </Badge>
                                ))}
                              </Group>
                            )}

                            <Text size='xs' c='dimmed' mt={6}>
                              Logged by {a.user?.full_name || 'RM'}
                            </Text>
                          </Timeline.Item>
                        );
                      })}
                    </Timeline>
                  </div>
                ))}
              </div>
            )}
          </Paper>
        </div>

        {/* Kolom Kanan (1/3): Engagement & Planned Next Steps */}
        <div className='space-y-4'>
          <Paper withBorder p='lg' radius='md' className='bg-white'>
            <Text fw={600} size='sm'>
              Engagement Summary
            </Text>
            <Text size='xs' c='dimmed' mt={2}>
              Last touch: {formatDate(client.summary?.last_contact_date)}
            </Text>

            <div className='grid grid-cols-2 gap-3 mt-4'>
              <div className='bg-slate-50 border border-slate-100 rounded-lg p-3'>
                <Text size='xs' c='dimmed'>
                  Call Reports
                </Text>
                <p className='text-2xl font-bold text-slate-900 mt-0.5'>
                  {client.summary?.total_activities || 0}
                </p>
              </div>
              <div className='bg-slate-50 border border-slate-100 rounded-lg p-3'>
                <Text size='xs' c='dimmed'>
                  Closed Won
                </Text>
                <p className='text-2xl font-bold text-teal-600 mt-0.5'>
                  {client.summary?.total_closings || 0}
                </p>
              </div>
            </div>
          </Paper>

          <Paper withBorder p='lg' radius='md' className='bg-white'>
            <Group justify='space-between' mb='sm'>
              <Text fw={600} size='sm'>
                Next Steps (Rencana)
              </Text>
              <Button
                style={{ cursor: 'pointer' }}
                variant='light'
                size='compact-xs'
                leftSection={<Plus size={12} />}
                onClick={() => setShowStepModal(true)}
              >
                Schedule
              </Button>
            </Group>

            {openSteps.length === 0 ? (
              <Text size='xs' c='dimmed'>
                Belum ada rencana kunjungan/follow-up. Klik <b>+ Schedule</b>{' '}
                untuk menjadwalkan.
              </Text>
            ) : (
              <div className='space-y-3'>
                {openSteps.map((s) => {
                  const isLate = s.due_date < today;
                  const canModifyStep = isPrivileged || s.user_id === user?.id;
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
                          {isLate ? 'Overdue · ' : 'Due '}
                          {formatDate(s.due_date)}
                        </p>
                      </div>
                      {canModifyStep && (
                        <Group gap='xs'>
                          <Button
                            style={{ cursor: 'pointer' }}
                            size='xs'
                            variant='default'
                            radius='xl'
                            onClick={() => handleSkipStep(s.id)}
                          >
                            Skip
                          </Button>
                          <Button
                            style={{ cursor: 'pointer' }}
                            size='xs'
                            radius='xl'
                            leftSection={<Check size={14} />}
                            onClick={() => openCompleteStepLog(s)}
                          >
                            Complete & Log
                          </Button>
                        </Group>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </Paper>
        </div>
      </div>

      {/* Modal 1: Edit Profil Nasabah */}
      <Modal
        opened={showEditClientModal}
        onClose={() => setShowEditClientModal(false)}
        title={
          <span className='font-semibold text-slate-900'>
            Edit Client Profile
          </span>
        }
        size='lg'
        centered
      >
        <form onSubmit={handleUpdateClient} className='space-y-3.5'>
          <div className='grid grid-cols-1 sm:grid-cols-3 gap-3'>
            <div className='sm:col-span-2'>
              <TextInput
                label='Client / Company Name'
                required
                value={clientForm.name}
                onChange={(e) =>
                  setClientForm({ ...clientForm, name: e.currentTarget.value })
                }
              />
            </div>
            <Select
              label='Segment'
              required
              value={clientForm.segment}
              onChange={(val) =>
                setClientForm({ ...clientForm, segment: val || 'WHOLESALE' })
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
              value={clientForm.pic_name}
              onChange={(e) =>
                setClientForm({
                  ...clientForm,
                  pic_name: e.currentTarget.value,
                })
              }
            />
            <TextInput
              label='Phone / WhatsApp'
              value={clientForm.pic_phone}
              onChange={(e) =>
                setClientForm({
                  ...clientForm,
                  pic_phone: e.currentTarget.value,
                })
              }
            />
          </div>

          <TextInput
            label='Address / Area'
            value={clientForm.address}
            onChange={(e) =>
              setClientForm({ ...clientForm, address: e.currentTarget.value })
            }
          />

          {isPrivileged && (
            <Select
              label='Assigned RM'
              searchable
              value={clientForm.assigned_to}
              onChange={(val) =>
                setClientForm({ ...clientForm, assigned_to: val || user.id })
              }
              data={users.map((u) => ({
                value: u.id,
                label: `${u.full_name} (${u.role})`,
              }))}
            />
          )}

          <MultiSelect
            label='Existing Product Holding'
            data={PROD_OPTIONS}
            value={clientForm.existing_products}
            onChange={(val) =>
              setClientForm({ ...clientForm, existing_products: val })
            }
            searchable
            clearable
          />

          <Group justify='flex-end' mt='md'>
            <Button
              style={{ cursor: 'pointer' }}
              variant='subtle'
              color='gray'
              onClick={() => setShowEditClientModal(false)}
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

      {/* Modal 2: Buat Jadwal Rencana Kunjungan / Follow-up */}
      <Modal
        opened={showStepModal}
        onClose={() => setShowStepModal(false)}
        title={
          <span className='font-semibold text-slate-900'>
            Schedule Next Step — {client.name}
          </span>
        }
        centered
      >
        <form onSubmit={handleCreateSchedule} className='space-y-4'>
          <TextInput
            label='Rencana Aktivitas / Kunjungan'
            placeholder='Contoh: Visit bahas penawaran Payroll & Giro'
            required
            value={stepForm.title}
            onChange={(e) =>
              setStepForm({ ...stepForm, title: e.currentTarget.value })
            }
          />
          <TextInput
            label='Target Tanggal (Due Date)'
            type='date'
            min={today}
            required
            value={stepForm.due_date}
            onChange={(e) =>
              setStepForm({ ...stepForm, due_date: e.currentTarget.value })
            }
          />
          <Group justify='flex-end' mt='md'>
            <Button
              style={{ cursor: 'pointer' }}
              variant='subtle'
              color='gray'
              onClick={() => setShowStepModal(false)}
            >
              Cancel
            </Button>
            <Button
              style={{ cursor: 'pointer' }}
              type='submit'
              loading={submitting}
            >
              Save Schedule
            </Button>
          </Group>
        </form>
      </Modal>

      {/* Modal 3: Create / Edit Call Report (dengan Backdate Support) */}
      <Modal
        opened={showLogModal}
        onClose={() => setShowLogModal(false)}
        title={
          <span className='font-semibold text-slate-900'>
            {editingActivityId
              ? 'Edit Call Report'
              : completingStep
                ? `Complete & Log Result — ${completingStep.title}`
                : `Log Call Report — ${client.name}`}
          </span>
        }
        size='lg'
        centered
      >
        <form onSubmit={handleSubmitActivity} className='space-y-4'>
          <div className='grid grid-cols-1 sm:grid-cols-3 gap-3'>
            <TextInput
              label='Activity Date'
              type='date'
              max={today}
              required
              value={actForm.activity_date}
              onChange={(e) =>
                setActForm({ ...actForm, activity_date: e.currentTarget.value })
              }
            />
            <Select
              label='Activity Type'
              value={actForm.channel}
              onChange={(val) =>
                setActForm({ ...actForm, channel: val || 'KUNJUNGAN' })
              }
              data={[
                { value: 'KUNJUNGAN', label: 'On-site Visit' },
                { value: 'TELEPON', label: 'Phone Call' },
                { value: 'WHATSAPP', label: 'WhatsApp' },
                { value: 'CATATAN', label: 'Internal Note' },
              ]}
            />
            <Select
              label='Pipeline Outcome'
              value={actForm.outcome}
              onChange={(val) =>
                setActForm({ ...actForm, outcome: val || 'BERMINAT' })
              }
              data={[
                { value: 'CLOSING', label: 'Closed Won' },
                { value: 'BERMINAT', label: 'Hot Prospect' },
                { value: 'FOLLOW_UP', label: 'Follow-up' },
                { value: 'BELUM_BERMINAT', label: 'Closed Lost / Drop' },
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
                  Realisasi Produk (Volume Rp / NOA)
                </Text>
                <Button
                  style={{ cursor: 'pointer' }}
                  variant='subtle'
                  size='compact-xs'
                  onClick={handleAddClosingRow}
                >
                  + Add Product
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
                      suffix={row.value_type === 'UNIT' ? ' NOA' : ''}
                      placeholder={
                        row.value_type === 'NOMINAL'
                          ? 'Rp 500.000.000'
                          : 'Jumlah NOA'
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
            label='Call Report Notes'
            placeholder='Ringkasan hasil diskusi dengan Key Person...'
            minRows={2}
            value={actForm.notes}
            onChange={(e) =>
              setActForm({ ...actForm, notes: e.currentTarget.value })
            }
          />

          {!editingActivityId && (
            <div className='border-t border-slate-200 pt-3 space-y-2'>
              <Text size='xs' fw={600}>
                Follow-up Next Step{' '}
                {['BERMINAT', 'FOLLOW_UP'].includes(actForm.outcome)
                  ? '(Required)'
                  : '(Optional)'}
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
                    placeholder='Contoh: Kirim simulasi special rate Giro'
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
          )}

          <Group justify='flex-end' mt='md'>
            <Button
              style={{ cursor: 'pointer' }}
              variant='subtle'
              color='gray'
              onClick={() => setShowLogModal(false)}
            >
              Cancel
            </Button>
            <Button
              style={{ cursor: 'pointer' }}
              type='submit'
              loading={submitting}
            >
              {editingActivityId ? 'Update Call Report' : 'Save Call Report'}
            </Button>
          </Group>
        </form>
      </Modal>
    </div>
  );
}
