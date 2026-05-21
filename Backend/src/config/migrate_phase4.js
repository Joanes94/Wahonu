require('dotenv').config();
const { query } = require('./db');

const migrate = async () => {
  try {
    console.log('🚀 Migration Phase 4 — Notifications...');

    await query(`
      CREATE TABLE IF NOT EXISTS notifications (
        id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        type        VARCHAR(50) NOT NULL CHECK (type IN (
                      'new_order', 'order_confirmed', 'order_shipped',
                      'order_delivered', 'order_cancelled',
                      'new_message', 'new_product', 'account_suspended',
                      'account_activated', 'shop_suspended'
                    )),
        title       VARCHAR(200) NOT NULL,
        body        TEXT,
        link        VARCHAR(300),
        is_read     BOOLEAN DEFAULT false,
        metadata    JSONB DEFAULT '{}',
        created_at  TIMESTAMP DEFAULT NOW()
      )
    `);
    console.log('✅ Table notifications créée');

    await query(`CREATE INDEX IF NOT EXISTS idx_notif_user    ON notifications(user_id)`);
    await query(`CREATE INDEX IF NOT EXISTS idx_notif_read    ON notifications(user_id, is_read)`);
    await query(`CREATE INDEX IF NOT EXISTS idx_notif_created ON notifications(created_at DESC)`);
    console.log('✅ Index créés');

    console.log('\n🎉 Migration Phase 4 terminée !');
    process.exit(0);
  } catch (err) {
    console.error('❌ Erreur:', err);
    process.exit(1);
  }
};

migrate();
