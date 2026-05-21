require('dotenv').config();
const { query } = require('./db');

const migrate = async () => {
  try {
    console.log('🚀 Migration Phase 2 — Commandes & Paiements...');

    // ── ORDER_ITEMS ────────────────────────────────────────────────────────
    await query(`
      CREATE TABLE IF NOT EXISTS orders (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        reference VARCHAR(20) UNIQUE NOT NULL,
        client_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        shop_id   UUID NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
        status VARCHAR(20) DEFAULT 'pending'
          CHECK (status IN ('pending','confirmed','shipped','delivered','cancelled')),
        total DECIMAL(12,2) NOT NULL,

        -- Livraison
        delivery_address TEXT,
        delivery_city    VARCHAR(100),
        delivery_phone   VARCHAR(20),
        notes            TEXT,

        -- Paiement
        payment_method VARCHAR(30) NOT NULL
          CHECK (payment_method IN ('moov_money','mtn_momo','celtiis_cash','carte_bancaire','especes')),
        payment_status  VARCHAR(20) DEFAULT 'pending'
          CHECK (payment_status IN ('pending','processing','paid','failed','refunded')),
        payment_phone   VARCHAR(20),
        payment_pin_hash VARCHAR(255),
        transaction_ref  VARCHAR(50),

        paid_at     TIMESTAMP,
        created_at  TIMESTAMP DEFAULT NOW(),
        updated_at  TIMESTAMP DEFAULT NOW()
      )
    `);
    console.log('✅ Table orders créée');

    await query(`
      CREATE TABLE IF NOT EXISTS order_items (
        id         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        order_id   UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
        product_id UUID NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
        quantity   INTEGER NOT NULL CHECK (quantity > 0),
        unit_price DECIMAL(10,2) NOT NULL,
        subtotal   DECIMAL(10,2) NOT NULL,
        created_at TIMESTAMP DEFAULT NOW()
      )
    `);
    console.log('✅ Table order_items créée');

    // Trigger updated_at orders
    await query(`
      DROP TRIGGER IF EXISTS update_orders_updated_at ON orders;
      CREATE TRIGGER update_orders_updated_at
        BEFORE UPDATE ON orders
        FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
    `);

    // Index
    await query(`CREATE INDEX IF NOT EXISTS idx_orders_client  ON orders(client_id)`);
    await query(`CREATE INDEX IF NOT EXISTS idx_orders_shop    ON orders(shop_id)`);
    await query(`CREATE INDEX IF NOT EXISTS idx_orders_status  ON orders(status)`);
    await query(`CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id)`);
    console.log('✅ Index créés');

    console.log('\n🎉 Migration Phase 2 terminée !');
    process.exit(0);
  } catch (err) {
    console.error('❌ Erreur:', err);
    process.exit(1);
  }
};

migrate();
