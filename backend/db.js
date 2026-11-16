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
  connectionTimeoutMillis: 15000,
  keepAlive: true
});

pool.on('error', (err) => {
  console.error('Unexpected PostgreSQL pool error:', err);
});

const TRANSIENT_ERROR_CODES = new Set([
  'ECONNRESET',
  'ECONNREFUSED',
  'ETIMEDOUT',
  'EPIPE',
  '57P01',
  '57P02',
  '57P03',
  '08000',
  '08001',
  '08003',
  '08004',
  '08006',
  '08007',
  '53300'
]);

// Hosted Postgres closes idle connections on its own schedule, so a query can fail on a
// stale socket even though the database is reachable. One retry with a fresh client is enough.
function isTransientError(error) {
  if (!error) return false;
  if (TRANSIENT_ERROR_CODES.has(error.code)) return true;
  return /terminated|timeout|connection reset|socket hang up/i.test(error.message || '');
}

const poolQuery = pool.query.bind(pool);

async function runQuery(text, params) {
  try {
    return await poolQuery(text, params);
  } catch (error) {
    if (!isTransientError(error)) throw error;
    await new Promise((resolve) => setTimeout(resolve, 500));
    return poolQuery(text, params);
  }
}

module.exports = pool;
module.exports.runQuery = runQuery;
