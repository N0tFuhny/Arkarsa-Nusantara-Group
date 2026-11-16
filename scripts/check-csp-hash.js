const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const projectRoot = path.resolve(__dirname, '..');
const homepage = fs.readFileSync(path.join(projectRoot, 'frontend/index.html'), 'utf8');
const inlineSchema = homepage.match(/<script type="application\/ld\+json" id="business-schema">([\s\S]*?)<\/script>/);

if (!inlineSchema) {
  throw new Error('JSON-LD homepage tidak ditemukan untuk pemeriksaan CSP.');
}

const digest = crypto.createHash('sha256').update(inlineSchema[1]).digest('base64');
const policyToken = `'sha256-${digest}'`;
const protectedFiles = ['backend/server.js', 'vercel.json'];

for (const filename of protectedFiles) {
  const source = fs.readFileSync(path.join(projectRoot, filename), 'utf8');
  if (!source.includes(policyToken)) {
    throw new Error(`Hash CSP JSON-LD tidak cocok dengan ${filename}. Perbarui kebijakan CSP.`);
  }
}

console.log('CSP hash JSON-LD cocok dengan konfigurasi Express dan Vercel.');
