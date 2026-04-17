const db = require('../config/database');

exports.getTransactions = async (req, res, next) => {
  try {
    const { farmId } = req.params;
    const { type, category, from_date, to_date } = req.query;

    let query = `
      SELECT ft.*, u.name AS created_by_name
      FROM finance_transactions ft
      LEFT JOIN users u ON u.id = ft.created_by
      WHERE ft.farm_id = $1`;
    const params = [farmId];

    if (type) { params.push(type); query += ` AND ft.transaction_type = $${params.length}`; }
    if (category) { params.push(category); query += ` AND ft.category = $${params.length}`; }
    if (from_date) { params.push(from_date); query += ` AND ft.transaction_date >= $${params.length}`; }
    if (to_date) { params.push(to_date); query += ` AND ft.transaction_date <= $${params.length}`; }

    query += ' ORDER BY ft.transaction_date DESC';

    const result = await db.query(query, params);
    res.json(result.rows);
  } catch (err) {
    next(err);
  }
};

exports.createTransaction = async (req, res, next) => {
  try {
    const { farmId } = req.params;
    const { transaction_type, category, amount, description, payment_method, transaction_date } = req.body;

    const result = await db.query(
      `INSERT INTO finance_transactions (farm_id, transaction_type, category, amount, description, payment_method, transaction_date, created_by)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
      [farmId, transaction_type, category, amount, description, payment_method, transaction_date, req.user.id]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    next(err);
  }
};

exports.updateTransaction = async (req, res, next) => {
  try {
    const { farmId, txId } = req.params;
    const { transaction_type, category, amount, description, payment_method, transaction_date } = req.body;

    const result = await db.query(
      `UPDATE finance_transactions SET transaction_type=$1, category=$2, amount=$3,
       description=$4, payment_method=$5, transaction_date=$6
       WHERE id=$7 AND farm_id=$8 RETURNING *`,
      [transaction_type, category, amount, description, payment_method, transaction_date, txId, farmId]
    );
    if (!result.rows.length) return res.status(404).json({ error: 'Transaction not found' });
    res.json(result.rows[0]);
  } catch (err) {
    next(err);
  }
};

exports.deleteTransaction = async (req, res, next) => {
  try {
    const { farmId, txId } = req.params;
    await db.query('DELETE FROM finance_transactions WHERE id=$1 AND farm_id=$2', [txId, farmId]);
    res.json({ message: 'Transaction deleted' });
  } catch (err) {
    next(err);
  }
};

exports.getFinanceSummary = async (req, res, next) => {
  try {
    const { farmId } = req.params;

    const [summary, byCategory, monthly] = await Promise.all([
      db.query(
        `SELECT
          SUM(CASE WHEN transaction_type='income' THEN amount ELSE 0 END) AS total_income,
          SUM(CASE WHEN transaction_type='expense' THEN amount ELSE 0 END) AS total_expense,
          SUM(CASE WHEN transaction_type='income' THEN amount ELSE -amount END) AS net_profit
         FROM finance_transactions WHERE farm_id=$1
         AND EXTRACT(YEAR FROM transaction_date) = EXTRACT(YEAR FROM NOW())`,
        [farmId]
      ),
      db.query(
        `SELECT category, transaction_type, SUM(amount) AS total
         FROM finance_transactions WHERE farm_id=$1
         AND transaction_date >= NOW() - INTERVAL '3 months'
         GROUP BY category, transaction_type ORDER BY total DESC`,
        [farmId]
      ),
      db.query(
        `SELECT TO_CHAR(transaction_date, 'Mon YYYY') AS month,
          DATE_TRUNC('month', transaction_date) AS month_date,
          SUM(CASE WHEN transaction_type='income' THEN amount ELSE 0 END) AS income,
          SUM(CASE WHEN transaction_type='expense' THEN amount ELSE 0 END) AS expense
         FROM finance_transactions WHERE farm_id=$1
         AND transaction_date >= NOW() - INTERVAL '12 months'
         GROUP BY month, month_date ORDER BY month_date`,
        [farmId]
      ),
    ]);

    res.json({
      summary: summary.rows[0],
      by_category: byCategory.rows,
      monthly: monthly.rows,
    });
  } catch (err) {
    next(err);
  }
};
