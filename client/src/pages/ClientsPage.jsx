import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, X } from 'lucide-react';
import { toast } from 'sonner';
import { apiFetch } from '../lib/api';
import { formatDate } from '../lib/format';
import { useAuth } from '../context/AuthContext';

const PROD_OPTIONS = [
  'Giro',
  'Tabungan',
  'Deposito',
  'm-Banking',
  'Kopra',
  'QRIS',
  'Payroll',
];

const statusBadge = (status) => {
  if (status === 'OVERDUE')
    return (
      <span className='px-2 py-0.5 text-xs font-medium rounded-full bg-red-50 text-red-700 border border-red-200'>
        Terlambat
      </span>
    );
  if (status === 'TODAY')
    return (
      <span className='px-2 py-0.5 text-xs font-medium rounded-full bg-amber-50 text-amber-700 border border-amber-200'>
        Hari Ini
      </span>
    );
  if (status === 'UPCOMING')
    return (
      <span className='px-2 py-0.5 text-xs font-medium rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200'>
        Terjadwal
      </span>
    );
  return (
    <span className='px-2 py-0.5 text-xs font-medium rounded-full bg-slate-100 text-slate-600'>
      Belum ada jadwal
    </span>
  );
};

export default function ClientsPage() {
  const { user } = useAuth();
  const [clients, setClients] = useState([]);
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');
  const [segment, setSegment] = useState('');
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);

  const [form, setForm] = useState({
    name: '',
    segment: 'WHOLESALE',
    pic_name: '',
    pic_phone: '',
    address: '',
    assigned_to: '',
    existing_products: [],
  });

  const loadData = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      if (segment) params.set('segment', segment);
      const [clRes, usRes] = await Promise.all([
        apiFetch(`/clients?${params.toString()}`),
        apiFetch('/users'),
      ]);
      setClients(clRes.data || []);
      setUsers(usRes.data || []);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [segment]);

  const handleSearch = (e) => {
    e.preventDefault();
    loadData();
  };

  const toggleProd = (p) => {
    setForm((prev) => ({
      ...prev,
      existing_products: prev.existing_products.includes(p)
        ? prev.existing_products.filter((x) => x !== p)
        : [...prev.existing_products, p],
    }));
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await apiFetch('/clients', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          assigned_to: form.assigned_to || user.id,
        }),
      });
      toast.success('Nasabah berhasil ditambahkan.');
      setShowModal(false);
      setForm({
        name: '',
        segment: 'WHOLESALE',
        pic_name: '',
        pic_phone: '',
        address: '',
        assigned_to: '',
        existing_products: [],
      });
      loadData();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className='space-y-5'>
      <div className='flex flex-wrap items-center justify-between gap-3'>
        <div>
          <h1 className='text-xl font-semibold text-slate-900'>
            Nasabah & Prospek
          </h1>
          <p className='text-sm text-slate-500'>
            Kelola daftar nasabah cabang dan pantau tenggat tindak lanjut.
          </p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className='inline-flex items-center gap-1.5 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium rounded-lg transition-colors cursor-pointer'
        >
          <Plus className='w-4 h-4' />
          Tambah Nasabah
        </button>
      </div>

      {/* Filter Bar */}
      <div className='flex flex-wrap items-center gap-3'>
        <form
          onSubmit={handleSearch}
          className='relative flex-1 min-w-[240px] max-w-sm'
        >
          <Search className='w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2' />
          <input
            type='text'
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder='Cari nama nasabah lalu tekan Enter...'
            className='w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500'
          />
        </form>

        <div className='flex items-center gap-1 bg-white border border-slate-200 rounded-lg p-1 text-xs font-medium'>
          {[
            ['', 'Semua'],
            ['WHOLESALE', 'Wholesale'],
            ['RETAIL', 'Retail'],
          ].map(([val, lbl]) => (
            <button
              key={val}
              type='button'
              onClick={() => setSegment(val)}
              className={`px-3 py-1.5 rounded-md cursor-pointer transition-colors ${
                segment === val
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>
      </div>

      {/* Tabel Nasabah */}
      <div className='bg-white border border-slate-200 rounded-xl overflow-hidden'>
        <table className='w-full text-left border-collapse'>
          <thead>
            <tr className='border-b border-slate-200 bg-slate-50/60 text-xs font-medium text-slate-500 uppercase'>
              <th className='py-3 px-4'>Nasabah</th>
              <th className='py-3 px-4'>Segmen</th>
              <th className='py-3 px-4'>PIC Nasabah</th>
              <th className='py-3 px-4'>Pegawai (RM)</th>
              <th className='py-3 px-4'>Kontak Terakhir</th>
              <th className='py-3 px-4'>Status Tindak Lanjut</th>
            </tr>
          </thead>
          <tbody className='divide-y divide-slate-100 text-sm'>
            {loading ? (
              <tr>
                <td colSpan='6' className='py-8 text-center text-slate-400'>
                  Memuat data nasabah...
                </td>
              </tr>
            ) : clients.length === 0 ? (
              <tr>
                <td colSpan='6' className='py-8 text-center text-slate-400'>
                  Belum ada data nasabah.
                </td>
              </tr>
            ) : (
              clients.map((c) => (
                <tr
                  key={c.id}
                  className='hover:bg-slate-50/80 transition-colors'
                >
                  <td className='py-3 px-4'>
                    <Link
                      to={`/nasabah/${c.id}`}
                      className='font-medium text-slate-900 hover:text-indigo-600'
                    >
                      {c.name}
                    </Link>
                    {c.address && (
                      <p className='text-xs text-slate-500 truncate max-w-xs'>
                        {c.address}
                      </p>
                    )}
                  </td>
                  <td className='py-3 px-4'>
                    <span className='px-2 py-0.5 text-xs font-medium rounded-md bg-slate-100 text-slate-700'>
                      {c.segment}
                    </span>
                  </td>
                  <td className='py-3 px-4 text-slate-600'>
                    <div>{c.pic_name || '-'}</div>
                    {c.pic_phone && (
                      <div className='text-xs text-slate-400'>
                        {c.pic_phone}
                      </div>
                    )}
                  </td>
                  <td className='py-3 px-4 text-slate-600'>
                    {c.pic_user?.full_name || '-'}
                  </td>
                  <td className='py-3 px-4 text-slate-500'>
                    {formatDate(c.last_contact_date)}
                  </td>
                  <td className='py-3 px-4'>
                    {statusBadge(c.deadline_status)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Modal Tambah Nasabah */}
      {showModal && (
        <div className='fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4'>
          <div className='bg-white border border-slate-200 rounded-xl w-full max-w-lg p-6 shadow-lg'>
            <div className='flex items-center justify-between mb-4'>
              <h2 className='text-base font-semibold text-slate-900'>
                Tambah Nasabah / Prospek
              </h2>
              <button
                onClick={() => setShowModal(false)}
                className='text-slate-400 hover:text-slate-600 cursor-pointer'
              >
                <X className='w-5 h-5' />
              </button>
            </div>

            <form onSubmit={handleCreate} className='space-y-4 text-sm'>
              <div className='grid grid-cols-3 gap-3'>
                <div className='col-span-2'>
                  <label className='block font-medium text-slate-700 mb-1'>
                    Nama Perusahaan / Nasabah *
                  </label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder='PT Arunika Logistik'
                    className='w-full px-3 py-2 border border-slate-200 rounded-lg'
                  />
                </div>
                <div>
                  <label className='block font-medium text-slate-700 mb-1'>
                    Segmen *
                  </label>
                  <select
                    value={form.segment}
                    onChange={(e) =>
                      setForm({ ...form, segment: e.target.value })
                    }
                    className='w-full px-3 py-2 border border-slate-200 rounded-lg bg-white'
                  >
                    <option value='WHOLESALE'>Wholesale</option>
                    <option value='RETAIL'>Retail</option>
                  </select>
                </div>
              </div>

              <div className='grid grid-cols-2 gap-3'>
                <div>
                  <label className='block font-medium text-slate-700 mb-1'>
                    Nama PIC
                  </label>
                  <input
                    value={form.pic_name}
                    onChange={(e) =>
                      setForm({ ...form, pic_name: e.target.value })
                    }
                    placeholder='Ibu Rina (Finance)'
                    className='w-full px-3 py-2 border border-slate-200 rounded-lg'
                  />
                </div>
                <div>
                  <label className='block font-medium text-slate-700 mb-1'>
                    No. Telepon / WA
                  </label>
                  <input
                    value={form.pic_phone}
                    onChange={(e) =>
                      setForm({ ...form, pic_phone: e.target.value })
                    }
                    placeholder='0812xxxx'
                    className='w-full px-3 py-2 border border-slate-200 rounded-lg'
                  />
                </div>
              </div>

              <div>
                <label className='block font-medium text-slate-700 mb-1'>
                  Alamat
                </label>
                <input
                  value={form.address}
                  onChange={(e) =>
                    setForm({ ...form, address: e.target.value })
                  }
                  placeholder='Gedung Wisma Alia, Gambir'
                  className='w-full px-3 py-2 border border-slate-200 rounded-lg'
                />
              </div>

              {['KACAB', 'BFTM'].includes(user?.role) && (
                <div>
                  <label className='block font-medium text-slate-700 mb-1'>
                    Assign ke Pegawai
                  </label>
                  <select
                    value={form.assigned_to}
                    onChange={(e) =>
                      setForm({ ...form, assigned_to: e.target.value })
                    }
                    className='w-full px-3 py-2 border border-slate-200 rounded-lg bg-white'
                  >
                    <option value=''>Diri sendiri ({user.full_name})</option>
                    {users.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.full_name} ({u.role})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className='block font-medium text-slate-700 mb-1.5'>
                  Produk yang Sudah Dimiliki
                </label>
                <div className='flex flex-wrap gap-1.5'>
                  {PROD_OPTIONS.map((p) => (
                    <button
                      type='button'
                      key={p}
                      onClick={() => toggleProd(p)}
                      className={`px-2.5 py-1 rounded-full text-xs font-medium border cursor-pointer ${
                        form.existing_products.includes(p)
                          ? 'bg-indigo-50 border-indigo-300 text-indigo-700'
                          : 'bg-white border-slate-200 text-slate-600'
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>

              <div className='flex justify-end gap-2 pt-2'>
                <button
                  type='button'
                  onClick={() => setShowModal(false)}
                  className='px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer'
                >
                  Batal
                </button>
                <button
                  type='submit'
                  className='px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-lg cursor-pointer'
                >
                  Simpan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
