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
    const { data: authData, error: authError } =
      await supabase.auth.getUser(token);

    if (authError || !authData?.user) {
      return res
        .status(401)
        .json({ error: 'Token tidak valid atau sudah kedaluwarsa.' });
    }

    // Ambil profil dan role dari tabel users
    const { data: profile, error: profileError } = await supabase
      .from('users')
      .select('id, full_name, email, role, is_active')
      .eq('id', authData.user.id)
      .single();

    if (profileError || !profile || !profile.is_active) {
      if (authError || !authData?.user) {
        console.error('Detail Auth Error dari Supabase:', authError); // <-- tambahkan baris ini
        return res
          .status(401)
          .json({ error: 'Token tidak valid atau sudah kedaluwarsa.' });
      }
      return res
        .status(403)
        .json({ error: 'Akun pegawai tidak ditemukan atau nonaktif.' });
    }

    req.user = profile;
    next();
  } catch (err) {
    res
      .status(500)
      .json({ error: 'Terjadi kesalahan saat verifikasi autentikasi.' });
  }
};
