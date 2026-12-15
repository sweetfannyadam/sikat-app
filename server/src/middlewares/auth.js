import { supabase } from '../config/supabase.js';

export const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res
        .status(401)
        .json({ error: 'Token autentikasi tidak ditemukan.' });
    }

    const token = authHeader.split(' ')[1];
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser(token);

    if (error || !user) {
      return res
        .status(401)
        .json({ error: 'Sesi tidak valid atau sudah kedaluwarsa.' });
    }

    const { data: profile, error: profErr } = await supabase
      .from('users')
      .select('id, full_name, email, role, is_active')
      .eq('id', user.id)
      .single();

    if (profErr || !profile) {
      return res
        .status(403)
        .json({ error: 'Profil pegawai belum terdaftar di sistem.' });
    }

    if (!profile.is_active) {
      return res
        .status(403)
        .json({ error: 'Akun Anda telah dinonaktifkan. Hubungi BM/Admin.' });
    }

    req.user = profile;
    next();
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
