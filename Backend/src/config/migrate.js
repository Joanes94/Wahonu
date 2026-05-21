require('dotenv').config();
const { query } = require('./db');

const createTables = async () => {
  try {
    console.log('🚀 Démarrage des migrations Wahonù...');

    // Extension UUID
    await query(`CREATE EXTENSION IF NOT EXISTS "uuid-ossp"`);

    // ── USERS ──────────────────────────────────────────────────────────────
    await query(`
      CREATE TABLE IF NOT EXISTS users (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        full_name VARCHAR(100) NOT NULL,
        gender VARCHAR(10) CHECK (gender IN ('homme', 'femme', 'autre')) NOT NULL,
        age INTEGER NOT NULL CHECK (age >= 16),
        email VARCHAR(150) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        phone VARCHAR(20),
        role VARCHAR(10) DEFAULT 'client' CHECK (role IN ('client', 'vendor', 'admin')),
        avatar_url TEXT,
        is_active BOOLEAN DEFAULT true,
        is_suspended BOOLEAN DEFAULT false,
        suspended_until TIMESTAMP,
        suspension_reason TEXT,
        reset_password_token VARCHAR(255),
        reset_password_expires TIMESTAMP,
        email_verified BOOLEAN DEFAULT false,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      )
    `);
    console.log('✅ Table users créée');

    // ── SHOPS ──────────────────────────────────────────────────────────────
    await query(`
      CREATE TABLE IF NOT EXISTS shops (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        owner_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        name VARCHAR(100) NOT NULL,
        slug VARCHAR(120) UNIQUE NOT NULL,
        description TEXT,
        logo_url TEXT,
        banner_url TEXT,
        location VARCHAR(200),
        category VARCHAR(50),
        is_active BOOLEAN DEFAULT true,
        is_suspended BOOLEAN DEFAULT false,
        suspension_reason TEXT,
        total_sales INTEGER DEFAULT 0,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      )
    `);
    console.log('✅ Table shops créée');

    // ── PRODUCTS ───────────────────────────────────────────────────────────
    await query(`
      CREATE TABLE IF NOT EXISTS products (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        shop_id UUID NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
        name VARCHAR(200) NOT NULL,
        description TEXT,
        price DECIMAL(10,2) NOT NULL CHECK (price >= 0),
        stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
        image_url TEXT,
        video_url TEXT,
        category VARCHAR(50),
        is_active BOOLEAN DEFAULT true,
        total_sold INTEGER DEFAULT 0,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      )
    `);
    console.log('✅ Table products créée');

    // ── REFRESH TOKENS ─────────────────────────────────────────────────────
    await query(`
      CREATE TABLE IF NOT EXISTS refresh_tokens (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        token VARCHAR(500) NOT NULL,
        expires_at TIMESTAMP NOT NULL,
        created_at TIMESTAMP DEFAULT NOW()
      )
    `);
    console.log('✅ Table refresh_tokens créée');

    // ── TRIGGERS updated_at ────────────────────────────────────────────────
    await query(`
      CREATE OR REPLACE FUNCTION update_updated_at_column()
      RETURNS TRIGGER AS $$
      BEGIN
        NEW.updated_at = NOW();
        RETURN NEW;
      END;
      $$ language 'plpgsql';
    `);

    for (const table of ['users', 'shops', 'products']) {
      await query(`
        DROP TRIGGER IF EXISTS update_${table}_updated_at ON ${table};
        CREATE TRIGGER update_${table}_updated_at
          BEFORE UPDATE ON ${table}
          FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
      `);
    }
    console.log('✅ Triggers updated_at configurés');

    // ── INDEX ──────────────────────────────────────────────────────────────
    await query(`CREATE INDEX IF NOT EXISTS idx_users_email ON users(email)`);
    await query(`CREATE INDEX IF NOT EXISTS idx_users_role ON users(role)`);
    await query(`CREATE INDEX IF NOT EXISTS idx_shops_owner ON shops(owner_id)`);
    await query(`CREATE INDEX IF NOT EXISTS idx_shops_slug ON shops(slug)`);
    await query(`CREATE INDEX IF NOT EXISTS idx_products_shop ON products(shop_id)`);
    await query(`CREATE INDEX IF NOT EXISTS idx_products_category ON products(category)`);
    console.log('✅ Index créés');

    console.log('\n🎉 Migrations terminées avec succès !');
    process.exit(0);
  } catch (error) {
    console.error('❌ Erreur migration:', error);
    process.exit(1);
  }
};

createTables();
