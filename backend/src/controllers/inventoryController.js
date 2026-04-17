const db = require('../config/database');

exports.getInventory = async (req, res, next) => {
  try {
    const { farmId } = req.params;
    const { category, low_stock } = req.query;

    let query = `SELECT * FROM inventory WHERE farm_id = $1`;
    const params = [farmId];

    if (category) { params.push(category); query += ` AND category = $${params.length}`; }
    if (low_stock === 'true') query += ` AND quantity <= reorder_level`;

    query += ' ORDER BY category, item_name';
    const result = await db.query(query, params);
    res.json(result.rows);
  } catch (err) { next(err); }
};

exports.createItem = async (req, res, next) => {
  try {
    const { farmId } = req.params;
    const { item_name, category, quantity, unit, unit_cost, reorder_level, supplier, expiry_date } = req.body;

    const result = await db.query(
      `INSERT INTO inventory (farm_id, item_name, category, quantity, unit, unit_cost, reorder_level, supplier, expiry_date)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
      [farmId, item_name, category, quantity, unit, unit_cost, reorder_level, supplier, expiry_date]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) { next(err); }
};

exports.updateStock = async (req, res, next) => {
  try {
    const { farmId, itemId } = req.params;
    const { transaction_type, quantity, unit_cost, reason } = req.body;

    const client = await db.getClient();
    try {
      await client.query('BEGIN');

      const current = await client.query('SELECT quantity FROM inventory WHERE id=$1 AND farm_id=$2', [itemId, farmId]);
      if (!current.rows.length) throw new Error('Item not found');

      const newQty = transaction_type === 'in'
        ? current.rows[0].quantity + quantity
        : current.rows[0].quantity - quantity;

      if (newQty < 0) throw new Error('Insufficient stock');

      await client.query('UPDATE inventory SET quantity=$1, updated_at=NOW() WHERE id=$2', [newQty, itemId]);

      await client.query(
        `INSERT INTO inventory_transactions (inventory_id, farm_id, transaction_type, quantity, unit_cost, reason, created_by)
         VALUES ($1,$2,$3,$4,$5,$6,$7)`,
        [itemId, farmId, transaction_type, quantity, unit_cost, reason, req.user.id]
      );

      await client.query('COMMIT');
      res.json({ message: 'Stock updated', new_quantity: newQty });
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  } catch (err) { next(err); }
};

exports.getLowStockAlerts = async (req, res, next) => {
  try {
    const { farmId } = req.params;
    const result = await db.query(
      `SELECT * FROM inventory WHERE farm_id=$1 AND quantity <= reorder_level ORDER BY quantity ASC`,
      [farmId]
    );
    res.json(result.rows);
  } catch (err) { next(err); }
};

exports.getInventoryTransactions = async (req, res, next) => {
  try {
    const { farmId, itemId } = req.params;
    const result = await db.query(
      `SELECT it.*, u.name AS created_by_name
       FROM inventory_transactions it LEFT JOIN users u ON u.id = it.created_by
       WHERE it.inventory_id=$1 AND it.farm_id=$2 ORDER BY it.created_at DESC`,
      [itemId, farmId]
    );
    res.json(result.rows);
  } catch (err) { next(err); }
};
