const assert = require('assert/strict');
const fs = require('fs');
const path = require('path');
const content = require('../frontend/site-content.json');

assert.ok(content.defaults && typeof content.defaults === 'object');
assert.ok(Array.isArray(content.fields));

const seen = new Set();
for (const field of content.fields) {
  assert.ok(field.path && field.section && field.label, 'Content fields need a path, section, and label.');
  assert.ok(!seen.has(field.path), `Duplicate content field: ${field.path}`);
  seen.add(field.path);
  const value = field.path.split('.').reduce((current, key) => current && current[key], content.defaults);
  assert.equal(typeof value, 'string', `Content field must point to a string default: ${field.path}`);
}

for (const pagePath of ['products', 'aboutPage']) {
  assert.ok(content.defaults[pagePath], `Missing editable page content: ${pagePath}`);
  assert.ok(content.fields.some((field) => field.path.startsWith(`${pagePath}.`)), `No admin fields found for ${pagePath}`);
}

assert.ok(content.defaults.gradeGuide, 'Missing the homepage Grade A explanation.');
assert.ok(content.fields.some((field) => field.path === 'gradeGuide.dialogDescription'), 'Grade A explanation must be editable.');
assert.ok(
  content.fields.some((field) => field.path === 'products.requestWhatsappTemplate'),
  'The product request WhatsApp template must be editable.'
);
const requestTemplate = content.defaults.products.requestWhatsappTemplate;
const requestTemplateTokens = [...requestTemplate.matchAll(/\{([^}]+)\}/g)].map(([, token]) => token);
const requestTemplateField = content.fields.find((field) => field.path === 'products.requestWhatsappTemplate');
const requestTemplateLabelTokens = [...requestTemplateField.label.matchAll(/\{([^}]+)\}/g)].map(([, token]) => token);
const allowedRequestTemplateTokens = [
  'name', 'business', 'category', 'whatsapp', 'quantity', 'unit', 'location',
  'frequency', 'schedule', 'notes', 'price', 'cratePrice'
];
for (const token of allowedRequestTemplateTokens) {
  assert.ok(requestTemplate.includes(`{${token}}`), `Product WhatsApp template is missing {${token}}.`);
  assert.ok(requestTemplateLabelTokens.includes(token), `Product WhatsApp template label must list {${token}}.`);
}
for (const token of requestTemplateTokens) {
  assert.ok(allowedRequestTemplateTokens.includes(token), `Product WhatsApp template has an unsupported token: {${token}}.`);
}

for (const file of ['index.html', 'products.html', 'about.html']) {
  const html = fs.readFileSync(path.join(__dirname, '..', 'frontend', file), 'utf8');
  for (const [, contentPath] of html.matchAll(/data-content="([^"]+)"/g)) {
    const value = contentPath.split('.').reduce((current, key) => current && current[key], content.defaults);
    assert.equal(typeof value, 'string', `Page content has no matching default: ${file} -> ${contentPath}`);
  }
}

console.log(`Validated ${content.fields.length} unique editable content fields.`);
