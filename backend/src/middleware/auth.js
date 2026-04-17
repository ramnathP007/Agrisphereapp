const jwt = require('jsonwebtoken');
const db = require('../config/database');

const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'No token provided' });
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const result = await db.query(
      'SELECT id, name, email, role, is_active FROM users WHERE id = $1',
      [decoded.userId]
    );

    if (!result.rows.length || !result.rows[0].is_active) {
      return res.status(401).json({ error: 'User not found or inactive' });
    }

    req.user = result.rows[0];
    next();
  } catch (err) {
    if (err.name === 'JsonWebTokenError') {
      return res.status(401).json({ error: 'Invalid token' });
    }
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Token expired' });
    }
    next(err);
  }
};

const authorize = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }
    next();
  };
};

const farmAccess = async (req, res, next) => {
  try {
    const farmId = req.params.farmId || req.body.farm_id;
    if (!farmId) return next();

    const { role, id: userId } = req.user;

    if (role === 'owner') {
      const result = await db.query(
        'SELECT id FROM farms WHERE id = $1 AND owner_id = $2',
        [farmId, userId]
      );
      if (!result.rows.length) {
        return res.status(403).json({ error: 'Not your farm' });
      }
    } else if (role === 'worker' || role === 'advisor') {
      const result = await db.query(
        'SELECT id FROM farm_members WHERE farm_id = $1 AND user_id = $2 AND is_active = true',
        [farmId, userId]
      );
      if (!result.rows.length) {
        return res.status(403).json({ error: 'No access to this farm' });
      }
    }

    req.farmId = farmId;
    next();
  } catch (err) {
    next(err);
  }
};

module.exports = { authenticate, authorize, farmAccess };
