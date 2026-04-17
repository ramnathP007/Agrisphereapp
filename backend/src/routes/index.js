const express = require('express');
const router = express.Router();
const { authenticate, authorize, farmAccess } = require('../middleware/auth');

const authCtrl = require('../controllers/authController');
const farmCtrl = require('../controllers/farmController');
const cropCtrl = require('../controllers/cropController');
const taskCtrl = require('../controllers/taskController');
const labourCtrl = require('../controllers/labourController');
const financeCtrl = require('../controllers/financeController');
const livestockCtrl = require('../controllers/livestockController');
const marketCtrl = require('../controllers/marketplaceController');
const advisoryCtrl = require('../controllers/advisoryController');
const inventoryCtrl = require('../controllers/inventoryController');
const db = require('../config/database');

// ─── AUTH ────────────────────────────────────────
router.post('/auth/register', authCtrl.register);
router.post('/auth/login', authCtrl.login);
router.get('/auth/me', authenticate, authCtrl.getMe);
router.put('/auth/profile', authenticate, authCtrl.updateProfile);
router.put('/auth/password', authenticate, authCtrl.changePassword);

// ─── FARMS ───────────────────────────────────────
router.get('/farms', authenticate, farmCtrl.getMyFarms);
router.post('/farms', authenticate, authorize('owner'), farmCtrl.createFarm);
router.get('/farms/:farmId', authenticate, farmAccess, farmCtrl.getFarm);
router.put('/farms/:farmId', authenticate, authorize('owner'), farmAccess, farmCtrl.updateFarm);
router.post('/farms/:farmId/members', authenticate, authorize('owner'), farmAccess, farmCtrl.addMember);
router.get('/farms/:farmId/dashboard', authenticate, farmAccess, farmCtrl.getDashboard);

