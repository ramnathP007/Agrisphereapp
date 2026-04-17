const db = require('../config/database');

exports.getCrops = async (req, res, next) => {
  try {
    const { farmId } = req.params;
    const { status, season } = req.query;

    let query = `
      SELECT c.*, f.name AS field_name
      FROM crops c LEFT JOIN fields f ON f.id = c.field_id
      WHERE c.farm_id = $1`;
    const params = [farmId];

    if (status) { params.push(status); query += ` AND c.status = $${params.length}`; }
    if (season) { params.push(season); query += ` AND c.season = $${params.length}`; }

    query += ' ORDER BY c.created_at DESC';

    const result = await db.query(query, params);
    res.json(result.rows);
  } catch (err) {
    next(err);
  }
};

exports.createCrop = async (req, res, next) => {
  try {
    const { farmId } = req.params;
    const { field_id, crop_name, variety, season, sowing_date, expected_harvest_date,
            area_acres, expected_yield_kg, notes } = req.body;

    const result = await db.query(
      `INSERT INTO crops (farm_id, field_id, crop_name, variety, season, sowing_date,
        expected_harvest_date, area_acres, expected_yield_kg, notes)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *`,
      [farmId, field_id, crop_name, variety, season, sowing_date,
       expected_harvest_date, area_acres, expected_yield_kg, notes]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    next(err);
  }
};

exports.updateCrop = async (req, res, next) => {
  try {
    const { farmId, cropId } = req.params;
    const { crop_name, variety, season, sowing_date, expected_harvest_date,
            actual_harvest_date, area_acres, expected_yield_kg, actual_yield_kg,
            status, notes } = req.body;

    const result = await db.query(
      `UPDATE crops SET crop_name=$1, variety=$2, season=$3, sowing_date=$4,
       expected_harvest_date=$5, actual_harvest_date=$6, area_acres=$7,
       expected_yield_kg=$8, actual_yield_kg=$9, status=$10, notes=$11, updated_at=NOW()
       WHERE id=$12 AND farm_id=$13 RETURNING *`,
      [crop_name, variety, season, sowing_date, expected_harvest_date, actual_harvest_date,
       area_acres, expected_yield_kg, actual_yield_kg, status, notes, cropId, farmId]
    );
    if (!result.rows.length) return res.status(404).json({ error: 'Crop not found' });
    res.json(result.rows[0]);
  } catch (err) {
    next(err);
  }
};

exports.deleteCrop = async (req, res, next) => {
  try {
    const { farmId, cropId } = req.params;
    await db.query('DELETE FROM crops WHERE id=$1 AND farm_id=$2', [cropId, farmId]);
    res.json({ message: 'Crop deleted' });
  } catch (err) {
    next(err);
  }
};

exports.getCropStats = async (req, res, next) => {
  try {
    const { farmId } = req.params;
    const result = await db.query(
      `SELECT crop_name,
        COUNT(*) AS total_cycles,
        SUM(actual_yield_kg) AS total_yield_kg,
        AVG(actual_yield_kg / NULLIF(area_acres,0)) AS avg_yield_per_acre,
        SUM(area_acres) AS total_area
       FROM crops WHERE farm_id=$1 AND status='harvested'
       GROUP BY crop_name ORDER BY total_yield_kg DESC`,
      [farmId]
    );
    res.json(result.rows);
  } catch (err) {
    next(err);
  }
};
