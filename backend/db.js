const { Pool } = require('pg');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL harus diatur melalui environment atau backend/.env');
}

let connectionString = process.env.DATABASE_URL;
if (process.env.DATABASE_HOST) {
  const databaseUrl = new URL(connectionString);
  databaseUrl.hostname = process.env.DATABASE_HOST;
  connectionString = databaseUrl.toString();
}

const pool = new Pool({
  connectionString,
  max: process.env.VERCEL === '1' ? 2 : 10,
  idleTimeoutMillis: 10000,
  connectionTimeoutMillis: 5000
});

pool.on('error', (err) => {
  console.error('Unexpected PostgreSQL pool error:', err);
});

module.exports = pool;
