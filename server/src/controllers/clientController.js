import { supabase } from '../config/supabase.js';

export const getClients = async (req, res) => {
  try {
    const { search, segment } = req.query;
    let query = supabase
      .from('clients')
      .select(
        `
        *,
        pic_user:users!clients_assigned_to_fkey(id, full_name, role),
        next_steps(id, title, due_date, status),
        activities(activity_date)
      `,
      )
      .order('created_at', { ascending: false });

    if (segment) query = query.eq('segment', segment);
    if (search) {
      const s = search.trim();
      query = query.or(
        `name.ilike.%${s}%,pic_name.ilike.%${s}%,address.ilike.%${s}%`,
      );
    }
    const { data, error } = await query;
    if (error) throw error;

    const today = new Date().toISOString().split('T')[0];

    const formatted = data.map((c) => {
      const openSteps = (c.next_steps || []).filter((s) => s.status === 'OPEN');
      const hasOverdue = openSteps.some((s) => s.due_date < today);
      const hasToday = openSteps.some((s) => s.due_date === today);

      const sortedAct = (c.activities || []).sort((a, b) =>
        b.activity_date.localeCompare(a.activity_date),
      );

      return {
        ...c,
        deadline_status: hasOverdue
          ? 'OVERDUE'
          : hasToday
            ? 'TODAY'
            : openSteps.length
              ? 'UPCOMING'
              : 'NONE',
        open_next_steps_count: openSteps.length,
        last_contact_date: sortedAct[0]?.activity_date || null,
      };
    });

    res.json({ data: formatted });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const createClient = async (req, res) => {
  try {
    const {
      name,
      segment,
      pic_name,
      pic_phone,
      address,
      assigned_to,
      existing_products,
    } = req.body;
    if (!name || !segment) {
      return res
        .status(400)
        .json({ error: 'Nama nasabah dan segmen wajib diisi.' });
    }

    const { data, error } = await supabase
      .from('clients')
      .insert([
        {
          name,
          segment,
          pic_name,
          pic_phone,
          address,
          assigned_to: assigned_to || req.user.id,
          existing_products: existing_products || [],
        },
      ])
      .select()
      .single();

    if (error) throw error;
    res.status(201).json({ data });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const getClientById = async (req, res) => {
  try {
    const { id } = req.params;
    const { data: client, error } = await supabase
      .from('clients')
      .select(
        `
        *,
        pic_user:users!clients_assigned_to_fkey(id, full_name, role),
        next_steps(*, user:users(id, full_name))
      `,
      )
      .eq('id', id)
      .single();

    if (error) throw error;

    const { data: activities } = await supabase
      .from('activities')
      .select('*, user:users(id, full_name), closings(*)')
      .eq('client_id', id)
      .order('activity_date', { ascending: false })
      .order('created_at', { ascending: false });

    const totalClosings = (activities || []).reduce(
      (sum, a) => sum + (a.closings?.length || 0),
      0,
    );

    res.json({
      data: {
        ...client,
        activities: activities || [],
        summary: {
          total_activities: activities?.length || 0,
          total_closings: totalClosings,
          last_contact_date: activities?.[0]?.activity_date || null,
        },
      },
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const updateClient = async (req, res) => {
  try {
    const { id } = req.params;
    const updates = { ...req.body };

    if (updates.assigned_to && req.user.role !== 'KACAB') {
      delete updates.assigned_to;
    }

    const { data, error } = await supabase
      .from('clients')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    res.json({ data });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
