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

export const createActivity = async (req, res) => {
  let createdActivityId = null;
  try {
    const {
      client_id,
      channel,
      outcome,
      notes,
      activity_date,
      closings = [],
      next_step,
      completed_next_step_id,
    } = req.body;

    if (!client_id || !channel || !outcome) {
      return res
        .status(400)
        .json({ error: 'Nasabah, jenis kontak, dan hasil wajib diisi.' });
    }

    const dateStr = activity_date || getTodayWIB();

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
    createdActivityId = activity.id;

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

    if (completed_next_step_id) {
      await supabase
        .from('next_steps')
        .update({ status: 'DONE' })
        .eq('id', completed_next_step_id);
    }

    res.status(201).json({ data: activity });
  } catch (err) {
    if (createdActivityId) {
      await supabase.from('activities').delete().eq('id', createdActivityId);
    }
    res.status(500).json({ error: err.message });
  }
};

export const updateActivity = async (req, res) => {
  try {
    const { id } = req.params;
    const { channel, outcome, notes, activity_date, closings = [] } = req.body;

    const { data: existing, error: findErr } = await supabase
      .from('activities')
      .select('*, closings(*)')
      .eq('id', id)
      .single();

    if (findErr || !existing) {
      return res.status(404).json({ error: 'Data aktivitas tidak ditemukan.' });
    }
    if (
      !PRIVILEGED_ROLES.includes(req.user.role) &&
      existing.user_id !== req.user.id
    ) {
      return res
        .status(403)
        .json({ error: 'Anda hanya dapat mengedit aktivitas milik sendiri.' });
    }

    const finalDate = activity_date || existing.activity_date;

    const { data: updated, error: updErr } = await supabase
      .from('activities')
      .update({ channel, outcome, notes, activity_date: finalDate })
      .eq('id', id)
      .select()
      .single();

    if (updErr) throw updErr;

    const oldClosings = existing.closings || [];
    await supabase.from('closings').delete().eq('activity_id', id);

    if (outcome === 'CLOSING' && closings.length > 0) {
      const closingRows = closings.map((c) => ({
        activity_id: id,
        client_id: existing.client_id,
        user_id: existing.user_id,
        product_type: c.product_type,
        value_type: c.value_type,
        amount: Number(c.amount),
        closing_date: finalDate,
      }));
      const { error: clErr } = await supabase
        .from('closings')
        .insert(closingRows);

      if (clErr) {
        if (oldClosings.length > 0) {
          const restore = oldClosings.map(({ id: _cid, ...rest }) => rest);
          await supabase.from('closings').insert(restore);
        }
        throw clErr;
      }
    }

    res.json({ data: updated });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const deleteActivity = async (req, res) => {
  try {
    const { id } = req.params;
    let query = supabase.from('activities').delete().eq('id', id);

    if (!PRIVILEGED_ROLES.includes(req.user.role)) {
      query = query.eq('user_id', req.user.id);
    }

    const { error } = await query;
    if (error) throw error;
    res.json({ message: 'Aktivitas berhasil dihapus.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
