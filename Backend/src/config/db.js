const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
  max: 5,                         // Neon Free : max 5 connexions simultanées
  idleTimeoutMillis: 10000,       // Fermer les connexions inactives après 10s
  connectionTimeoutMillis: 15000, // Laisser 15s pour le cold start Neon
});

pool.on('connect', () => {
  if (process.env.NODE_ENV !== 'test') {
    console.log('✅ Connecté à Neon PostgreSQL');
  }
});

pool.on('error', (err) => {
  // Ne pas crash sur les connexions mortes — le pool en crée une nouvelle
  console.error('⚠️  Connexion pool perdue (Neon sleep):', err.message);
});

const query = async (text, params) => {
  const start = Date.now();
  try {
    const res = await pool.query(text, params);
    const duration = Date.now() - start;
    if (process.env.NODE_ENV === 'development') {
      console.log('📝 Query:', { text: text.substring(0, 80), duration: `${duration}ms`, rows: res.rowCount });
    }
    return res;
  } catch (error) {
    // Si connexion morte, on réessaie une fois automatiquement
    if (error.message.includes('terminated') || error.message.includes('timeout')) {
      console.log('🔄 Reconnexion Neon...');
      try {
        const res = await pool.query(text, params);
        return res;
      } catch (retryError) {
        console.error('❌ Erreur query (retry):', retryError.message);
        throw retryError;
      }
    }
    console.error('❌ Erreur query:', error.message);
    throw error;
  }
};

const getClient = () => pool.connect();

module.exports = { query, getClient, pool };