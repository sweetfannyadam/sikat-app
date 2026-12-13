import { supabase } from '../config/supabase.js';

export const getTargets = async (req, res) => {
  try {
    const { month } = req.query;
    const { data, error } = await supabase
      .from('branch_targets')
      .select('*')
      .eq('period_month', month);

    if (error) throw error;
    res.json({ data });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const upsertTargets = async (req, res) => {
  try {
    const { period_month, targets } = req.body; // targets: [{ metric_code, target_value }]
    if (!period_month || !Array.isArray(targets)) {
      return res
        .status(400)
        .json({ error: 'Format period_month dan targets tidak valid.' });
    }

    const rows = targets.map((t) => ({
      period_month,
      metric_code: t.metric_code,
      target_value: Number(t.target_value) || 0,
      updated_by: req.user.id,
    }));

    const { data, error } = await supabase
      .from('branch_targets')
      .upsert(rows, { onConflict: 'period_month,metric_code' })
      .select();

    if (error) throw error;
    res.json({ data });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const getUsers = async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('users')
      .select('id, full_name, email, role, is_active')
      .order('full_name');

    if (error) throw error;
    res.json({ data });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
