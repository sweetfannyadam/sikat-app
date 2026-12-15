import { supabase } from '../config/supabase.js';

export const ALLOWED_ROLES = [
  'BM',
  'BOM',
  'BFTM',
  'BBC',
  'CScpv',
  'CSR',
  'BFTS',
  'Teller',
  'PLA',
  'Admin',
  'Axa',
  'Security',
  'Driver',
  'OB',
];

const MANAGER_ROLES = ['BM', 'BOM', 'BFTM', 'BBC'];

export const getUsers = async (req, res) => {
  try {
    let query = supabase
      .from('users')
      .select('id, full_name, email, role, is_active, created_at')
      .order('created_at', { ascending: true });

    if (req.query.all !== 'true') {
      query = query.eq('is_active', true);
    }

    const { data, error } = await query;
    if (error) throw error;
    res.json({ data });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const createUser = async (req, res) => {
  try {
    const { full_name, email, password, role } = req.body;

    if (!full_name || !email || !password || !role) {
      return res
        .status(400)
        .json({
          error: 'Nama lengkap, email, password, dan role wajib diisi.',
        });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password minimal 6 karakter.' });
    }
    if (!ALLOWED_ROLES.includes(role)) {
      return res
        .status(400)
        .json({ error: 'Role tidak terdaftar dalam standar cabang.' });
    }

    const cleanEmail = email.trim().toLowerCase();

    const { data: authData, error: authErr } =
      await supabase.auth.admin.createUser({
        email: cleanEmail,
        password,
        email_confirm: true,
        user_metadata: { full_name: full_name.trim(), role },
      });

    if (authErr) {
      return res.status(400).json({ error: authErr.message });
    }

    const newUserId = authData.user.id;

    const { data: profile, error: dbErr } = await supabase
      .from('users')
      .upsert([
        {
          id: newUserId,
          full_name: full_name.trim(),
          email: cleanEmail,
          role,
          is_active: true,
        },
      ])
      .select()
      .single();

    if (dbErr) {
      await supabase.auth.admin.deleteUser(newUserId);
      throw dbErr;
    }

    res.status(201).json({ data: profile });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const updateUser = async (req, res) => {
  try {
    const { id } = req.params;
    const { full_name, role, is_active, password } = req.body;

    if (id === req.user.id) {
      if (is_active === false) {
        return res
          .status(400)
          .json({ error: 'Anda tidak dapat menonaktifkan akun sendiri.' });
      }
      if (role && role !== req.user.role) {
        return res
          .status(400)
          .json({ error: 'Anda tidak dapat mengubah role akun sendiri.' });
      }
    }

    if (role !== undefined && !ALLOWED_ROLES.includes(role)) {
      return res.status(400).json({ error: 'Role tidak valid.' });
    }

    const updates = {};
    if (full_name !== undefined) updates.full_name = full_name.trim();
    if (role !== undefined) updates.role = role;
    if (typeof is_active === 'boolean') updates.is_active = is_active;

    const { data, error } = await supabase
      .from('users')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;

    const authUpdates = {};
    if (typeof is_active === 'boolean') {
      authUpdates.ban_duration = is_active ? 'none' : '876000h';
    }
    if (password && password.length >= 6) {
      authUpdates.password = password;
    }
    if (Object.keys(authUpdates).length > 0) {
      await supabase.auth.admin.updateUserById(id, authUpdates);
    }

    res.json({ data });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export { MANAGER_ROLES };
