const db = require('../config/database');

exports.getListings = async (req, res, next) => {
  try {
    const { product_type, location, min_price, max_price, farm_id } = req.query;

    let query = `
      SELECT ml.*, u.name AS seller_name, u.phone AS seller_phone, f.name AS farm_name, f.location AS farm_location
      FROM marketplace_listings ml
      JOIN users u ON u.id = ml.seller_id
      JOIN farms f ON f.id = ml.farm_id
      WHERE ml.status = 'active' AND (ml.available_until IS NULL OR ml.available_until >= CURRENT_DATE)`;
    const params = [];

    if (product_type) { params.push(`%${product_type}%`); query += ` AND ml.product_name ILIKE $${params.length}`; }
    if (location) { params.push(`%${location}%`); query += ` AND f.location ILIKE $${params.length}`; }
    if (min_price) { params.push(min_price); query += ` AND ml.price_per_unit >= $${params.length}`; }
    if (max_price) { params.push(max_price); query += ` AND ml.price_per_unit <= $${params.length}`; }
    if (farm_id) { params.push(farm_id); query += ` AND ml.farm_id = $${params.length}`; }

    query += ' ORDER BY ml.created_at DESC';

    const result = await db.query(query, params);
    res.json(result.rows);
  } catch (err) { next(err); }
};

exports.createListing = async (req, res, next) => {
  try {
    const { farm_id, crop_id, product_name, product_type, quantity_available, unit,
            price_per_unit, location, quality_grade, available_from, available_until, description } = req.body;

    const result = await db.query(
      `INSERT INTO marketplace_listings (farm_id, seller_id, crop_id, product_name, product_type,
        quantity_available, unit, price_per_unit, location, quality_grade, available_from, available_until, description)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) RETURNING *`,
      [farm_id, req.user.id, crop_id, product_name, product_type, quantity_available, unit,
       price_per_unit, location, quality_grade, available_from, available_until, description]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) { next(err); }
};

exports.updateListing = async (req, res, next) => {
  try {
    const { listingId } = req.params;
    const { product_name, quantity_available, price_per_unit, quality_grade,
            available_until, description, status } = req.body;

    const result = await db.query(
      `UPDATE marketplace_listings SET product_name=$1, quantity_available=$2, price_per_unit=$3,
       quality_grade=$4, available_until=$5, description=$6, status=$7, updated_at=NOW()
       WHERE id=$8 AND seller_id=$9 RETURNING *`,
      [product_name, quantity_available, price_per_unit, quality_grade,
       available_until, description, status, listingId, req.user.id]
    );
    if (!result.rows.length) return res.status(404).json({ error: 'Listing not found' });
    res.json(result.rows[0]);
  } catch (err) { next(err); }
};

exports.deleteListing = async (req, res, next) => {
  try {
    const { listingId } = req.params;
    await db.query('DELETE FROM marketplace_listings WHERE id=$1 AND seller_id=$2', [listingId, req.user.id]);
    res.json({ message: 'Listing removed' });
  } catch (err) { next(err); }
};

exports.placeOrder = async (req, res, next) => {
  try {
    const { listingId } = req.params;
    const { quantity, delivery_address, notes } = req.body;

    const listing = await db.query(
      'SELECT * FROM marketplace_listings WHERE id=$1 AND status=$2',
      [listingId, 'active']
    );

    if (!listing.rows.length) return res.status(404).json({ error: 'Listing not available' });

    const l = listing.rows[0];
    if (quantity > l.quantity_available) {
      return res.status(400).json({ error: 'Requested quantity exceeds available stock' });
    }

    const total_amount = quantity * l.price_per_unit;

    const result = await db.query(
      `INSERT INTO marketplace_orders (listing_id, buyer_id, seller_id, quantity, price_per_unit, total_amount, delivery_address, notes)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
      [listingId, req.user.id, l.seller_id, quantity, l.price_per_unit, total_amount, delivery_address, notes]
    );

    // Update available quantity
    await db.query(
      `UPDATE marketplace_listings SET quantity_available = quantity_available - $1,
       status = CASE WHEN quantity_available - $1 <= 0 THEN 'sold' ELSE status END
       WHERE id=$2`,
      [quantity, listingId]
    );

    // Notify seller
    await db.query(
      `INSERT INTO notifications (user_id, farm_id, title, message, type, metadata)
       VALUES ($1,$2,$3,$4,'new_order',$5)`,
      [l.seller_id, l.farm_id, 'New Order Received',
       `Order for ${quantity} ${l.unit} of ${l.product_name}`,
       JSON.stringify({ order_id: result.rows[0].id })]
    );

    res.status(201).json(result.rows[0]);
  } catch (err) { next(err); }
};

exports.getMyOrders = async (req, res, next) => {
  try {
    const { type } = req.query; // 'buying' or 'selling'

    let query = `
      SELECT mo.*, ml.product_name, ml.unit, f.name AS farm_name,
             buyer.name AS buyer_name, buyer.phone AS buyer_phone,
             seller.name AS seller_name, seller.phone AS seller_phone
      FROM marketplace_orders mo
      JOIN marketplace_listings ml ON ml.id = mo.listing_id
      JOIN farms f ON f.id = ml.farm_id
      JOIN users buyer ON buyer.id = mo.buyer_id
      JOIN users seller ON seller.id = mo.seller_id
      WHERE`;

    if (type === 'selling') {
      query += ' mo.seller_id = $1';
    } else {
      query += ' mo.buyer_id = $1';
    }

    query += ' ORDER BY mo.created_at DESC';

    const result = await db.query(query, [req.user.id]);
    res.json(result.rows);
  } catch (err) { next(err); }
};

exports.updateOrderStatus = async (req, res, next) => {
  try {
    const { orderId } = req.params;
    const { status } = req.body;

    const result = await db.query(
      `UPDATE marketplace_orders SET status=$1, updated_at=NOW()
       WHERE id=$2 AND seller_id=$3 RETURNING *`,
      [status, orderId, req.user.id]
    );
    if (!result.rows.length) return res.status(404).json({ error: 'Order not found' });
    res.json(result.rows[0]);
  } catch (err) { next(err); }
};
