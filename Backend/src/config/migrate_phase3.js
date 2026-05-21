require('dotenv').config();
const { query } = require('./db');

const migrate = async () => {
  try {
    console.log('🚀 Migration Phase 3 — Messagerie temps réel...');

    // ── CONVERSATIONS ──────────────────────────────────────────────────────
    await query(`
      CREATE TABLE IF NOT EXISTS conversations (
        id         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        client_id  UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        vendor_id  UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        shop_id    UUID REFERENCES shops(id) ON DELETE SET NULL,
        last_message_at  TIMESTAMP DEFAULT NOW(),
        last_message_preview TEXT,
        client_unread  INTEGER DEFAULT 0,
        vendor_unread  INTEGER DEFAULT 0,
        created_at TIMESTAMP DEFAULT NOW(),
        UNIQUE(client_id, vendor_id)
      )
    `);
    console.log('✅ Table conversations créée');

    // ── MESSAGES ───────────────────────────────────────────────────────────
    await query(`
      CREATE TABLE IF NOT EXISTS messages (
        id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        conversation_id UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
        sender_id       UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        content         TEXT,
        type            VARCHAR(10) DEFAULT 'text' CHECK (type IN ('text','image')),
        image_url       TEXT,
        is_read         BOOLEAN DEFAULT false,
        created_at      TIMESTAMP DEFAULT NOW()
      )
    `);
    console.log('✅ Table messages créée');

    // Index
    await query(`CREATE INDEX IF NOT EXISTS idx_conversations_client ON conversations(client_id)`);
    await query(`CREATE INDEX IF NOT EXISTS idx_conversations_vendor ON conversations(vendor_id)`);
    await query(`CREATE INDEX IF NOT EXISTS idx_messages_conv       ON messages(conversation_id)`);
    await query(`CREATE INDEX IF NOT EXISTS idx_messages_sender     ON messages(sender_id)`);
    await query(`CREATE INDEX IF NOT EXISTS idx_messages_created    ON messages(created_at)`);
    console.log('✅ Index créés');

    console.log('\n🎉 Migration Phase 3 terminée !');
    process.exit(0);
  } catch (err) {
    console.error('❌ Erreur:', err);
    process.exit(1);
  }
};

migrate();
