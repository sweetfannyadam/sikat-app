import { supabase } from '../config/supabase.js';
import { calculateFundingRollup } from '../services/fundingService.js';

export const getDashboardSummary = async (req, res) => {
  try {
    const now = new Date();
    const month =
      req.query.month ||
      `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    coconst[(yr, mo)] = month.split('-').map(Number);
    const lastDay = new Date(yr, mo, 0).getDate(); // Otomatis 28/29/30/31
    const startDate = `${month}-01`;
    const endDate = `${month}-${String(lastDay).padStart(2, '0')}`;

    const filterUserId =
      req.user.role === 'PEGAWAI' ? req.user.id : req.query.userId || null;

    // 1. Ambil data closings + segmen nasabah
    let clQuery = supabase
      .from('closings')
      .select('product_type, value_type, amount, user_id, clients(segment)')
      .gte('closing_date', startDate)
      .lte('closing_date', endDate);

    if (filterUserId) clQuery = clQuery.eq('user_id', filterUserId);
    const { data: closings, error: clErr } = await clQuery;
    if (clErr) throw clErr;

    // 2. Ambil target cabang bulan tersebut
    const { data: targets, error: tgErr } = await supabase
      .from('branch_targets')
      .select('metric_code, target_value')
      .eq('period_month', month);
    if (tgErr) throw tgErr;

    // 3. Hitung tindak lanjut terlambat
    const today = now.toISOString().split('T')[0];
    let nsQuery = supabase
      .from('next_steps')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'OPEN')
      .lt('due_date', today);

    if (filterUserId) nsQuery = nsQuery.eq('user_id', filterUserId);
    const { count: overdueCount } = await nsQuery;

    const realized = calculateFundingRollup(closings);
    const targetMap = {};
    (targets || []).forEach((t) => {
      targetMap[t.metric_code] = Number(t.target_value) || 0;
    });

    res.json({
      period_month: month,
      realized,
      targets: targetMap,
      overdue_next_steps: overdueCount || 0,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