// ─── FIELDS ──────────────────────────────────────
router.get('/farms/:farmId/fields', authenticate, farmAccess, async (req, res, next) => {
  try {
    const result = await db.query('SELECT * FROM fields WHERE farm_id=$1 ORDER BY name', [req.params.farmId]);
    res.json(result.rows);
  } catch (err) { next(err); }
});
router.post('/farms/:farmId/fields', authenticate, farmAccess, async (req, res, next) => {
  try {
    const { name, area_acres, soil_type, irrigation_type, notes } = req.body;
    const result = await db.query(
      `INSERT INTO fields (farm_id, name, area_acres, soil_type, irrigation_type, notes)
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
      [req.params.farmId, name, area_acres, soil_type, irrigation_type, notes]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) { next(err); }
});
router.put('/farms/:farmId/fields/:fieldId', authenticate, farmAccess, async (req, res, next) => {
  try {
    const { name, area_acres, soil_type, irrigation_type, notes } = req.body;
    const result = await db.query(
      `UPDATE fields SET name=$1, area_acres=$2, soil_type=$3, irrigation_type=$4, notes=$5
       WHERE id=$6 AND farm_id=$7 RETURNING *`,
      [name, area_acres, soil_type, irrigation_type, notes, req.params.fieldId, req.params.farmId]
    );
    res.json(result.rows[0]);
  } catch (err) { next(err); }
});
router.delete('/farms/:farmId/fields/:fieldId', authenticate, authorize('owner'), farmAccess, async (req, res, next) => {
  try {
    await db.query('DELETE FROM fields WHERE id=$1 AND farm_id=$2', [req.params.fieldId, req.params.farmId]);
    res.json({ message: 'Field deleted' });
  } catch (err) { next(err); }
});

// ─── CROPS ───────────────────────────────────────
router.get('/farms/:farmId/crops', authenticate, farmAccess, cropCtrl.getCrops);
router.post('/farms/:farmId/crops', authenticate, farmAccess, cropCtrl.createCrop);
router.put('/farms/:farmId/crops/:cropId', authenticate, farmAccess, cropCtrl.updateCrop);
router.delete('/farms/:farmId/crops/:cropId', authenticate, authorize('owner'), farmAccess, cropCtrl.deleteCrop);
router.get('/farms/:farmId/crops/stats', authenticate, farmAccess, cropCtrl.getCropStats);

// ─── TASKS ───────────────────────────────────────
router.get('/farms/:farmId/tasks', authenticate, farmAccess, taskCtrl.getTasks);
router.post('/farms/:farmId/tasks', authenticate, farmAccess, taskCtrl.createTask);
router.put('/farms/:farmId/tasks/:taskId', authenticate, farmAccess, taskCtrl.updateTask);
router.delete('/farms/:farmId/tasks/:taskId', authenticate, authorize('owner'), farmAccess, taskCtrl.deleteTask);

// ─── LABOUR ──────────────────────────────────────
router.get('/farms/:farmId/attendance', authenticate, farmAccess, labourCtrl.getAttendance);
router.post('/farms/:farmId/attendance', authenticate, farmAccess, labourCtrl.markAttendance);
router.post('/farms/:farmId/attendance/bulk', authenticate, farmAccess, labourCtrl.bulkMarkAttendance);
router.get('/farms/:farmId/wages', authenticate, farmAccess, labourCtrl.getWageSummary);

// ─── FINANCE ─────────────────────────────────────
router.get('/farms/:farmId/finance', authenticate, farmAccess, financeCtrl.getTransactions);
router.post('/farms/:farmId/finance', authenticate, farmAccess, financeCtrl.createTransaction);
router.put('/farms/:farmId/finance/:txId', authenticate, farmAccess, financeCtrl.updateTransaction);
router.delete('/farms/:farmId/finance/:txId', authenticate, authorize('owner'), farmAccess, financeCtrl.deleteTransaction);
router.get('/farms/:farmId/finance/summary', authenticate, farmAccess, financeCtrl.getFinanceSummary);

// ─── LIVESTOCK ───────────────────────────────────
router.get('/farms/:farmId/livestock', authenticate, farmAccess, livestockCtrl.getLivestock);
router.post('/farms/:farmId/livestock', authenticate, farmAccess, livestockCtrl.createLivestock);
router.put('/farms/:farmId/livestock/:animalId', authenticate, farmAccess, livestockCtrl.updateLivestock);
router.delete('/farms/:farmId/livestock/:animalId', authenticate, authorize('owner'), farmAccess, livestockCtrl.deleteLivestock);
router.get('/farms/:farmId/livestock/summary', authenticate, farmAccess, livestockCtrl.getLivestockSummary);
router.get('/farms/:farmId/livestock/:animalId/health', authenticate, farmAccess, livestockCtrl.getHealthRecords);
router.post('/farms/:farmId/livestock/:animalId/health', authenticate, farmAccess, livestockCtrl.addHealthRecord);
router.post('/farms/:farmId/livestock/production', authenticate, farmAccess, livestockCtrl.addProduction);
router.get('/farms/:farmId/livestock/production/stats', authenticate, farmAccess, livestockCtrl.getProductionStats);

// ─── INVENTORY ───────────────────────────────────
router.get('/farms/:farmId/inventory', authenticate, farmAccess, inventoryCtrl.getInventory);
router.post('/farms/:farmId/inventory', authenticate, farmAccess, inventoryCtrl.createItem);
router.put('/farms/:farmId/inventory/:itemId/stock', authenticate, farmAccess, inventoryCtrl.updateStock);
router.get('/farms/:farmId/inventory/alerts', authenticate, farmAccess, inventoryCtrl.getLowStockAlerts);
router.get('/farms/:farmId/inventory/:itemId/transactions', authenticate, farmAccess, inventoryCtrl.getInventoryTransactions);

// ─── MARKETPLACE ─────────────────────────────────
router.get('/marketplace', authenticate, marketCtrl.getListings);
router.post('/marketplace', authenticate, authorize('owner'), marketCtrl.createListing);
router.put('/marketplace/:listingId', authenticate, marketCtrl.updateListing);
router.delete('/marketplace/:listingId', authenticate, marketCtrl.deleteListing);
router.post('/marketplace/:listingId/order', authenticate, marketCtrl.placeOrder);
router.get('/marketplace/orders', authenticate, marketCtrl.getMyOrders);
router.put('/marketplace/orders/:orderId', authenticate, marketCtrl.updateOrderStatus);

// ─── WEATHER & AI ────────────────────────────────
router.get('/farms/:farmId/weather', authenticate, farmAccess, advisoryCtrl.getWeatherForecast);
router.get('/farms/:farmId/weather/alerts', authenticate, farmAccess, advisoryCtrl.getWeatherAlerts);
router.post('/farms/:farmId/advisory', authenticate, farmAccess, advisoryCtrl.getAIAdvice);
router.get('/farms/:farmId/advisory/history', authenticate, farmAccess, advisoryCtrl.getAdvisoryHistory);

// ─── NOTIFICATIONS ───────────────────────────────
router.get('/notifications', authenticate, async (req, res, next) => {
  try {
    const result = await db.query(
      'SELECT * FROM notifications WHERE user_id=$1 ORDER BY created_at DESC LIMIT 50',
      [req.user.id]
    );
    res.json(result.rows);
  } catch (err) { next(err); }
});
router.put('/notifications/:id/read', authenticate, async (req, res, next) => {
  try {
    await db.query('UPDATE notifications SET is_read=true WHERE id=$1 AND user_id=$2', [req.params.id, req.user.id]);
    res.json({ message: 'Marked as read' });
  } catch (err) { next(err); }
});
router.put('/notifications/read-all', authenticate, async (req, res, next) => {
  try {
    await db.query('UPDATE notifications SET is_read=true WHERE user_id=$1', [req.user.id]);
    res.json({ message: 'All marked as read' });
  } catch (err) { next(err); }
});

module.exports = router;
