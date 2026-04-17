const db = require('../config/database');

exports.getLivestock = async (req, res, next) => {
  try {
    const { farmId } = req.params;
    const { animal_type, health_status } = req.query;

    let query = `SELECT * FROM livestock WHERE farm_id = $1`;
    const params = [farmId];

    if (animal_type) { params.push(animal_type); query += ` AND animal_type = $${params.length}`; }
    if (health_status) { params.push(health_status); query += ` AND health_status = $${params.length}`; }

    query += ' ORDER BY animal_type, tag_number';
    const result = await db.query(query, params);
    res.json(result.rows);
  } catch (err) { next(err); }
};

exports.createLivestock = async (req, res, next) => {
  try {
    const { farmId } = req.params;
    const { animal_type, breed, tag_number, gender, date_of_birth, purchase_date,
            purchase_price, current_weight_kg, notes } = req.body;

    const result = await db.query(
      `INSERT INTO livestock (farm_id, animal_type, breed, tag_number, gender, date_of_birth,
        purchase_date, purchase_price, current_weight_kg, notes)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *`,
      [farmId, animal_type, breed, tag_number, gender, date_of_birth,
       purchase_date, purchase_price, current_weight_kg, notes]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) { next(err); }
};

exports.updateLivestock = async (req, res, next) => {
  try {
    const { farmId, animalId } = req.params;
    const { animal_type, breed, tag_number, gender, current_weight_kg, health_status, notes } = req.body;

    const result = await db.query(
      `UPDATE livestock SET animal_type=$1, breed=$2, tag_number=$3, gender=$4,
       current_weight_kg=$5, health_status=$6, notes=$7, updated_at=NOW()
       WHERE id=$8 AND farm_id=$9 RETURNING *`,
      [animal_type, breed, tag_number, gender, current_weight_kg, health_status, notes, animalId, farmId]
    );
    if (!result.rows.length) return res.status(404).json({ error: 'Animal not found' });
    res.json(result.rows[0]);
  } catch (err) { next(err); }
};

exports.deleteLivestock = async (req, res, next) => {
  try {
    const { farmId, animalId } = req.params;
    await db.query('DELETE FROM livestock WHERE id=$1 AND farm_id=$2', [animalId, farmId]);
    res.json({ message: 'Animal removed' });
  } catch (err) { next(err); }
};

exports.addHealthRecord = async (req, res, next) => {
  try {
    const { animalId } = req.params;
    const { record_type, description, medication, dosage, vet_name, cost, record_date, next_due_date } = req.body;

    const result = await db.query(
      `INSERT INTO livestock_health (livestock_id, record_type, description, medication, dosage, vet_name, cost, record_date, next_due_date)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
      [animalId, record_type, description, medication, dosage, vet_name, cost, record_date, next_due_date]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) { next(err); }
};

exports.getHealthRecords = async (req, res, next) => {
  try {
    const { animalId } = req.params;
    const result = await db.query(
      'SELECT * FROM livestock_health WHERE livestock_id=$1 ORDER BY record_date DESC',
      [animalId]
    );
    res.json(result.rows);
  } catch (err) { next(err); }
};

exports.addProduction = async (req, res, next) => {
  try {
    const { farmId } = req.params;
    const { livestock_id, product_type, quantity, unit, recorded_date, notes } = req.body;

    const result = await db.query(
      `INSERT INTO livestock_production (livestock_id, farm_id, product_type, quantity, unit, recorded_date, notes)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
      [livestock_id, farmId, product_type, quantity, unit, recorded_date, notes]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) { next(err); }
};

exports.getProductionStats = async (req, res, next) => {
  try {
    const { farmId } = req.params;
    const result = await db.query(
      `SELECT product_type, unit,
        SUM(quantity) AS total,
        AVG(quantity) AS daily_avg,
        DATE_TRUNC('week', recorded_date) AS week
       FROM livestock_production WHERE farm_id=$1
       AND recorded_date >= NOW() - INTERVAL '4 weeks'
       GROUP BY product_type, unit, week ORDER BY week DESC`,
      [farmId]
    );
    res.json(result.rows);
  } catch (err) { next(err); }
};

exports.getLivestockSummary = async (req, res, next) => {
  try {
    const { farmId } = req.params;
    const result = await db.query(
      `SELECT animal_type,
        COUNT(*) AS count,
        COUNT(CASE WHEN health_status='healthy' THEN 1 END) AS healthy,
        COUNT(CASE WHEN health_status='sick' THEN 1 END) AS sick,
        COUNT(CASE WHEN health_status='under_treatment' THEN 1 END) AS under_treatment
       FROM livestock WHERE farm_id=$1 GROUP BY animal_type`,
      [farmId]
    );
    res.json(result.rows);
  } catch (err) { next(err); }
};
