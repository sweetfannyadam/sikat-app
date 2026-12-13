import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Phone,
  MapPin,
  User,
  Plus,
  Check,
  Calendar,
  MessageSquare,
  FileText,
  Building2,
  X,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { apiFetch } from '../lib/api';
import { formatDate, formatRupiah } from '../lib/format';

const CHANNELS = [
  { key: 'ALL', label: 'Semua' },
  { key: 'KUNJUNGAN', label: 'Kunjungan' },
  { key: 'TELEPON', label: 'Telepon' },
  { key: 'WHATSAPP', label: 'WhatsApp' },
  { key: 'CATATAN', label: 'Catatan' },
];

const PRODUCT_CONFIG = [
  { code: 'GIRO', label: 'Giro (Rp)', value_type: 'NOMINAL' },
  { code: 'TABUNGAN', label: 'Tabungan (Rp)', value_type: 'NOMINAL' },
  { code: 'DEPOSITO', label: 'Deposito (Rp)', value_type: 'NOMINAL' },
  { code: 'MBANKING', label: 'm-Banking (Unit)', value_type: 'UNIT' },
  { code: 'KOPRA', label: 'Kopra (Unit)', value_type: 'UNIT' },
  { code: 'QRIS', label: 'QRIS / EDC (Unit)', value_type: 'UNIT' },
  { code: 'PAYROLL', label: 'Payroll (Unit)', value_type: 'UNIT' },
];

