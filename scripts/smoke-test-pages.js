const assert = require('assert/strict');
const jwt = require('jsonwebtoken');
const pool = require('../backend/db');
const contentDefaults = require('../frontend/site-content.json').defaults;
let savedImage = null;
const legacySettingsContent = structuredClone(contentDefaults);
legacySettingsContent.products.requestWhatsappTemplate = 'Halo Tim Arkarsa Nusantara Group, saya ingin mengajukan permintaan penawaran pasokan.\nProduk: Telur Ayam Negeri Grade A\nKategori usaha: {category}\nNama kontak: {name}\nNama usaha: {business}\nNomor WhatsApp: {whatsapp}\nJumlah kebutuhan: {quantity} {unit}\nLokasi pengiriman: {location}\nFrekuensi pemesanan: {frequency}\nRencana jadwal kirim: {schedule}\nCatatan tambahan: {notes}\nHarga referensi website: {price}\nMohon konfirmasi harga final, ketersediaan stok, ongkos kirim, dan jadwal pengiriman. Terima kasih.';
legacySettingsContent.gradeGuide.eyebrow = 'MENGENAL PRODUK';
legacySettingsContent.gradeGuide.title = 'Telur ayam negeri Grade A';
legacySettingsContent.gradeGuide.description = 'Pasokan untuk kebutuhan produksi bakery dan penjualan kembali. Tanyakan detail ukuran dan kondisi sesuai spesifikasi yang tersedia.';
legacySettingsContent.gradeGuide.dialogTitle = 'Apa arti Grade A?';
legacySettingsContent.gradeGuide.dialogDescription = 'Grade A adalah kategori produk yang ditawarkan Arkarsa, bukan klaim sertifikasi tertentu. Ukuran dan kondisi telur mengikuti spesifikasi pemasok. Tim sales akan mengonfirmasi detail produk sebelum pesanan disepakati.';
legacySettingsContent.gradeGuide.dialogButton = 'Memahami Grade A';
legacySettingsContent.gradeGuide.productLink = 'Lihat detail produk';
legacySettingsContent.products.detailsDescription = 'Grade A adalah kategori produk yang ditawarkan Arkarsa, bukan klaim sertifikasi tertentu. Ukuran dan kondisi telur mengikuti spesifikasi pemasok. Tim sales akan mengonfirmasi detail produk, ketersediaan, dan pengiriman sebelum pesanan disepakati.';
legacySettingsContent.contact.whatsappMessages.hero = 'Halo Tim Arkarsa Nusantara Group, saya ingin menjadwalkan kebutuhan pasokan telur.\nHarga referensi: {price}/kg ({cratePrice}/peti 15 kg).\nJenis usaha: [isi jenis usaha]\nKebutuhan: [isi jumlah kg/peti]\nLokasi pengiriman: [isi kecamatan/kota]\nMohon konfirmasi harga, ketersediaan, dan jadwal. Terima kasih.';
legacySettingsContent.contact.whatsappMessages.quote = 'Halo Tim Arkarsa Nusantara Group, mohon bantu siapkan penawaran pasokan untuk usaha saya.\nHarga referensi: {price}/kg ({cratePrice}/peti 15 kg).\nJenis usaha: [isi jenis usaha]\nJumlah kebutuhan: [isi jumlah kg/peti]\nLokasi pengiriman: [isi kecamatan/kota]\nMohon konfirmasi minimum pemesanan, biaya, ketersediaan, dan jadwal pengiriman. Terima kasih.';
legacySettingsContent.contact.whatsappMessages.mobile = 'Halo Tim Arkarsa Nusantara Group, saya ingin menanyakan pasokan telur untuk usaha.\nKebutuhan: [isi jumlah kg/peti]\nLokasi pengiriman: [isi kecamatan/kota]\nMohon informasi harga dan jadwal yang tersedia. Terima kasih.';
legacySettingsContent.hero.descriptionEnd = ' di Jabodetabek. Tim Arkarsa membantu mengecek jumlah, harga, dan jadwal.';
legacySettingsContent.hero.trustFeatures = ['Peternakan sendiri', 'Sortir setiap hari', 'Timbangan presisi'];
legacySettingsContent.solutions.title = 'Pasokan mengikuti kebutuhan usaha.';
legacySettingsContent.delivery.title = 'Peti 15 kg untuk kebutuhan usaha.';
legacySettingsContent.delivery.description = 'Setiap ikat ditimbang hingga 15 kg dengan timbangan presisi. Biaya dan jadwal kirim Jabodetabek dikonfirmasi berdasarkan jumlah serta alamat tujuan.';
legacySettingsContent.delivery.noteTitle = 'Catatan pengiriman';
legacySettingsContent.products.unitValue = 'Kg atau peti 15 kg';
legacySettingsContent.products.specTwoTitle = 'Dijual per kilogram atau peti';
legacySettingsContent.products.specTwoDescription = 'Sampaikan kebutuhan dalam kilogram atau peti berisi 15 kg.';
legacySettingsContent.aboutPage.photoAlt = 'Pasokan telur ayam untuk usaha';
legacySettingsContent.aboutPage.storyTitle = 'Copy khusus admin yang dipertahankan.';

