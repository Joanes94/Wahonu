require('dotenv').config();
const { Pool } = require('pg');

console.log('DATABASE_URL:', process.env.DATABASE_URL ? '✅ Présente' : '❌ MANQUANTE');
console.log('URL value:', process.env.DATABASE_URL?.substring(0, 40) + '...');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
  connectionTimeoutMillis: 15000,
});

pool.connect()
  .then(client => {
    console.log('✅ Connexion réussie !');
    return client.query('SELECT NOW()').then(r => {
      console.log('⏰ Heure serveur Neon:', r.rows[0].now);
      client.release();
      process.exit(0);
    });
  })
  .catch(err => {
    console.error('❌ Échec connexion:', err.message);
    process.exit(1);
  });