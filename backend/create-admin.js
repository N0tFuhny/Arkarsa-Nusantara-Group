const path = require('path');
const dotenv = require('dotenv');
const envPath = path.join(__dirname, '.env');
const envResult = dotenv.config({ path: envPath, override: true });

if (envResult.error && envResult.error.code !== 'ENOENT') {
  throw new Error(`Gagal memuat konfigurasi dari ${envPath}: ${envResult.error.message}`);
}

for (const name of ['DATABASE_URL', 'ADMIN_USERNAME', 'ADMIN_PASSWORD']) {
  const value = process.env[name];
  if (!value || !value.trim()) {
    throw new Error(`Konfigurasi ${name} wajib diatur melalui environment atau ${envPath}`);
  }
}

const bcrypt = require('bcrypt');
const pool = require('./db');
const { runQuery } = require('./db');

async function createAdmin() {
  const username = process.env.ADMIN_USERNAME;
  const plainPassword = process.env.ADMIN_PASSWORD;

  try {
    await runQuery(`
      CREATE TABLE IF NOT EXISTS admin_users (
        id BIGSERIAL PRIMARY KEY,
        username TEXT NOT NULL UNIQUE,
        password_hash TEXT NOT NULL
      )
    `);
    const saltRounds = 10;
    const passwordHash = await bcrypt.hash(plainPassword, saltRounds);

    const result = await runQuery(
      `INSERT INTO admin_users (username, password_hash)
       VALUES ($1, $2)
       ON CONFLICT (username) DO UPDATE SET password_hash = EXCLUDED.password_hash`,
      [username, passwordHash]
    );

    console.log(`Akun admin '${username}' berhasil disinkronkan dengan konfigurasi.`);
  } catch (err) {
    console.error('Gagal membuat admin:', err);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

createAdmin().catch((err) => {
  console.error('Gagal membuat admin:', err);
  process.exitCode = 1;
});
