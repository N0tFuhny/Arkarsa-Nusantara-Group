const fs = require('fs');
const path = require('path');

const projectRoot = path.resolve(__dirname, '..');
const frontendRoot = path.join(projectRoot, 'frontend');
const defaults = require(path.join(frontendRoot, 'site-content.json')).defaults;

function getValue(content, contentPath) {
  return contentPath.split('.').reduce((value, key) => (value ? value[key] : undefined), content);
}

function escapeHtml(value) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeAttribute(value) {
  return escapeHtml(value).replace(/"/g, '&quot;');
}

function syncFile(filePath) {
  const html = fs.readFileSync(filePath, 'utf8');
  let updated = html;
  const seen = new Set();

  updated = updated.replace(
    /<([a-zA-Z][\w-]*)\b([^>]*\bdata-content="([^"]+)"[^>]*)\/>/g,
    (match, tagName, attributes, contentPath) => {
      const attributeMatch = attributes.match(/data-content-attribute="([^"]+)"/);
      if (!attributeMatch) return match;
      const value = getValue(defaults, contentPath);
      if (typeof value !== 'string') return match;
      seen.add(contentPath);
      return match.replace(
        new RegExp(`(${attributeMatch[1]}=")[^"]*(")`),
        `$1${escapeAttribute(value)}$2`
      );
    }
  );

  updated = updated.replace(
    /<([a-zA-Z][\w-]*)\b([^>]*\bdata-content="([^"]+)"[^>]*>)([^<>]*)(<\/\1>)/g,
    (match, tagName, openingTag, contentPath, text, closing) => {
      if (/data-content-attribute=/.test(openingTag)) return match;
      const value = getValue(defaults, contentPath);
      if (typeof value !== 'string') return match;
      seen.add(contentPath);
      return `<${tagName}${openingTag}${escapeHtml(value)}${closing}`;
    }
  );

  if (updated !== html) {
    fs.writeFileSync(filePath, updated, 'utf8');
  }

  return seen;
}

const pageFiles = ['index.html', 'products.html', 'about.html'];
const covered = new Set();
pageFiles.forEach((fileName) => {
  const seen = syncFile(path.join(frontendRoot, fileName));
  seen.forEach((pathName) => covered.add(pathName));
  console.log(`${fileName}: ${seen.size} elemen konten diselaraskan`);
});

const missing = [];
defaultsPaths().forEach((contentPath) => {
  if (!covered.has(contentPath)) missing.push(contentPath);
});

function defaultsPaths() {
  const paths = [];
  function walk(value, prefix) {
    if (typeof value === 'string') {
      paths.push(prefix);
      return;
    }
    if (Array.isArray(value)) {
      value.forEach((item, index) => walk(item, prefix ? `${prefix}.${index}` : String(index)));
      return;
    }
    Object.entries(value).forEach(([key, item]) => walk(item, prefix ? `${prefix}.${key}` : key));
  }
  walk(defaults, '');
  return paths;
}

if (missing.length) {
  console.log(`Path tanpa elemen HTML (hanya dipakai lewat API): ${missing.length}`);
}
