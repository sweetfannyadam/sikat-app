import { supabase } from '../config/supabase.js';

export const createActivity = async (req, res) => {
  try {
    const {
      client_id,
      channel,
      outcome,
      notes,
      activity_date,
      closings = [],
      next_step,
    } = req.body;

    if (!client_id || !channel || !outcome) {
      return res
        .status(400)
        .json({ error: 'Nasabah, kanal kontak, dan hasil wajib diisi.' });
    }

    const dateStr = activity_date || new Date().toISOString().split('T')[0];

    // 1. Simpan aktivitas utama
    const { data: activity, error: actErr } = await supabase
      .from('activities')
      .insert([
        {
          client_id,
          user_id: req.user.id,
          channel,
          outcome,
          notes,
          activity_date: dateStr,
        },
      ])
      .select()
      .single();

    if (actErr) throw actErr;

    // 2. Simpan array closings jika outcome === CLOSING
    if (outcome === 'CLOSING' && closings.length > 0) {
      const closingRows = closings.map((c) => ({
        activity_id: activity.id,
        client_id,
        user_id: req.user.id,
        product_type: c.product_type,
        value_type: c.value_type,
        amount: Number(c.amount),
        closing_date: dateStr,
      }));
      const { error: clErr } = await supabase
        .from('closings')
        .insert(closingRows);
      if (clErr) throw clErr;
    }

    // 3. Simpan next_step otomatis jika diisi
    if (next_step && next_step.title && next_step.due_date) {
      const { error: nsErr } = await supabase.from('next_steps').insert([
        {
          client_id,
          user_id: req.user.id,
          source_activity_id: activity.id,
          title: next_step.title,
          due_date: next_step.due_date,
          status: 'OPEN',
        },
      ]);
      if (nsErr) throw nsErr;
    }

    res.status(201).json({ data: activity });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const deleteActivity = async (req, res) => {
  try {
    const { id } = req.params;
    let query = supabase.from('activities').delete().eq('id', id);

    if (req.user.role !== 'KACAB') {
      query = query.eq('user_id', req.user.id);
    }

    const { error } = await query;
    if (error) throw error;
    res.json({ message: 'Aktivitas berhasil dihapus.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
