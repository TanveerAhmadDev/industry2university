const { Pool, types } = require('pg');

// BIGINT (OID 20) comes back as a string by default; parse to number
types.setTypeParser(20, (v) => parseInt(v, 10));

// Small pool: on Vercel each serverless instance keeps its own connections.
// Use Neon's *pooled* connection string (host contains "-pooler") in production.
const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 5 });

// Hosted databases drop idle connections. Without a listener that would crash an
// always-on server; the pool replaces the connection by itself.
pool.on('error', (err) => console.error('Idle database connection lost:', err.message));

async function withTransaction(fn) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

module.exports = { pool, withTransaction };
