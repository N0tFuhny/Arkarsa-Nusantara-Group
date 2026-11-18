const fs = require('fs');
const path = require('path');

const sourceDirectory = path.resolve(__dirname, '..', 'frontend');
const publicDirectory = path.resolve(__dirname, '..', 'public');

fs.rmSync(publicDirectory, { recursive: true, force: true });
fs.mkdirSync(publicDirectory, { recursive: true });

for (const entry of fs.readdirSync(sourceDirectory, { withFileTypes: true })) {
  if (entry.isDirectory() && entry.name === 'Artifacts') {
    fs.cpSync(
      path.join(sourceDirectory, entry.name),
      path.join(publicDirectory, entry.name),
      { recursive: true }
    );
    continue;
  }
  if (!entry.isFile() || entry.name === 'admin.html') continue;
  fs.copyFileSync(
    path.join(sourceDirectory, entry.name),
    path.join(publicDirectory, entry.name)
  );
}

console.log(`Vercel static assets prepared in ${publicDirectory}`);
