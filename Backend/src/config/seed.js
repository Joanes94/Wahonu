require('dotenv').config();
const bcrypt = require('bcryptjs');
const { query } = require('./db');

const seed = async () => {
  try {
    console.log('🌱 Démarrage du seed Wahonù...');

    // ── ADMIN ─────────────────────────────────────────────────────────────
    const adminExists = await query("SELECT id FROM users WHERE email = 'admin@wahonu.com'");
    if (!adminExists.rows.length) {
      const hashedPwd = await bcrypt.hash('Admin@1234', 12);
      await query(
        `INSERT INTO users (full_name, gender, age, email, password, role, is_active)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        ['Super Admin', 'homme', 30, 'admin@wahonu.com', hashedPwd, 'admin', true]
      );
      console.log('✅ Admin créé : admin@wahonu.com / Admin@1234');
    } else {
      console.log('ℹ️  Admin déjà existant');
    }

    // ── VENDEUR TEST ──────────────────────────────────────────────────────
    const vendorExists = await query("SELECT id FROM users WHERE email = 'vendor@wahonu.com'");
    if (!vendorExists.rows.length) {
      const hashedPwd = await bcrypt.hash('Vendor@1234', 12);
      const vendorRes = await query(
        `INSERT INTO users (full_name, gender, age, email, password, phone, role, is_active)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id`,
        ['Kofi Mensah', 'homme', 28, 'vendor@wahonu.com', hashedPwd, '+229 97 00 00 01', 'vendor', true]
      );
      const vendorId = vendorRes.rows[0].id;

      // Boutique test
      const { generateSlug } = require('../utils/helpers');
      const shopRes = await query(
        `INSERT INTO shops (owner_id, name, slug, description, location, category)
         VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
        [vendorId, 'Mode Africaine Kofi', generateSlug('Mode Africaine Kofi'), 'Vêtements et accessoires en wax authentique', 'Cotonou, Bénin', 'mode']
      );
      const shopId = shopRes.rows[0].id;

      // Produits test
      const products = [
        ['Chemise Wax Premium', 'Chemise en wax 100% coton, disponible en plusieurs motifs', 8500, 25, 'mode'],
        ['Tissu Kente 6 yards', 'Tissu kente authentique du Ghana, 6 yards', 22000, 10, 'mode'],
        ['Sac à main en cuir', 'Sac à main fabriqué artisanalement en cuir véritable', 15000, 8, 'mode'],
        ['Sandales traditionnelles', 'Sandales faites main en cuir naturel, tailles 36-45', 6500, 30, 'mode'],
      ];
      for (const [name, description, price, stock, category] of products) {
        await query(
          `INSERT INTO products (shop_id, name, description, price, stock, category)
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [shopId, name, description, price, stock, category]
        );
      }
      console.log('✅ Vendeur test créé : vendor@wahonu.com / Vendor@1234');
      console.log('✅ Boutique + 4 produits créés');
    } else {
      console.log('ℹ️  Vendeur déjà existant');
    }

    // ── CLIENT TEST ───────────────────────────────────────────────────────
    const clientExists = await query("SELECT id FROM users WHERE email = 'client@wahonu.com'");
    if (!clientExists.rows.length) {
      const hashedPwd = await bcrypt.hash('Client@1234', 12);
      await query(
        `INSERT INTO users (full_name, gender, age, email, password, phone, role, is_active)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        ['Aminata Traoré', 'femme', 24, 'client@wahonu.com', hashedPwd, '+229 97 00 00 02', 'client', true]
      );
      console.log('✅ Client test créé : client@wahonu.com / Client@1234');
    } else {
      console.log('ℹ️  Client déjà existant');
    }

    console.log('\n🎉 Seed terminé !');
    console.log('\n📋 Comptes disponibles :');
    console.log('   👑 Admin  : admin@wahonu.com  / Admin@1234');
    console.log('   🏪 Vendeur: vendor@wahonu.com / Vendor@1234');
    console.log('   🛒 Client : client@wahonu.com / Client@1234');
    process.exit(0);
  } catch (error) {
    console.error('❌ Erreur seed:', error);
    process.exit(1);
  }
};

seed();
