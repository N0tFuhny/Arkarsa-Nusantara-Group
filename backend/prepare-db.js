const path = require('path');
const dotenv = require('dotenv');

const envPath = process.env.ENV_FILE
  ? path.resolve(process.cwd(), process.env.ENV_FILE)
  : path.join(__dirname, '.env');
const envResult = dotenv.config({ path: envPath });

if (envResult.error && envResult.error.code !== 'ENOENT') {
  throw new Error(`Gagal memuat konfigurasi dari ${envPath}: ${envResult.error.message}`);
}

if (process.env.MIGRATION_DATABASE_URL) {
  process.env.DATABASE_URL = process.env.MIGRATION_DATABASE_URL;
}

const app = require('./server');

app.initializeDatabase()
  .then(() => console.log('Database siap untuk deployment.'))
  .catch((error) => {
    console.error('Gagal menyiapkan database:', error);
    process.exitCode = 1;
  })
  .finally(() => app.closeDatabase());
