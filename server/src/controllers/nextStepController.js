import { supabase } from '../config/supabase.js';

const PRIVILEGED_ROLES = ['BM'];

function getTodayWIB() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

export const getNextSteps = async (req, res) => {
  try {
    const isPrivileged = PRIVILEGED_ROLES.includes(req.user.role);

    let query = supabase
      .from('next_steps')
      .select('*, client:clients(id, name, segment), user:users(id, full_name)')
      .eq('status', 'OPEN')
      .order('due_date', { ascending: true });

    if (!isPrivileged) {
      query = query.eq('user_id', req.user.id);
    }

    const { data, error } = await query;
    if (error) throw error;

    const today = getTodayWIB();
    const grouped = {
      OVERDUE: data.filter((s) => s.due_date < today),
      TODAY: data.filter((s) => s.due_date === today),
      UPCOMING: data.filter((s) => s.due_date > today),
    };

    res.json({ data: grouped });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const createNextStep = async (req, res) => {
  try {
    const { client_id, title, due_date } = req.body;
    if (!client_id || !title || !due_date) {
      return res.status(400).json({
        error: 'Nasabah, deskripsi, dan tanggal jatuh tempo wajib diisi.',
      });
    }

    const { data, error } = await supabase
      .from('next_steps')
      .insert([
        { client_id, user_id: req.user.id, title, due_date, status: 'OPEN' },
      ])
      .select()
      .single();

    if (error) throw error;
    res.status(201).json({ data });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const updateNextStep = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, due_date, title } = req.body;

    const { data: existing, error: findErr } = await supabase
      .from('next_steps')
      .select('*')
      .eq('id', id)
      .single();

    if (findErr || !existing) {
      return res
        .status(404)
        .json({ error: 'Data tindak lanjut tidak ditemukan.' });
    }

    const isPrivileged = PRIVILEGED_ROLES.includes(req.user.role);
    if (!isPrivileged && existing.user_id !== req.user.id) {
      return res.status(403).json({
        error:
          'Anda tidak berhak mengubah status tindak lanjut milik pegawai lain.',
      });
    }

    const { data, error } = await supabase
      .from('next_steps')
      .update({
        ...(status && { status }),
        ...(due_date && { due_date }),
        ...(title && { title }),
      })
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    res.json({ data });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
