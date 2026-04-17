const db = require('../config/database');

exports.getTasks = async (req, res, next) => {
  try {
    const { farmId } = req.params;
    const { status, assigned_to, priority, from_date, to_date } = req.query;

    let query = `
      SELECT t.*, u.name AS assigned_to_name, cb.name AS created_by_name,
             f.name AS field_name, c.crop_name
      FROM tasks t
      LEFT JOIN users u ON u.id = t.assigned_to
      LEFT JOIN users cb ON cb.id = t.created_by
      LEFT JOIN fields f ON f.id = t.field_id
      LEFT JOIN crops c ON c.id = t.crop_id
      WHERE t.farm_id = $1`;
    const params = [farmId];

    if (status) { params.push(status); query += ` AND t.status = $${params.length}`; }
    if (assigned_to) { params.push(assigned_to); query += ` AND t.assigned_to = $${params.length}`; }
    if (priority) { params.push(priority); query += ` AND t.priority = $${params.length}`; }
    if (from_date) { params.push(from_date); query += ` AND t.scheduled_date >= $${params.length}`; }
    if (to_date) { params.push(to_date); query += ` AND t.scheduled_date <= $${params.length}`; }

    // Workers can only see their own tasks
    if (req.user.role === 'worker') {
      params.push(req.user.id);
      query += ` AND t.assigned_to = $${params.length}`;
    }

    query += ' ORDER BY t.scheduled_date ASC, t.priority DESC';

    const result = await db.query(query, params);
    res.json(result.rows);
  } catch (err) {
    next(err);
  }
};

exports.createTask = async (req, res, next) => {
  try {
    const { farmId } = req.params;
    const { field_id, crop_id, assigned_to, title, description, task_type,
            priority, scheduled_date, estimated_hours } = req.body;

    const result = await db.query(
      `INSERT INTO tasks (farm_id, field_id, crop_id, assigned_to, created_by, title,
        description, task_type, priority, scheduled_date, estimated_hours)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING *`,
      [farmId, field_id, crop_id, assigned_to, req.user.id, title,
       description, task_type, priority || 'medium', scheduled_date, estimated_hours]
    );

    // Notify assigned worker
    if (assigned_to) {
      await db.query(
        `INSERT INTO notifications (user_id, farm_id, title, message, type, metadata)
         VALUES ($1,$2,$3,$4,'task_assigned',$5)`,
        [assigned_to, farmId, 'New Task Assigned',
         `You have been assigned: ${title}`,
         JSON.stringify({ task_id: result.rows[0].id })]
      );
    }

    res.status(201).json(result.rows[0]);
  } catch (err) {
    next(err);
  }
};

exports.updateTask = async (req, res, next) => {
  try {
    const { farmId, taskId } = req.params;
    const { title, description, task_type, priority, status,
            scheduled_date, completed_date, estimated_hours, actual_hours, assigned_to } = req.body;

    const result = await db.query(
      `UPDATE tasks SET title=$1, description=$2, task_type=$3, priority=$4,
       status=$5, scheduled_date=$6, completed_date=$7, estimated_hours=$8,
       actual_hours=$9, assigned_to=$10, updated_at=NOW()
       WHERE id=$11 AND farm_id=$12 RETURNING *`,
      [title, description, task_type, priority, status, scheduled_date,
       completed_date, estimated_hours, actual_hours, assigned_to, taskId, farmId]
    );

    if (!result.rows.length) return res.status(404).json({ error: 'Task not found' });
    res.json(result.rows[0]);
  } catch (err) {
    next(err);
  }
};

exports.deleteTask = async (req, res, next) => {
  try {
    const { farmId, taskId } = req.params;
    await db.query('DELETE FROM tasks WHERE id=$1 AND farm_id=$2', [taskId, farmId]);
    res.json({ message: 'Task deleted' });
  } catch (err) {
    next(err);
  }
};