const mockMediaQuery = async (query, values = []) => {
  if (query.includes('SELECT price_per_kg, price_per_crate, is_stock_ready, content')) {
    return {
      rows: [{
        price_per_kg: 30000,
        price_per_crate: 450000,
        is_stock_ready: true,
        content: legacySettingsContent,
        updated_at: new Date()
      }]
    };
  }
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
pool.query = mockMediaQuery;
pool.runQuery = mockMediaQuery;
const app = require('../server');

const server = app.listen(0, '127.0.0.1', async () => {
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  try {
    for (const [route, expectedText] of [
      ['/', 'ARKARSA NUSANTARA'],
      ['/produk', 'Telur Ayam Negeri'],
      ['/produk', 'data-content="products.detailsDescription"'],
      ['/produk', 'type="datetime-local"'],
      ['/produk', 'ikat (15 kg)'],
      ['/products.js', 'formatDeliverySchedule'],
      ['/produk', 'request-completion-progress'],
      ['/tentang-kami', 'TENTANG ARKARSA NUSANTARA GROUP'],
      ['/tentang-kami', 'data-content="aboutPage.storyTitle"'],
      ['/', 'data-story-chapter="sorting"'],
      ['/', 'id="order-workspace"'],
      ['/', 'id="stock-label"'],
      ['/', 'role="tablist"'],
      ['/', 'id="order-simulator"'],
      ['/', 'value="Usaha distribusi atau retail"'],
      ['/', 'value="Pelanggan individu"'],
      ['/', 'order-location-suggestions'],
      ['/', 'Simpan ikat telur di ruang sejuk, kering, dan bersirkulasi udara baik.'],
      ['/', 'Sampaikan proyeksi kebutuhan mingguan lebih awal'],
      ['/', 'Dalam perdagangan telur, sebutan Grade A umumnya menandai telur konsumsi bermutu tinggi'],
      ['/produk', 'delivery-location-suggestions'],
      ['/produk', 'Untuk menilai mutu telur, pemeriksaan mencakup cangkang dan bagian dalam'],
      ['/site-content.json', 'Harga ikat (15 kg): {cratePrice}'],
      ['/story-workspace.js', 'order-brief-text'],
      ['/story-workspace.js', 'Tanyakan ketersediaan kepada sales'],
      ['/story-workspace.js', 'Jumlah pesanan: ${formattedCrates} ikat (${formattedKg} kg)'],
      ['/story-workspace.js', 'Harga acuan: ${priceSummary}'],
      ['/story-workspace.css', 'white-space: pre-line'],
      ['/story-workspace.js', '/ikat (15 kg)'],
      ['/story-workspace.css', 'prefers-reduced-motion'],
      ['/landing.js', 'menuToggle.addEventListener'],
      ['/story-workspace.js', 'applySiteContent(data.content'],
      ['/products.js', 'new URLSearchParams(window.location.search)'],
      ['/location-autocomplete.js', 'editDistanceWithin'],
      ['/location-autocomplete.css', 'location-suggestion-context'],
      ['/site-media.js', 'loadSiteImage'],
      ['/products.js', 'isValidRequestTemplate'],
      ['/products.js', 'clearRequestMessage, true'],
      ['/about.css', '.about-cover'],
      ['/editorial.css', '--editorial-paper'],
      ['/about.js', 'loadAboutContact'],
    ]) {
      const response = await fetch(`${baseUrl}${route}`);
      assert.equal(response.status, 200, `${route} should return HTTP 200`);
      assert.match(await response.text(), new RegExp(expectedText.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
      assert.match(response.headers.get('content-security-policy') || '', /default-src 'self'/);
    }

    const settingsResponse = await fetch(`${baseUrl}/api/settings`);
    assert.equal(settingsResponse.status, 200, 'settings should return HTTP 200');
    const settings = await settingsResponse.json();
    assert.equal(settings.data.content.products.requestWhatsappTemplate, contentDefaults.products.requestWhatsappTemplate,
      'the previous default WhatsApp template should migrate to the current copy');
    assert.equal(settings.data.content.gradeGuide.dialogDescription, contentDefaults.gradeGuide.dialogDescription,
      'the previous Grade A default should migrate to the current explanation');
    for (const path of ['eyebrow', 'title', 'description', 'dialogTitle', 'dialogButton', 'productLink']) {
      assert.equal(settings.data.content.gradeGuide[path], contentDefaults.gradeGuide[path],
        `the old Grade A section copy should migrate: ${path}`);
    }
    assert.equal(settings.data.content.products.detailsDescription, contentDefaults.products.detailsDescription,
      'the previous product Grade A description should migrate to the current explanation');
    assert.equal(settings.data.content.contact.whatsappMessages.quote, contentDefaults.contact.whatsappMessages.quote,
      'the previous WhatsApp quote using peti terminology should migrate');
    assert.equal(settings.data.content.delivery.title, contentDefaults.delivery.title,
      'the previous delivery title using peti terminology should migrate');
    assert.equal(settings.data.content.products.unitValue, contentDefaults.products.unitValue,
      'the previous product unit using peti terminology should migrate');
    assert.deepEqual(settings.data.content.hero.trustFeatures, contentDefaults.hero.trustFeatures,
      'previous hero feature defaults should migrate');
    assert.equal(settings.data.content.aboutPage.photoAlt, contentDefaults.aboutPage.photoAlt,
      'the previous about image fallback should migrate');
    assert.equal(settings.data.content.aboutPage.storyTitle, 'Copy khusus admin yang dipertahankan.',
      'admin-edited copy should remain unchanged');

    legacySettingsContent.gradeGuide.dialogDescription = 'Telur Grade A adalah klasifikasi internal Arkarsa untuk telur ayam negeri segar hasil panen harian yang lolos sortir fisik dengan cangkang utuh (tidak retak atau bocor), permukaan bersih, serta ukuran dan bobot butir yang seragam. Klasifikasi ini merupakan standar mutu internal pemasok untuk menjaga konsistensi produksi bakery maupun penjualan grosir, bukan klaim sertifikasi lembaga tertentu. Spesifikasi detail akan dikonfirmasi kembali oleh tim sales sebelum pesanan disepakati.';
    const previousGradeResponse = await fetch(`${baseUrl}/api/settings`);
    const previousGradeSettings = await previousGradeResponse.json();
    assert.equal(previousGradeSettings.data.content.gradeGuide.dialogDescription, contentDefaults.gradeGuide.dialogDescription,
      'the intermediate Grade A default should still migrate to the current explanation');

    legacySettingsContent.gradeGuide.description = 'Telur disiapkan untuk kebutuhan bakery, toko kue, grosir, dan agen. Pemeriksaan fisik membantu mitra menerima produk yang sesuai untuk produksi atau penjualan kembali.';
    legacySettingsContent.gradeGuide.dialogTitle = 'Penjelasan Kategori Grade A';
    legacySettingsContent.gradeGuide.dialogDescription = 'Grade A adalah klasifikasi mutu internal Arkarsa, bukan sertifikasi pihak ketiga. Dalam sortir harian, kami memeriksa telur hasil panen harian dengan cangkang utuh tanpa retak atau retak rambut, bersih dari kotoran dan noda, berbentuk oval normal, serta memiliki ketebalan cangkang yang merata. Melalui peneropongan (candling), rongga udara yang dangkal dan kecil menjadi salah satu indikator kesegaran. Kami juga menilai putih telur yang jernih dan kental serta kuning telur yang bulat, utuh, dan berada di tengah. Pemeriksaan ini membantu menjaga konsistensi penggunaan di bakery dan menekan risiko kerusakan selama distribusi. Tim sales akan mengonfirmasi detail spesifikasi sebelum pesanan disepakati.';
    legacySettingsContent.products.detailsDescription = 'Grade A adalah klasifikasi mutu internal Arkarsa, bukan sertifikasi pihak ketiga. Dalam sortir harian, kami memeriksa telur hasil panen harian dengan cangkang utuh tanpa retak atau retak rambut, bersih dari kotoran dan noda, berbentuk oval normal, serta memiliki ketebalan cangkang yang merata. Melalui peneropongan (candling), rongga udara yang dangkal dan kecil menjadi salah satu indikator kesegaran. Kami juga menilai putih telur yang jernih dan kental serta kuning telur yang bulat, utuh, dan berada di tengah. Pemeriksaan ini membantu menjaga konsistensi penggunaan di bakery dan menekan risiko kerusakan selama distribusi. Tim sales mengonfirmasi spesifikasi sebelum pesanan disepakati.';
    const currentGradeResponse = await fetch(`${baseUrl}/api/settings`);
    const currentGradeSettings = await currentGradeResponse.json();
    assert.equal(currentGradeSettings.data.content.gradeGuide.description, contentDefaults.gradeGuide.description,
      'the previous Grade A summary should migrate to the global and Indonesian standards context');
    assert.equal(currentGradeSettings.data.content.gradeGuide.dialogTitle, contentDefaults.gradeGuide.dialogTitle,
      'the previous Grade A title should migrate to the current explanation');
    assert.equal(currentGradeSettings.data.content.gradeGuide.dialogDescription, contentDefaults.gradeGuide.dialogDescription,
      'the previous Grade A explanation should migrate to the current explanation');
    assert.equal(currentGradeSettings.data.content.products.detailsDescription, contentDefaults.products.detailsDescription,
      'the previous product Grade A explanation should migrate to the current explanation');

    legacySettingsContent.gradeGuide.description = 'Grade A tidak memiliki satu definisi yang sama di semua negara. Indonesia memiliki SNI 3926:2023 untuk telur ayam konsumsi, sedangkan USDA Amerika Serikat memakai klasifikasi Grade AA, A, dan B.';
    legacySettingsContent.gradeGuide.dialogTitle = 'Grade A menurut standar negara';
    legacySettingsContent.gradeGuide.dialogDescription = 'Tidak ada satu definisi Grade A yang berlaku seragam di seluruh dunia. Indonesia memiliki SNI 3926:2023 tentang telur ayam konsumsi, sedangkan USDA Amerika Serikat menggunakan klasifikasi Grade AA, A, dan B dengan penilaian mutu serta toleransi lotnya sendiri. Sistem tersebut tidak otomatis setara. Sebutan Grade A Arkarsa adalah klasifikasi mutu internal, bukan sertifikasi atau pernyataan kesesuaian terhadap SNI maupun standar USDA. Dalam sortir harian, kami memeriksa cangkang yang utuh dan bersih, bentuk normal, putih telur yang jernih dan kental, kuning telur yang bulat dan berada di tengah, serta rongga udara dangkal sebagai salah satu indikator kesegaran.';
    legacySettingsContent.products.detailsDescription = 'Tidak ada satu definisi Grade A yang berlaku seragam di seluruh dunia. Indonesia memiliki SNI 3926:2023 tentang telur ayam konsumsi, sedangkan USDA Amerika Serikat menggunakan klasifikasi Grade AA, A, dan B dengan penilaian mutu serta toleransi lotnya sendiri. Sistem tersebut tidak otomatis setara. Sebutan Grade A Arkarsa adalah klasifikasi mutu internal, bukan sertifikasi atau pernyataan kesesuaian terhadap SNI maupun standar USDA. Dalam sortir harian, kami memeriksa cangkang yang utuh dan bersih, bentuk normal, putih telur yang jernih dan kental, kuning telur yang bulat dan berada di tengah, serta rongga udara dangkal sebagai salah satu indikator kesegaran.';
    const priorCountryStandardsResponse = await fetch(`${baseUrl}/api/settings`);
    const priorCountryStandardsSettings = await priorCountryStandardsResponse.json();
    assert.equal(priorCountryStandardsSettings.data.content.gradeGuide.description, contentDefaults.gradeGuide.description,
      'the previous country-standards summary should migrate to the clearer Grade A explanation');
    assert.equal(priorCountryStandardsSettings.data.content.gradeGuide.dialogTitle, contentDefaults.gradeGuide.dialogTitle,
      'the previous Grade A title should migrate to the new general-definition title');
    assert.equal(priorCountryStandardsSettings.data.content.gradeGuide.dialogDescription, contentDefaults.gradeGuide.dialogDescription,
      'the previous country-standards explanation should migrate to the clearer Grade A explanation');
    assert.equal(priorCountryStandardsSettings.data.content.products.detailsDescription, contentDefaults.products.detailsDescription,
      'the repeated product explanation should migrate to the focused product details');

    legacySettingsContent.gradeGuide.dialogDescription = 'Dalam perdagangan telur, sebutan Grade A umumnya menandai telur konsumsi bermutu tinggi. Penilaian melihat cangkang yang bersih dan utuh, lalu kondisi bagian dalam melalui peneropongan (candling): rongga udara yang kecil, putih telur yang jernih dan kental, serta kuning telur yang bulat dan relatif di tengah. Namun, tidak ada satu definisi Grade A yang mengikat semua negara. Di Indonesia, SNI 3926:2023 menjadi standar untuk telur ayam konsumsi, sedangkan USDA di Amerika Serikat menggunakan kelas AA, A, dan B dengan kriteria sendiri. Karena sistem dan batas nilainya berbeda, Grade A Arkarsa adalah klasifikasi internal berdasarkan sortir harian, bukan klaim sertifikasi atau kesesuaian dengan SNI maupun USDA.';
    legacySettingsContent.products.detailsDescription = 'Untuk menilai mutu telur, pemeriksaan mencakup cangkang dan bagian dalam. Cangkang diperiksa kebersihan, keutuhan, serta bentuknya. Peneropongan (candling) membantu menilai rongga udara, putih telur, dan posisi kuning telur. Pada telur bermutu tinggi, ciri yang lazim dicari ialah rongga udara kecil, putih yang jernih dan kental, serta kuning bulat dan relatif di tengah. Kriteria resmi berbeda antarnegara, termasuk acuan SNI 3926:2023 di Indonesia dan kelas USDA di Amerika Serikat. Grade A Arkarsa merupakan klasifikasi internal hasil sortir harian, bukan sertifikasi atau klaim kesesuaian dengan standar tersebut.';
    legacySettingsContent.products.unitValue = 'Kilogram (kg) atau ikat 15 kg';
    const previousDetailedCopyResponse = await fetch(`${baseUrl}/api/settings`);
    const previousDetailedCopySettings = await previousDetailedCopyResponse.json();
    assert.equal(previousDetailedCopySettings.data.content.gradeGuide.dialogDescription, contentDefaults.gradeGuide.dialogDescription,
      'the previous detailed Grade A dialog should migrate to the shorter explanation');
    assert.equal(previousDetailedCopySettings.data.content.products.detailsDescription, contentDefaults.products.detailsDescription,
      'the previous product details should migrate when the country-standards paragraph is removed');
    assert.equal(previousDetailedCopySettings.data.content.products.unitValue, contentDefaults.products.unitValue,
      'the previous product unit label should migrate to the parenthesized weight');

    const [homeHtml, productHtml] = await Promise.all([
      fetch(`${baseUrl}/`).then((response) => response.text()),
      fetch(`${baseUrl}/produk`).then((response) => response.text())
    ]);
    const homeCategoryMarkup = homeHtml.match(/<select id="order-business"[^>]*>([\s\S]*?)<\/select>/)?.[1];
    const productCategoryMarkup = productHtml.match(/<select id="business-category"[^>]*>([\s\S]*?)<\/select>/)?.[1];
    assert.ok(homeCategoryMarkup && productCategoryMarkup, 'homepage and product category selectors should exist');
    const optionValues = (markup) => [...markup.matchAll(/<option value="([^"]+)">([^<]+)<\/option>/g)]
      .map(([, value, label]) => ({ value, label: label.trim() }));
    assert.deepEqual(optionValues(homeCategoryMarkup), optionValues(productCategoryMarkup),
      'homepage categories should match the product request categories');

    const locationsResponse = await fetch(`${baseUrl}/indonesia-locations.json`);
    assert.equal(locationsResponse.status, 200, 'the local Indonesian location index should be available');
    assert.match(locationsResponse.headers.get('content-type') || '', /application\/json/);
    const locationData = await locationsResponse.json();
    assert.equal(locationData.locations.length, 7_799, 'the location index should include all cities/regencies and districts');
    assert.equal(locationData.locations.filter((location) => location.level === 'kecamatan').length, 7_285);
    assert.equal(locationData.locations.filter((location) => location.level === 'kabupaten-kota').length, 514);
    assert.ok(locationData.locations.some((location) =>
      location.name === 'Cilandak' && location.regency === 'Kota Administrasi Jakarta Selatan'));

    for (const asset of [
      '/Artifacts/arkarsa_nusantara_group_logo.jpeg',
      '/Artifacts/arkarsa-wordmark-transparent.png',
      '/Artifacts/image_1.jpg',
      '/Artifacts/image_2.jpg',
      '/Artifacts/image_3.jpg',
      '/Artifacts/image_4.jpg',
      '/Artifacts/image_1-optimized.webp',
      '/Artifacts/image_2-optimized.webp',
      '/Artifacts/image_3-optimized.webp',
      '/Artifacts/image_4-optimized.webp'
    ]) {
      const response = await fetch(`${baseUrl}${asset}`);
      assert.equal(response.status, 200, `${asset} should return HTTP 200`);
      const expectedType = asset.endsWith('.webp') ? /^image\/webp/ : asset.endsWith('.png') ? /^image\/png/ : /^image\/jpeg/;
      assert.match(response.headers.get('content-type') || '', expectedType);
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
