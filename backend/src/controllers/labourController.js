const db = require('../config/database');

exports.markAttendance = async (req, res, next) => {
  try {
    const { farmId } = req.params;
    const { worker_id, attendance_date, status, check_in, check_out, hours_worked, wage_for_day, notes } = req.body;

    const result = await db.query(
      `INSERT INTO attendance (farm_id, worker_id, attendance_date, status, check_in, check_out, hours_worked, wage_for_day, notes)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
       ON CONFLICT (farm_id, worker_id, attendance_date)
       DO UPDATE SET status=$4, check_in=$5, check_out=$6, hours_worked=$7, wage_for_day=$8, notes=$9
       RETURNING *`,
      [farmId, worker_id, attendance_date, status, check_in, check_out, hours_worked, wage_for_day, notes]
    );
    res.json(result.rows[0]);
  } catch (err) {
    next(err);
  }
};

exports.bulkMarkAttendance = async (req, res, next) => {
  try {
    const { farmId } = req.params;
    const { records } = req.body; // Array of attendance records

    const client = await db.getClient();
    try {
      await client.query('BEGIN');
      const results = [];

      for (const rec of records) {
        const r = await client.query(
          `INSERT INTO attendance (farm_id, worker_id, attendance_date, status, wage_for_day)
           VALUES ($1,$2,$3,$4,$5)
           ON CONFLICT (farm_id, worker_id, attendance_date)
           DO UPDATE SET status=$4, wage_for_day=$5
           RETURNING *`,
          [farmId, rec.worker_id, rec.attendance_date, rec.status, rec.wage_for_day]
        );
        results.push(r.rows[0]);
      }

      await client.query('COMMIT');
      res.json(results);
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  } catch (err) {
    next(err);
  }
};

exports.getAttendance = async (req, res, next) => {
  try {
    const { farmId } = req.params;
    const { from_date, to_date, worker_id } = req.query;

    let query = `
      SELECT a.*, u.name AS worker_name, u.phone AS worker_phone
      FROM attendance a JOIN users u ON u.id = a.worker_id
      WHERE a.farm_id = $1`;
    const params = [farmId];

    if (from_date) { params.push(from_date); query += ` AND a.attendance_date >= $${params.length}`; }
    if (to_date) { params.push(to_date); query += ` AND a.attendance_date <= $${params.length}`; }
    if (worker_id) { params.push(worker_id); query += ` AND a.worker_id = $${params.length}`; }

    query += ' ORDER BY a.attendance_date DESC, u.name ASC';

    const result = await db.query(query, params);
    res.json(result.rows);
  } catch (err) {
    next(err);
  }
};

exports.getWageSummary = async (req, res, next) => {
  try {
    const { farmId } = req.params;
    const { month, year } = req.query;

    const currentDate = new Date();
    const m = month || (currentDate.getMonth() + 1);
    const y = year || currentDate.getFullYear();

    const result = await db.query(
      `SELECT u.id, u.name, u.phone,
        COUNT(CASE WHEN a.status='present' THEN 1 END) AS days_present,
        COUNT(CASE WHEN a.status='absent' THEN 1 END) AS days_absent,
        COUNT(CASE WHEN a.status='half_day' THEN 1 END) AS half_days,
        SUM(a.wage_for_day) AS total_wages,
        fm.daily_wage AS daily_rate
       FROM farm_members fm
       JOIN users u ON u.id = fm.user_id
       LEFT JOIN attendance a ON a.worker_id = fm.user_id AND a.farm_id = fm.farm_id
         AND EXTRACT(MONTH FROM a.attendance_date) = $2
         AND EXTRACT(YEAR FROM a.attendance_date) = $3
       WHERE fm.farm_id = $1 AND fm.is_active = true AND fm.role = 'worker'
       GROUP BY u.id, u.name, u.phone, fm.daily_wage
       ORDER BY u.name`,
      [farmId, m, y]
    );
    res.json(result.rows);
  } catch (err) {
    next(err);
  }
};
