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

const normalizeAssigneeIds = (ids) => {
  if (!Array.isArray(ids)) return null;
  if (
    ids.some(
      (id) =>
        typeof id !== 'string' ||
        !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
          id,
        ),
    )
  ) {
    return null;
  }
  return [...new Set(ids)];
};

const validateAssigneeIds = async (ids) => {
  const { data, error } = await supabase
    .from('users')
    .select('id')
    .in('id', ids);
  if (error) throw error;
  return data.length === ids.length;
};

const withAssignedUsers = (client) => {
  const { client_assignments = [], ...clientData } = client;
  return {
    ...clientData,
    assigned_users: client_assignments
      .map((assignment) => assignment.user)
      .filter(Boolean),
  };
};

const isClientAssignedToUser = (client, userId) => {
  if (client.assigned_to === userId) return true;
  return (client.client_assignments || []).some(
    (assignment) =>
      assignment?.user?.id === userId || assignment?.user_id === userId,
  );
};

export const getClients = async (req, res) => {
  try {
    const { search, segment, picId } = req.query;
    const isPrivileged = PRIVILEGED_ROLES.includes(req.user.role);

    let query = supabase
      .from('clients')
      .select(
        `
        *,
        pic_user:users!clients_assigned_to_fkey(id, full_name, role),
        client_assignments(user:users!client_assignments_user_id_fkey(id, full_name, role)),
        next_steps(id, title, due_date, status),
        activities(activity_date)
      `,
      )
      .order('created_at', { ascending: false });

    if (segment) query = query.eq('segment', segment);
    if (search) {
      const s = search.trim().replace(/[,()]/g, ' ');
      if (s) {
        query = query.or(
          `name.ilike.%${s}%,pic_name.ilike.%${s}%,address.ilike.%${s}%`,
        );
      }
    }

    const { data, error } = await query;
    if (error) throw error;

    // Filter berdasarkan PIC Cabang (khusus privileged role bisa pilih picId mana saja)
    let filteredData = data || [];
    if (isPrivileged && picId) {
      filteredData = filteredData.filter((c) =>
        isClientAssignedToUser(c, picId),
      );
    }

    const today = getTodayWIB();

    const formatted = filteredData.map((c) => {
      const openSteps = (c.next_steps || []).filter((s) => s.status === 'OPEN');
      const hasOverdue = openSteps.some((s) => s.due_date < today);
      const hasToday = openSteps.some((s) => s.due_date === today);

      const sortedAct = (c.activities || []).sort((a, b) =>
        b.activity_date.localeCompare(a.activity_date),
      );

      return {
        ...withAssignedUsers(c),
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
      assigned_user_ids,
      existing_products,
    } = req.body;

    if (!name || !segment) {
      return res
        .status(400)
        .json({ error: 'Nama nasabah dan segmen wajib diisi.' });
    }

    const canAssignOthers = PRIVILEGED_ROLES.includes(req.user.role);
    const requestedIds = canAssignOthers
      ? normalizeAssigneeIds(
          assigned_user_ids ?? (assigned_to ? [assigned_to] : [req.user.id]),
        )
      : [req.user.id];

    if (!requestedIds) {
      return res.status(400).json({ error: 'Daftar PIC nasabah tidak valid.' });
    }

    const validAssignees =
      requestedIds.length === 0 || (await validateAssigneeIds(requestedIds));
    if (!validAssignees) {
      return res
        .status(400)
        .json({ error: 'Satu atau lebih PIC nasabah tidak ditemukan.' });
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
          assigned_to: requestedIds[0] || null,
          existing_products: existing_products || [],
        },
      ])
      .select()
      .single();

    if (error) throw error;

    const { error: assignmentError } = await supabase.rpc(
      'set_client_assignees',
      { p_client_id: data.id, p_user_ids: requestedIds },
    );
    if (assignmentError) {
      const { error: cleanupError } = await supabase
        .from('clients')
        .delete()
        .eq('id', data.id);
      if (cleanupError) {
        throw new Error(
          `${assignmentError.message}; failed to remove incomplete client: ${cleanupError.message}`,
        );
      }
      throw assignmentError;
    }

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
        client_assignments(user:users!client_assignments_user_id_fkey(id, full_name, role)),
        next_steps(*, user:users(id, full_name))
      `,
      )
      .eq('id', id)
      .single();

    if (error) throw error;
    if (!client) {
      return res.status(404).json({ error: 'Nasabah tidak ditemukan.' });
    }

    const isPrivileged = PRIVILEGED_ROLES.includes(req.user.role);
    if (!isPrivileged && !isClientAssignedToUser(client, req.user.id)) {
      return res
        .status(403)
        .json({ error: 'Anda tidak memiliki akses ke data nasabah ini.' });
    }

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
        ...withAssignedUsers(client),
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
    const isPrivileged = PRIVILEGED_ROLES.includes(req.user.role);

    const { data: existing, error: findErr } = await supabase
      .from('clients')
      .select(
        `
        id,
        assigned_to,
        client_assignments(user_id)
      `,
      )
      .eq('id', id)
      .single();

    if (findErr || !existing) {
      return res.status(404).json({ error: 'Nasabah tidak ditemukan.' });
    }

    if (!isPrivileged && !isClientAssignedToUser(existing, req.user.id)) {
      return res.status(403).json({
        error: 'Anda hanya dapat mengedit nasabah yang di-assign kepada Anda.',
      });
    }

    let nextAssigneeIds = null;
    if (
      isPrivileged &&
      (req.body.assigned_user_ids !== undefined ||
        req.body.assigned_to !== undefined)
    ) {
      nextAssigneeIds = normalizeAssigneeIds(
        req.body.assigned_user_ids ??
          (req.body.assigned_to ? [req.body.assigned_to] : []),
      );
      if (!nextAssigneeIds) {
        return res
          .status(400)
          .json({ error: 'Daftar PIC nasabah tidak valid.' });
      }
      const validAssignees =
        nextAssigneeIds.length === 0 ||
        (await validateAssigneeIds(nextAssigneeIds));
      if (!validAssignees) {
        return res
          .status(400)
          .json({ error: 'Satu atau lebih PIC nasabah tidak ditemukan.' });
      }
    }

    const allowedFields = [
      'name',
      'segment',
      'pic_name',
      'pic_phone',
      'address',
      'existing_products',
    ];
    if (isPrivileged && nextAssigneeIds) {
      allowedFields.push('assigned_to');
    }

    const updates = {};
    for (const key of allowedFields) {
      if (key === 'assigned_to') {
        updates.assigned_to = nextAssigneeIds[0] || null;
      } else if (req.body[key] !== undefined) {
        updates[key] = req.body[key];
      }
    }

    const { data, error } = await supabase
      .from('clients')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;

    if (isPrivileged && nextAssigneeIds) {
      const { error: assignmentError } = await supabase.rpc(
        'set_client_assignees',
        {
          p_client_id: id,
          p_user_ids: nextAssigneeIds,
        },
      );
      if (assignmentError) throw assignmentError;
    }

    res.json({ data });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
