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

async function getAssignedClientIds(userId) {
  const clientIds = new Set();

  // 1. Cek relasi multiple assignees jika tabelnya ada di Supabase
  for (const tableName of [
    'client_assignees',
    'client_assignments',
    'client_pics',
  ]) {
    try {
      const { data, error } = await supabase
        .from(tableName)
        .select('client_id')
        .eq('user_id', userId);

      if (!error && Array.isArray(data)) {
        data.forEach((row) => {
          if (row.client_id) clientIds.add(row.client_id);
        });
      }
    } catch {
      // Abaikan jika nama tabel tidak ada
    }
  }

  // 2. Cek juga kolom assigned_to langsung di tabel clients bila ada
  try {
    const { data, error } = await supabase
      .from('clients')
      .select('id')
      .eq('assigned_to', userId);

    if (!error && Array.isArray(data)) {
      data.forEach((row) => {
        if (row.id) clientIds.add(row.id);
      });
    }
  } catch {
    // Abaikan jika kolom assigned_to sudah tidak dipakai
  }

  return Array.from(clientIds);
}

export const getNextSteps = async (req, res) => {
  try {
    const isPrivileged = PRIVILEGED_ROLES.includes(req.user.role);

    const baseSelect = supabase
      .from('next_steps')
      .select('*, client:clients(id, name, segment), user:users(id, full_name)')
      .eq('status', 'OPEN')
      .order('due_date', { ascending: true });

    let rows = [];

    if (isPrivileged) {
      const { data, error } = await baseSelect;
      if (error) throw error;
      rows = data || [];
    } else {
      const assignedClientIds = await getAssignedClientIds(req.user.id);

      const queries = [
        supabase
          .from('next_steps')
          .select(
            '*, client:clients(id, name, segment), user:users(id, full_name)',
          )
          .eq('status', 'OPEN')
          .eq('user_id', req.user.id)
          .order('due_date', { ascending: true }),
      ];

      if (assignedClientIds.length > 0) {
        queries.push(
          supabase
            .from('next_steps')
            .select(
              '*, client:clients(id, name, segment), user:users(id, full_name)',
            )
            .eq('status', 'OPEN')
            .in('client_id', assignedClientIds)
            .order('due_date', { ascending: true }),
        );
      }

      const results = await Promise.all(queries);
      const mergedMap = new Map();

      for (const r of results) {
        if (r.error) throw r.error;
        for (const item of r.data || []) {
          mergedMap.set(item.id, item);
        }
      }

      rows = Array.from(mergedMap.values()).sort((a, b) =>
        String(a.due_date).localeCompare(String(b.due_date)),
      );
    }

    const today = getTodayWIB();
    const grouped = {
      OVERDUE: rows.filter((s) => s.due_date < today),
      TODAY: rows.filter((s) => s.due_date === today),
      UPCOMING: rows.filter((s) => s.due_date > today),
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
    const assignedClientIds = isPrivileged
      ? []
      : await getAssignedClientIds(req.user.id);
    const isAssignedToClient = assignedClientIds.includes(existing.client_id);

    if (
      !isPrivileged &&
      existing.user_id !== req.user.id &&
      !isAssignedToClient
    ) {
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
