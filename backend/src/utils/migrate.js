const db = require('../config/database');

const createTables = async () => {
  const client = await db.getClient();
  try {
    await client.query('BEGIN');

    // Users & Roles
    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        name VARCHAR(100) NOT NULL,
        email VARCHAR(150) UNIQUE NOT NULL,
        phone VARCHAR(20),
        password_hash VARCHAR(255) NOT NULL,
        role VARCHAR(20) NOT NULL CHECK (role IN ('owner','worker','buyer','advisor')),
        avatar_url VARCHAR(500),
        is_active BOOLEAN DEFAULT true,
        last_login TIMESTAMPTZ,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );
    `);

    // Farms
    await client.query(`
      CREATE TABLE IF NOT EXISTS farms (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        owner_id UUID REFERENCES users(id) ON DELETE CASCADE,
        name VARCHAR(150) NOT NULL,
        location VARCHAR(300),
        latitude DECIMAL(10,8),
        longitude DECIMAL(11,8),
        total_area_acres DECIMAL(10,2),
        farm_type VARCHAR(50) DEFAULT 'mixed',
        description TEXT,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );
    `);

    // Farm Members (workers linked to farms)
    await client.query(`
      CREATE TABLE IF NOT EXISTS farm_members (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        farm_id UUID REFERENCES farms(id) ON DELETE CASCADE,
        user_id UUID REFERENCES users(id) ON DELETE CASCADE,
        role VARCHAR(30) DEFAULT 'worker',
        daily_wage DECIMAL(10,2),
        joined_at TIMESTAMPTZ DEFAULT NOW(),
        is_active BOOLEAN DEFAULT true,
        UNIQUE(farm_id, user_id)
      );
    `);

    // Fields / Plots
    await client.query(`
      CREATE TABLE IF NOT EXISTS fields (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        farm_id UUID REFERENCES farms(id) ON DELETE CASCADE,
        name VARCHAR(100) NOT NULL,
        area_acres DECIMAL(10,2),
        soil_type VARCHAR(50),
        irrigation_type VARCHAR(50),
        coordinates JSONB,
        notes TEXT,
        created_at TIMESTAMPTZ DEFAULT NOW()
      );
    `);

    // Crops
    await client.query(`
      CREATE TABLE IF NOT EXISTS crops (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        farm_id UUID REFERENCES farms(id) ON DELETE CASCADE,
        field_id UUID REFERENCES fields(id) ON DELETE SET NULL,
        crop_name VARCHAR(100) NOT NULL,
        variety VARCHAR(100),
        season VARCHAR(50),
        sowing_date DATE,
        expected_harvest_date DATE,
        actual_harvest_date DATE,
        area_acres DECIMAL(10,2),
        expected_yield_kg DECIMAL(10,2),
        actual_yield_kg DECIMAL(10,2),
        status VARCHAR(30) DEFAULT 'active' CHECK (status IN ('planned','active','harvested','failed')),
        notes TEXT,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );
    `);

    // Livestock
    await client.query(`
      CREATE TABLE IF NOT EXISTS livestock (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        farm_id UUID REFERENCES farms(id) ON DELETE CASCADE,
        animal_type VARCHAR(50) NOT NULL,
        breed VARCHAR(100),
        tag_number VARCHAR(50),
        gender VARCHAR(10),
        date_of_birth DATE,
        purchase_date DATE,
        purchase_price DECIMAL(10,2),
        current_weight_kg DECIMAL(8,2),
        health_status VARCHAR(30) DEFAULT 'healthy' CHECK (health_status IN ('healthy','sick','under_treatment','deceased')),
        notes TEXT,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );
    `);

    // Livestock Health Records
    await client.query(`
      CREATE TABLE IF NOT EXISTS livestock_health (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        livestock_id UUID REFERENCES livestock(id) ON DELETE CASCADE,
        record_type VARCHAR(30) CHECK (record_type IN ('vaccination','treatment','checkup','deworming')),
        description TEXT,
        medication VARCHAR(200),
        dosage VARCHAR(100),
        vet_name VARCHAR(100),
        cost DECIMAL(10,2),
        record_date DATE NOT NULL,
        next_due_date DATE,
        created_at TIMESTAMPTZ DEFAULT NOW()
      );
    `);

    // Livestock Production (milk, eggs, etc.)
    await client.query(`
      CREATE TABLE IF NOT EXISTS livestock_production (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        livestock_id UUID REFERENCES livestock(id) ON DELETE CASCADE,
        farm_id UUID REFERENCES farms(id) ON DELETE CASCADE,
        product_type VARCHAR(50),
        quantity DECIMAL(10,2),
        unit VARCHAR(20),
        recorded_date DATE NOT NULL,
        notes TEXT,
        created_at TIMESTAMPTZ DEFAULT NOW()
      );
    `);

    // Inventory
    await client.query(`
      CREATE TABLE IF NOT EXISTS inventory (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        farm_id UUID REFERENCES farms(id) ON DELETE CASCADE,
        item_name VARCHAR(150) NOT NULL,
        category VARCHAR(50) CHECK (category IN ('seed','fertilizer','pesticide','equipment','fuel','other')),
        quantity DECIMAL(10,2),
        unit VARCHAR(30),
        unit_cost DECIMAL(10,2),
        reorder_level DECIMAL(10,2),
        supplier VARCHAR(150),
        expiry_date DATE,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );
    `);

    // Inventory Transactions
    await client.query(`
      CREATE TABLE IF NOT EXISTS inventory_transactions (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        inventory_id UUID REFERENCES inventory(id) ON DELETE CASCADE,
        farm_id UUID REFERENCES farms(id) ON DELETE CASCADE,
        transaction_type VARCHAR(10) CHECK (transaction_type IN ('in','out')),
        quantity DECIMAL(10,2),
        unit_cost DECIMAL(10,2),
        reason VARCHAR(200),
        reference_id UUID,
        created_by UUID REFERENCES users(id),
        created_at TIMESTAMPTZ DEFAULT NOW()
      );
    `);

    // Tasks / Field Operations
    await client.query(`
      CREATE TABLE IF NOT EXISTS tasks (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        farm_id UUID REFERENCES farms(id) ON DELETE CASCADE,
        field_id UUID REFERENCES fields(id) ON DELETE SET NULL,
        crop_id UUID REFERENCES crops(id) ON DELETE SET NULL,
        assigned_to UUID REFERENCES users(id) ON DELETE SET NULL,
        created_by UUID REFERENCES users(id),
        title VARCHAR(200) NOT NULL,
        description TEXT,
        task_type VARCHAR(50),
        priority VARCHAR(20) DEFAULT 'medium' CHECK (priority IN ('low','medium','high','urgent')),
        status VARCHAR(30) DEFAULT 'pending' CHECK (status IN ('pending','in_progress','completed','cancelled')),
        scheduled_date DATE,
        completed_date DATE,
        estimated_hours DECIMAL(5,2),
        actual_hours DECIMAL(5,2),
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );
    `);

    // Attendance
    await client.query(`
      CREATE TABLE IF NOT EXISTS attendance (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        farm_id UUID REFERENCES farms(id) ON DELETE CASCADE,
        worker_id UUID REFERENCES users(id) ON DELETE CASCADE,
        attendance_date DATE NOT NULL,
        check_in TIMESTAMPTZ,
        check_out TIMESTAMPTZ,
        hours_worked DECIMAL(5,2),
        status VARCHAR(20) DEFAULT 'present' CHECK (status IN ('present','absent','half_day','holiday')),
        wage_for_day DECIMAL(10,2),
        notes TEXT,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        UNIQUE(farm_id, worker_id, attendance_date)
      );
    `);

    // Finance - Transactions
    await client.query(`
      CREATE TABLE IF NOT EXISTS finance_transactions (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        farm_id UUID REFERENCES farms(id) ON DELETE CASCADE,
        transaction_type VARCHAR(10) CHECK (transaction_type IN ('income','expense')),
        category VARCHAR(80),
        amount DECIMAL(12,2) NOT NULL,
        description TEXT,
        reference_id UUID,
        payment_method VARCHAR(50),
        transaction_date DATE NOT NULL,
        created_by UUID REFERENCES users(id),
        created_at TIMESTAMPTZ DEFAULT NOW()
      );
    `);

    // Marketplace Listings
    await client.query(`
      CREATE TABLE IF NOT EXISTS marketplace_listings (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        farm_id UUID REFERENCES farms(id) ON DELETE CASCADE,
        seller_id UUID REFERENCES users(id) ON DELETE CASCADE,
        crop_id UUID REFERENCES crops(id) ON DELETE SET NULL,
        product_name VARCHAR(150) NOT NULL,
        product_type VARCHAR(50),
        quantity_available DECIMAL(10,2),
        unit VARCHAR(30),
        price_per_unit DECIMAL(10,2),
        location VARCHAR(200),
        quality_grade VARCHAR(20),
        available_from DATE,
        available_until DATE,
        description TEXT,
        images JSONB DEFAULT '[]',
        status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active','sold','expired','cancelled')),
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );
    `);

    // Marketplace Orders
    await client.query(`
      CREATE TABLE IF NOT EXISTS marketplace_orders (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        listing_id UUID REFERENCES marketplace_listings(id) ON DELETE CASCADE,
        buyer_id UUID REFERENCES users(id) ON DELETE CASCADE,
        seller_id UUID REFERENCES users(id) ON DELETE CASCADE,
        quantity DECIMAL(10,2),
        price_per_unit DECIMAL(10,2),
        total_amount DECIMAL(12,2),
        status VARCHAR(30) DEFAULT 'pending' CHECK (status IN ('pending','confirmed','shipped','delivered','cancelled')),
        delivery_address TEXT,
        notes TEXT,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );
    `);

    // Weather Cache
    await client.query(`
      CREATE TABLE IF NOT EXISTS weather_cache (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        latitude DECIMAL(10,8),
        longitude DECIMAL(11,8),
        weather_data JSONB,
        fetched_at TIMESTAMPTZ DEFAULT NOW(),
        expires_at TIMESTAMPTZ
      );
    `);

    // Notifications
    await client.query(`
      CREATE TABLE IF NOT EXISTS notifications (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID REFERENCES users(id) ON DELETE CASCADE,
        farm_id UUID REFERENCES farms(id) ON DELETE CASCADE,
        title VARCHAR(200),
        message TEXT,
        type VARCHAR(50),
        is_read BOOLEAN DEFAULT false,
        metadata JSONB,
        created_at TIMESTAMPTZ DEFAULT NOW()
      );
    `);

    // AI Advisory Logs
    await client.query(`
      CREATE TABLE IF NOT EXISTS ai_advisory_logs (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        farm_id UUID REFERENCES farms(id) ON DELETE CASCADE,
        user_id UUID REFERENCES users(id) ON DELETE CASCADE,
        query TEXT,
        response TEXT,
        context_data JSONB,
        created_at TIMESTAMPTZ DEFAULT NOW()
      );
    `);

    // Indexes for performance
    await client.query(`CREATE INDEX IF NOT EXISTS idx_crops_farm ON crops(farm_id);`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_tasks_farm ON tasks(farm_id);`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_tasks_assigned ON tasks(assigned_to);`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_attendance_farm_date ON attendance(farm_id, attendance_date);`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_finance_farm ON finance_transactions(farm_id);`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_listings_status ON marketplace_listings(status);`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, is_read);`);

    await client.query('COMMIT');
    console.log('✅ All tables created successfully');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('❌ Migration failed:', err);
    throw err;
  } finally {
    client.release();
  }
};

require('dotenv').config();
createTables()
  .then(() => process.exit(0))
  .catch(() => process.exit(1));
