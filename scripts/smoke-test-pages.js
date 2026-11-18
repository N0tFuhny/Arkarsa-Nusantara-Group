const assert = require('assert/strict');
const jwt = require('jsonwebtoken');
const pool = require('../backend/db');
const app = require('../server');
let savedImage = null;

pool.query = async (query, values = []) => {
  if (query.includes('SELECT media_key, updated_at')) {
    return { rows: savedImage ? [{ media_key: savedImage.key, updated_at: savedImage.updatedAt }] : [] };
  }
  if (query.includes('INSERT INTO site_media')) {
    savedImage = { key: values[0], type: values[1], bytes: Buffer.from(values[2]), updatedAt: new Date() };
    return { rows: [] };
  }
  if (query.includes('SELECT mime_type, image_data')) {
    return { rows: savedImage ? [{ mime_type: savedImage.type, image_data: savedImage.bytes, updated_at: savedImage.updatedAt }] : [] };
  }
  if (query.includes('DELETE FROM site_media')) {
    savedImage = null;
    return { rows: [] };
  }
  throw new Error('Unexpected query in page and media smoke test.');
};

const server = app.listen(0, '127.0.0.1', async () => {
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  try {
    for (const [route, expectedText] of [
      ['/', 'ARKARSA NUSANTARA'],
      ['/produk', 'Telur Ayam Negeri'],
      ['/produk', 'data-content="products.detailsDescription"'],
      ['/produk', 'request-completion-progress'],
      ['/tentang-kami', 'TENTANG ARKARSA NUSANTARA GROUP'],
      ['/tentang-kami', 'data-content="aboutPage.storyTitle"'],
      ['/', 'id="grade-guide-dialog"'],
      ['/', 'data-content="gradeGuide.dialogDescription"'],
      ['/landing.js', 'gradeDialog.showModal()'],
      ['/site-media.js', 'loadSiteImage'],
      ['/products.js', 'isValidRequestTemplate'],
      ['/about.css', '.about-cover'],
      ['/editorial.css', '--editorial-paper'],
      ['/about.js', 'loadAboutContact'],
      ['/reveal.js', 'IntersectionObserver']
    ]) {
      const response = await fetch(`${baseUrl}${route}`);
      assert.equal(response.status, 200, `${route} should return HTTP 200`);
      assert.match(await response.text(), new RegExp(expectedText.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
      assert.match(response.headers.get('content-security-policy') || '', /default-src 'self'/);
    }

    for (const asset of [
      '/Artifacts/arkarsa_nusantara_group_logo.jpeg',
      '/Artifacts/image_1.jpg',
      '/Artifacts/image_2.jpg',
      '/Artifacts/image_3.jpg',
      '/Artifacts/image_4.jpg'
    ]) {
      const response = await fetch(`${baseUrl}${asset}`);
      assert.equal(response.status, 200, `${asset} should return HTTP 200`);
      assert.match(response.headers.get('content-type') || '', /^image\/jpeg/);
      assert.ok(Number(response.headers.get('content-length')) > 0, `${asset} should not be empty`);
    }

    const adminResponse = await fetch(`${baseUrl}${process.env.ADMIN_PATH}`);
    assert.equal(adminResponse.status, 200, 'configured admin route should return HTTP 200');
    assert.equal(adminResponse.headers.get('cache-control'), 'no-store');
    assert.match(await adminResponse.text(), /data-media-input="product-main"/);

    const mediaListResponse = await fetch(`${baseUrl}/api/admin/media`);
    assert.equal(mediaListResponse.status, 401, 'media management must require an admin token');
    const emptyMediaResponse = await fetch(`${baseUrl}/api/media/home-hero`);
    assert.equal(emptyMediaResponse.status, 204, 'an empty image slot should use the static fallback without a missing-resource response');
    const unknownMediaResponse = await fetch(`${baseUrl}/api/media/unknown`);
    assert.equal(unknownMediaResponse.status, 404, 'unknown media slots should remain unavailable');

    const token = jwt.sign({ id: 1, username: process.env.ADMIN_USERNAME }, process.env.JWT_SECRET, { expiresIn: '5m' });
    const imageBytes = Uint8Array.from([137, 80, 78, 71, 13, 10, 26, 10, 1, 2, 3]);
    const uploadResponse = await fetch(`${baseUrl}/api/admin/media/product-main`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'image/png' },
      body: imageBytes
    });
    assert.equal(uploadResponse.status, 200, 'authenticated image upload should succeed');
    const imageResponse = await fetch(`${baseUrl}/api/media/product-main`);
    assert.equal(imageResponse.status, 200, 'uploaded image should be publicly retrievable');
    assert.equal(imageResponse.headers.get('content-type'), 'image/png');
    assert.deepEqual(Buffer.from(await imageResponse.arrayBuffer()), Buffer.from(imageBytes));

    const deleteResponse = await fetch(`${baseUrl}/api/admin/media/product-main`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` }
    });
    assert.equal(deleteResponse.status, 200, 'authenticated image removal should succeed');

    const defaultAdminResponse = await fetch(`${baseUrl}/admin.html`);
    assert.equal(defaultAdminResponse.status, 404, 'default admin route should remain unavailable');
    console.log('Page route, security header, and admin route smoke checks passed.');
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  } finally {
    server.close(async () => {
      await app.closeDatabase();
    });
  }
});
