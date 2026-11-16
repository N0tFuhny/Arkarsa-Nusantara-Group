const assert = require('assert/strict');
const app = require('../server');

const server = app.listen(0, '127.0.0.1', async () => {
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  try {
    for (const [route, expectedText] of [
      ['/', 'ARKARSA NUSANTARA'],
      ['/produk', 'Telur Ayam Negeri'],
      ['/tentang-kami', 'TENTANG ARKARSA NUSANTARA GROUP'],
      ['/about.css', '.about-cover'],
      ['/about.js', 'loadAboutContact']
    ]) {
      const response = await fetch(`${baseUrl}${route}`);
      assert.equal(response.status, 200, `${route} should return HTTP 200`);
      assert.match(await response.text(), new RegExp(expectedText.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
      assert.match(response.headers.get('content-security-policy') || '', /default-src 'self'/);
    }

    const adminResponse = await fetch(`${baseUrl}${process.env.ADMIN_PATH}`);
    assert.equal(adminResponse.status, 200, 'configured admin route should return HTTP 200');
    assert.equal(adminResponse.headers.get('cache-control'), 'no-store');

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
