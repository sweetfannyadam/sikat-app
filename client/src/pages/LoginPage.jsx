import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    const { error: err } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    setLoading(false);
    if (err) {
      setError(err.message); // <-- ubah dari 'Email atau kata sandi salah.' menjadi err.message
      return;
    }
    // if (err) {
    //   setError('Email atau kata sandi salah.');
    //   return;
    // }
    navigate('/');
  };

  return (
    <div className='min-h-screen flex items-center justify-center bg-slate-50 p-4'>
      <div className='w-full max-w-sm bg-white border border-slate-200 rounded-xl p-6 shadow-xs'>
        <div className='mb-6'>
          <h1 className='text-lg font-semibold text-slate-900'>
            Masuk ke SIKAT
          </h1>
          <p className='text-sm text-slate-500 mt-1'>
            Gunakan akun pegawai cabang Anda.
          </p>
        </div>

        <form onSubmit={handleSubmit} className='space-y-4'>
          <div>
            <label className='block text-sm font-medium text-slate-700 mb-1'>
              Email
            </label>
            <input
              type='email'
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder='Masukkan email'
              className='w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500'
            />
          </div>
          <div>
            <label className='block text-sm font-medium text-slate-700 mb-1'>
              Kata Sandi
            </label>
            <input
              type='password'
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder='Masukkan kata sandi'
              className='w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500'
            />
          </div>

          {error && <p className='text-sm text-red-600'>{error}</p>}

          <button
            style={{ cursor: 'pointer' }}
            type='submit'
            disabled={loading}
            className='w-full py-2 px-4 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium rounded-lg transition-colors disabled:opacity-50 cursor-pointer'
          >
            {loading ? 'Memproses...' : 'Masuk'}
          </button>
        </form>
      </div>
    </div>
  );
}