export default function ClientDetailPage() {
  const { id } = useParams();
  const [client, setClient] = useState(null);
  const [filterCh, setFilterCh] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [showLogModal, setShowLogModal] = useState(false);

  const [actForm, setActForm] = useState({
    channel: 'KUNJUNGAN',
    outcome: 'BERMINAT',
    notes: '',
    next_title: '',
    next_due: '',
    closings: [{ product_type: 'GIRO', value_type: 'NOMINAL', amount: '' }],
  });

  const loadDetail = async () => {
    try {
      setLoading(true);
      const res = await apiFetch(`/clients/${id}`);
      setClient(res.data);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDetail();
  }, [id]);

  const handleMarkStep = async (stepId, status) => {
    try {
      await apiFetch(`/next-steps/${stepId}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      toast.success(
        status === 'DONE'
          ? 'Tindak lanjut selesai.'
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
      return toast.error('Isi minimal satu nominal/unit produk yang closing.');
    }

    try {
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
      setActForm({
        channel: 'KUNJUNGAN',
        outcome: 'BERMINAT',
        notes: '',
        next_title: '',
        next_due: '',
        closings: [{ product_type: 'GIRO', value_type: 'NOMINAL', amount: '' }],
      });
      loadDetail();
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (loading)
    return (
      <div className='text-sm text-slate-500 py-8'>
        Memuat profil nasabah...
      </div>
    );
  if (!client)
    return (
      <div className='text-sm text-red-600 py-8'>Nasabah tidak ditemukan.</div>
    );

  const openSteps = (client.next_steps || [])
    .filter((s) => s.status === 'OPEN')
    .sort((a, b) => a.due_date.localeCompare(b.due_date));

  const filteredActivities = (client.activities || []).filter(
    (a) => filterCh === 'ALL' || a.channel === filterCh,
  );

  // Kelompokkan berdasarkan tanggal
  const grouped = filteredActivities.reduce((acc, act) => {
    const key = act.activity_date;
    if (!acc[key]) acc[key] = [];
    acc[key].push(act);
    return acc;
  }, {});

  const today = new Date().toISOString().split('T')[0];

  return (
    <div className='space-y-6'>
      {/* Breadcrumb */}
      <div className='text-xs text-slate-500 flex items-center gap-1.5'>
        <Link to='/nasabah' className='hover:text-slate-900'>
          Nasabah
        </Link>
        <span>/</span>
        <span className='text-slate-900 font-medium'>{client.name}</span>
      </div>

      {/* Header Profil (Gaya CRM Bersih) */}
      <div className='bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-start justify-between gap-4'>
        <div className='flex items-start gap-3.5'>
          <div className='w-11 h-11 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-600 shrink-0'>
            <Building2 className='w-5 h-5' />
          </div>
          <div>
            <div className='flex flex-wrap items-center gap-2'>
              <h1 className='text-xl font-semibold text-slate-900'>
                {client.name}
              </h1>
              <span className='px-2 py-0.5 text-xs font-medium rounded-full bg-indigo-50 text-indigo-700'>
                {client.segment}
              </span>
            </div>
            <p className='text-sm text-slate-500 mt-0.5'>
              RM Penanggung Jawab:{' '}
              <span className='text-slate-700 font-medium'>
                {client.pic_user?.full_name || '-'}
              </span>
            </p>
            <div className='flex flex-wrap items-center gap-4 mt-2.5 text-xs text-slate-600'>
              {client.pic_name && (
                <span className='inline-flex items-center gap-1.5'>
                  <User className='w-3.5 h-3.5 text-slate-400' />{' '}
                  {client.pic_name}
                </span>
              )}
              {client.pic_phone && (
                <span className='inline-flex items-center gap-1.5'>
                  <Phone className='w-3.5 h-3.5 text-slate-400' />{' '}
                  {client.pic_phone}
                </span>
              )}
              {client.address && (
                <span className='inline-flex items-center gap-1.5'>
                  <MapPin className='w-3.5 h-3.5 text-slate-400' />{' '}
                  {client.address}
                </span>
              )}
            </div>
            {client.existing_products?.length > 0 && (
              <div className='flex flex-wrap gap-1.5 mt-3'>
                {client.existing_products.map((p) => (
                  <span
                    key={p}
                    className='px-2 py-0.5 text-[11px] bg-slate-100 text-slate-600 rounded-md'
                  >
                    {p}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        <button
          onClick={() => setShowLogModal(true)}
          className='inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium rounded-lg transition-colors cursor-pointer'
        >
          <Plus className='w-4 h-4' />
          Log Aktivitas
        </button>
      </div>

      {/* Layout 2 Kolom: Kiri Timeline, Kanan Ringkasan & Next Step */}
      <div className='grid grid-cols-1 lg:grid-cols-3 gap-6 items-start'>
        {/* Kolom Kiri (2/3) */}
        <div className='lg:col-span-2 space-y-4'>
          <div className='flex items-center justify-between flex-wrap gap-2'>
            <div className='flex items-center gap-1.5 flex-wrap'>
              {CHANNELS.map((c) => (
                <button
                  key={c.key}
                  onClick={() => setFilterCh(c.key)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium cursor-pointer transition-colors ${
                    filterCh === c.key
                      ? 'bg-slate-900 text-white'
                      : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </div>

          <div className='bg-white border border-slate-200 rounded-xl p-5'>
            {Object.keys(grouped).length === 0 ? (
              <p className='text-sm text-slate-400 py-6 text-center'>
                Belum ada riwayat aktivitas tercatat.
              </p>
            ) : (
              <div className='space-y-6'>
                {Object.entries(grouped).map(([date, acts]) => (
                  <div key={date}>
                    <p className='text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-3'>
                      {date === today ? 'HARI INI' : formatDate(date)}
                    </p>
                    <div className='space-y-4'>
                      {acts.map((a) => (
                        <div key={a.id} className='flex items-start gap-3'>
                          <div className='w-7 h-7 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 mt-0.5 shrink-0'>
                            {a.channel === 'TELEPON' ? (
                              <Phone className='w-3.5 h-3.5' />
                            ) : a.channel === 'WHATSAPP' ? (
                              <MessageSquare className='w-3.5 h-3.5' />
                            ) : a.channel === 'CATATAN' ? (
                              <FileText className='w-3.5 h-3.5' />
                            ) : (
                              <MapPin className='w-3.5 h-3.5' />
                            )}
                          </div>
                          <div className='flex-1 min-w-0'>
                            <div className='flex flex-wrap items-center gap-2 text-sm'>
                              <span className='font-medium text-slate-900'>
                                {a.channel}
                              </span>
                              <span
                                className={`px-2 py-0.5 text-[11px] font-medium rounded-full ${
                                  a.outcome === 'CLOSING'
                                    ? 'bg-emerald-50 text-emerald-700'
                                    : a.outcome === 'BERMINAT'
                                      ? 'bg-indigo-50 text-indigo-700'
                                      : 'bg-slate-100 text-slate-600'
                                }`}
                              >
                                {a.outcome}
                              </span>
                            </div>
                            {a.notes && (
                              <p className='text-sm text-slate-600 mt-1'>
                                {a.notes}
                              </p>
                            )}

                            {/* Tampilkan Badge Produk Closing */}
                            {a.closings?.length > 0 && (
                              <div className='flex flex-wrap gap-1.5 mt-2'>
                                {a.closings.map((cl) => (
                                  <span
                                    key={cl.id}
                                    className='px-2.5 py-0.5 text-xs font-medium rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200'
                                  >
                                    {cl.product_type}:{' '}
                                    {cl.value_type === 'NOMINAL'
                                      ? formatRupiah(cl.amount)
                                      : `${cl.amount} Unit`}
                                  </span>
                                ))}
                              </div>
                            )}

                            <p className='text-xs text-slate-400 mt-1'>
                              oleh {a.user?.full_name || 'Pegawai'}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Kolom Kanan (1/3): Engagement & Next Step */}
        <div className='space-y-4'>
          <div className='bg-white border border-slate-200 rounded-xl p-5'>
            <h3 className='text-sm font-semibold text-slate-900'>
              Ringkasan Interaksi
            </h3>
            <p className='text-xs text-slate-500 mt-0.5'>
              Kontak terakhir: {formatDate(client.summary?.last_contact_date)}
            </p>
            <div className='grid grid-cols-2 gap-3 mt-4'>
              <div className='bg-slate-50 rounded-lg p-3'>
                <p className='text-xs text-slate-500'>Total Aktivitas</p>
                <p className='text-xl font-semibold text-slate-900 mt-0.5'>
                  {client.summary?.total_activities || 0}
                </p>
              </div>
              <div className='bg-slate-50 rounded-lg p-3'>
                <p className='text-xs text-slate-500'>Produk Closing</p>
                <p className='text-xl font-semibold text-emerald-600 mt-0.5'>
                  {client.summary?.total_closings || 0}
                </p>
              </div>
            </div>
          </div>

          <div className='bg-white border border-slate-200 rounded-xl p-5'>
            <h3 className='text-sm font-semibold text-slate-900 mb-3'>
              Langkah Berikutnya (Next Step)
            </h3>
            {openSteps.length === 0 ? (
              <p className='text-xs text-slate-400'>
                Tidak ada jadwal tindak lanjut terbuka.
              </p>
            ) : (
              <div className='space-y-3'>
                {openSteps.map((s) => {
                  const isLate = s.due_date < today;
                  return (
                    <div
                      key={s.id}
                      className='border border-slate-200 rounded-lg p-3 space-y-2.5'
                    >
                      <div>
                        <p className='text-sm font-medium text-slate-900'>
                          {s.title}
                        </p>
                        <p
                          className={`text-xs mt-0.5 flex items-center gap-1 ${isLate ? 'text-red-600 font-medium' : 'text-slate-500'}`}
                        >
                          <Calendar className='w-3.5 h-3.5' />
                          {isLate ? 'Terlambat · ' : 'Jatuh tempo '}
                          {formatDate(s.due_date)}
                        </p>
                      </div>
                      <div className='flex items-center gap-2'>
                        <button
                          onClick={() => handleMarkStep(s.id, 'SKIPPED')}
                          className='px-3 py-1.5 text-xs font-medium border border-slate-200 rounded-full text-slate-600 hover:bg-slate-50 cursor-pointer'
                        >
                          Lewati
                        </button>
                        <button
                          onClick={() => handleMarkStep(s.id, 'DONE')}
                          className='inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-indigo-600 hover:bg-indigo-700 text-white rounded-full cursor-pointer'
                        >
                          <Check className='w-3.5 h-3.5' /> Selesai
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modal Log Aktivitas */}
      {showLogModal && (
        <div className='fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4'>
          <div className='bg-white border border-slate-200 rounded-xl w-full max-w-lg p-6 shadow-lg max-h-[90vh] overflow-y-auto'>
            <div className='flex items-center justify-between mb-4'>
              <h2 className='text-base font-semibold text-slate-900'>
                Catat Aktivitas — {client.name}
              </h2>
              <button
                onClick={() => setShowLogModal(false)}
                className='text-slate-400 hover:text-slate-600 cursor-pointer'
              >
                <X className='w-5 h-5' />
              </button>
            </div>

            <form onSubmit={handleSubmitActivity} className='space-y-4 text-sm'>
              <div className='grid grid-cols-2 gap-3'>
                <div>
                  <label className='block font-medium text-slate-700 mb-1'>
                    Jenis Kontak
                  </label>
                  <select
                    value={actForm.channel}
                    onChange={(e) =>
                      setActForm({ ...actForm, channel: e.target.value })
                    }
                    className='w-full px-3 py-2 border border-slate-200 rounded-lg bg-white'
                  >
                    <option value='KUNJUNGAN'>Kunjungan</option>
                    <option value='TELEPON'>Telepon</option>
                    <option value='WHATSAPP'>WhatsApp</option>
                    <option value='CATATAN'>Catatan Internal</option>
                  </select>
                </div>
                <div>
                  <label className='block font-medium text-slate-700 mb-1'>
                    Hasil Interaksi
                  </label>
                  <select
                    value={actForm.outcome}
                    onChange={(e) =>
                      setActForm({ ...actForm, outcome: e.target.value })
                    }
                    className='w-full px-3 py-2 border border-slate-200 rounded-lg bg-white'
                  >
                    <option value='CLOSING'>Closing</option>
                    <option value='BERMINAT'>Berminat</option>
                    <option value='FOLLOW_UP'>Perlu Tindak Lanjut</option>
                    <option value='BELUM_BERMINAT'>Belum Berminat</option>
                  </select>
                </div>
              </div>

              {/* Input Dinamis Produk Closing */}
              {actForm.outcome === 'CLOSING' && (
                <div className='bg-emerald-50/60 border border-emerald-200 rounded-lg p-3 space-y-2.5'>
                  <div className='flex items-center justify-between'>
                    <span className='text-xs font-semibold text-emerald-900'>
                      Rincian Produk Closing
                    </span>
                    <button
                      type='button'
                      onClick={handleAddClosingRow}
                      className='text-xs font-medium text-indigo-600 hover:underline cursor-pointer'
                    >
                      + Tambah Produk
                    </button>
                  </div>
                  {actForm.closings.map((row, idx) => (
                    <div key={idx} className='flex items-center gap-2'>
                      <select
                        value={row.product_type}
                        onChange={(e) =>
                          handleClosingChange(
                            idx,
                            'product_type',
                            e.target.value,
                          )
                        }
                        className='px-2.5 py-1.5 border border-slate-200 rounded-lg bg-white text-xs'
                      >
                        {PRODUCT_CONFIG.map((p) => (
                          <option key={p.code} value={p.code}>
                            {p.label}
                          </option>
                        ))}
                      </select>
                      <input
                        type='number'
                        min='1'
                        required
                        value={row.amount}
                        onChange={(e) =>
                          handleClosingChange(idx, 'amount', e.target.value)
                        }
                        placeholder={
                          row.value_type === 'NOMINAL'
                            ? 'Nominal Rp (cth: 500000000)'
                            : 'Jumlah Unit'
                        }
                        className='flex-1 px-2.5 py-1.5 border border-slate-200 rounded-lg bg-white text-xs'
                      />
                      {actForm.closings.length > 1 && (
                        <button
                          type='button'
                          onClick={() => handleRemoveClosingRow(idx)}
                          className='text-slate-400 hover:text-red-600 cursor-pointer'
                        >
                          <Trash2 className='w-4 h-4' />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}

              <div>
                <label className='block font-medium text-slate-700 mb-1'>
                  Catatan
                </label>
                <textarea
                  rows='2'
                  value={actForm.notes}
                  onChange={(e) =>
                    setActForm({ ...actForm, notes: e.target.value })
                  }
                  placeholder='Ringkasan hasil pembicaraan dengan PIC...'
                  className='w-full px-3 py-2 border border-slate-200 rounded-lg'
                />
              </div>

              <div className='border-t border-slate-200 pt-3'>
                <p className='text-xs font-semibold text-slate-700 mb-2'>
                  Tindak Lanjut Berikutnya{' '}
                  {['BERMINAT', 'FOLLOW_UP'].includes(actForm.outcome)
                    ? '(Wajib)'
                    : '(Opsional)'}
                </p>
                <div className='grid grid-cols-3 gap-2'>
                  <input
                    type='date'
                    min={today}
                    value={actForm.next_due}
                    onChange={(e) =>
                      setActForm({ ...actForm, next_due: e.target.value })
                    }
                    className='px-2.5 py-2 border border-slate-200 rounded-lg text-xs'
                  />
                  <input
                    type='text'
                    value={actForm.next_title}
                    onChange={(e) =>
                      setActForm({ ...actForm, next_title: e.target.value })
                    }
                    placeholder='Contoh: Kirim simulasi rate Giro'
                    className='col-span-2 px-3 py-2 border border-slate-200 rounded-lg text-xs'
                  />
                </div>
              </div>

              <div className='flex justify-end gap-2 pt-2'>
                <button
                  type='button'
                  onClick={() => setShowLogModal(false)}
                  className='px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer'
                >
                  Batal
                </button>
                <button
                  type='submit'
                  className='px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-lg cursor-pointer'
                >
                  Simpan Aktivitas
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
