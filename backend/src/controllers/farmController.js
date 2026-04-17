const db = require('../config/database');

exports.createFarm = async (req, res, next) => {
  try {
    const { name, location, latitude, longitude, total_area_acres, farm_type, description } = req.body;

    const result = await db.query(
      `INSERT INTO farms (owner_id, name, location, latitude, longitude, total_area_acres, farm_type, description)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
      [req.user.id, name, location, latitude, longitude, total_area_acres, farm_type || 'mixed', description]
    );

    // Auto-add owner as farm member
    await db.query(
      `INSERT INTO farm_members (farm_id, user_id, role) VALUES ($1, $2, 'owner')`,
      [result.rows[0].id, req.user.id]
    );

    res.status(201).json(result.rows[0]);
  } catch (err) {
    next(err);
  }
};

exports.getMyFarms = async (req, res, next) => {
  try {
    const result = await db.query(
      `SELECT f.*,
        (SELECT COUNT(*) FROM farm_members fm WHERE fm.farm_id = f.id AND fm.is_active = true) AS member_count,
        (SELECT COUNT(*) FROM crops c WHERE c.farm_id = f.id AND c.status = 'active') AS active_crops,
        (SELECT COUNT(*) FROM livestock l WHERE l.farm_id = f.id) AS livestock_count
       FROM farms f WHERE f.owner_id = $1 ORDER BY f.created_at DESC`,
      [req.user.id]
    );
    res.json(result.rows);
  } catch (err) {
    next(err);
  }
};

exports.getFarm = async (req, res, next) => {
  try {
    const { farmId } = req.params;
    const result = await db.query(
      `SELECT f.*,
        u.name AS owner_name,
        (SELECT COUNT(*) FROM farm_members fm WHERE fm.farm_id = f.id AND fm.is_active = true) AS member_count
       FROM farms f JOIN users u ON u.id = f.owner_id
       WHERE f.id = $1`,
      [farmId]
    );

    if (!result.rows.length) return res.status(404).json({ error: 'Farm not found' });

    const members = await db.query(
      `SELECT u.id, u.name, u.email, u.phone, u.role AS user_role, fm.role AS farm_role, fm.daily_wage, fm.joined_at
       FROM farm_members fm JOIN users u ON u.id = fm.user_id
       WHERE fm.farm_id = $1 AND fm.is_active = true`,
      [farmId]
    );

    const fields = await db.query('SELECT * FROM fields WHERE farm_id = $1', [farmId]);

    res.json({ ...result.rows[0], members: members.rows, fields: fields.rows });
  } catch (err) {
    next(err);
  }
};

exports.updateFarm = async (req, res, next) => {
  try {
    const { farmId } = req.params;
    const { name, location, latitude, longitude, total_area_acres, farm_type, description } = req.body;

    const result = await db.query(
      `UPDATE farms SET name=$1, location=$2, latitude=$3, longitude=$4,
       total_area_acres=$5, farm_type=$6, description=$7, updated_at=NOW()
       WHERE id=$8 AND owner_id=$9 RETURNING *`,
      [name, location, latitude, longitude, total_area_acres, farm_type, description, farmId, req.user.id]
    );

    if (!result.rows.length) return res.status(404).json({ error: 'Farm not found' });
    res.json(result.rows[0]);
  } catch (err) {
    next(err);
  }
};

exports.addMember = async (req, res, next) => {
  try {
    const { farmId } = req.params;
    const { email, role, daily_wage } = req.body;

    const userResult = await db.query('SELECT id, name FROM users WHERE email = $1', [email]);
    if (!userResult.rows.length) {
      return res.status(404).json({ error: 'User not found. They must register first.' });
    }

    const user = userResult.rows[0];
    await db.query(
      `INSERT INTO farm_members (farm_id, user_id, role, daily_wage)
       VALUES ($1,$2,$3,$4)
       ON CONFLICT (farm_id, user_id) DO UPDATE SET role=$3, daily_wage=$4, is_active=true`,
      [farmId, user.id, role || 'worker', daily_wage]
    );

    res.json({ message: `${user.name} added to farm`, user });
  } catch (err) {
    next(err);
  }
};

exports.getDashboard = async (req, res, next) => {
  try {
    const { farmId } = req.params;

    const [crops, tasks, finance, livestock, attendance] = await Promise.all([
      db.query(`SELECT status, COUNT(*) AS count FROM crops WHERE farm_id=$1 GROUP BY status`, [farmId]),
      db.query(`SELECT status, COUNT(*) AS count FROM tasks WHERE farm_id=$1 GROUP BY status`, [farmId]),
      db.query(`
        SELECT
          SUM(CASE WHEN transaction_type='income' THEN amount ELSE 0 END) AS total_income,
          SUM(CASE WHEN transaction_type='expense' THEN amount ELSE 0 END) AS total_expense
        FROM finance_transactions WHERE farm_id=$1 AND EXTRACT(MONTH FROM transaction_date) = EXTRACT(MONTH FROM NOW())
      `, [farmId]),
      db.query(`SELECT health_status, COUNT(*) AS count FROM livestock WHERE farm_id=$1 GROUP BY health_status`, [farmId]),
      db.query(`
        SELECT COUNT(*) FILTER (WHERE status='present') AS present,
               COUNT(*) FILTER (WHERE status='absent') AS absent
        FROM attendance WHERE farm_id=$1 AND attendance_date = CURRENT_DATE
      `, [farmId]),
    ]);

    const recentTasks = await db.query(
      `SELECT t.*, u.name AS assigned_to_name FROM tasks t
       LEFT JOIN users u ON u.id = t.assigned_to
       WHERE t.farm_id=$1 ORDER BY t.created_at DESC LIMIT 5`,
      [farmId]
    );

    const monthlyFinance = await db.query(
      `SELECT DATE_TRUNC('month', transaction_date) AS month,
        SUM(CASE WHEN transaction_type='income' THEN amount ELSE 0 END) AS income,
        SUM(CASE WHEN transaction_type='expense' THEN amount ELSE 0 END) AS expense
       FROM finance_transactions WHERE farm_id=$1
       AND transaction_date >= NOW() - INTERVAL '6 months'
       GROUP BY month ORDER BY month`,
      [farmId]
    );

    res.json({
      crops: crops.rows,
      tasks: tasks.rows,
      finance: finance.rows[0],
      livestock: livestock.rows,
      attendance: attendance.rows[0],
      recent_tasks: recentTasks.rows,
      monthly_finance: monthlyFinance.rows,
    });
  } catch (err) {
    next(err);
  }
};
