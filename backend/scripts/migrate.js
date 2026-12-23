/**
 * Applies every file in db/migrations, in order. Each one is safe to run again.
 * Usage: npm run db:migrate   (uses DATABASE_URL; no psql needed)
 */
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { Client } = require('pg');

(async () => {
  const dir = path.join(__dirname, '../db/migrations');
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  try {
    for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.sql')).sort()) {
      await client.query(fs.readFileSync(path.join(dir, file), 'utf8'));
      console.log(`Applied ${file}`);
    }
  } finally {
    await client.end();
  }
})().catch((err) => {
  console.error('Migration failed:', err.message);
  process.exit(1);
});
