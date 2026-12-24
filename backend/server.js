const path = require('path');
const crypto = require('crypto');
const dotenv = require('dotenv');
const envPath = path.join(__dirname, '.env');
const inheritedPort = process.env.PORT;
const envResult = dotenv.config({ path: envPath });

if (envResult.error && envResult.error.code !== 'ENOENT') {
  throw new Error(`Gagal memuat konfigurasi dari ${envPath}: ${envResult.error.message}`);
}

for (const name of ['DATABASE_URL', 'JWT_SECRET', 'ADMIN_PASSWORD', 'ADMIN_USERNAME']) {
  const value = process.env[name];
  if (!value || !value.trim()) {
    throw new Error(`Konfigurasi ${name} wajib diatur melalui environment atau ${envPath}`);
  }
}
if (inheritedPort) {
  process.env.PORT = inheritedPort;
}

const express = require('express');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');
const pool = require('./db');
const { runQuery } = require('./db');
const contentConfig = require('../frontend/site-content.json');
const contentHistory = require('./content-history.json');
const legacyCorruptedContentPaths = [
  'delivery.title',
  'delivery.minimumLabel',
  'delivery.freeShippingLabel',
  'hero.badge',
  'hero.trustFeatures.0',
  'hero.trustFeatures.1',
  'hero.trustFeatures.2',
  'stock.readyLabel',
  'stock.unavailableLabel',
  'footer.text',
  'contact.heroButton',
  'contact.quoteButton',
  'contact.headerButton',
  'contact.mobileButton',
];
const legacyHomepageCopy = [
  { path: 'seo.pageTitle', value: 'Arkarsa Nusantara Group - Supplier Telur Ayam Negeri Premium Jabodetabek' },
  { path: 'seo.metaDescription', value: 'Pemasok Telur Ayam Negeri Premium B2B untuk Bakery, Toko Kue & Grosir Sembako Jabodetabek. Garansi retur 100%, stok stabil & harga tangan pertama Rp 22.500/kg.' },
  { path: 'hero.titleStart', value: 'Solusi Rantai Pasok Telur Segar, ' },
  { path: 'hero.titleHighlight', value: 'Andal & Tepat Waktu' },
  { path: 'hero.descriptionEnd', value: '. Cangkang bersih, ukuran seragam, dan garansi retur 100%.' },
  { path: 'hero.trustFeatures.1', value: 'Cangkang Kokoh' },
  { path: 'advantages.items.1.title', value: 'Garansi Retur 100%' },
  { path: 'delivery.title', value: 'Pengiriman & Gratis Ongkir' },
  { path: 'delivery.minimumValue', value: '750 kg (50 ikat)' }
];
const legacyDefaultCopy = [
  ['gradeGuide.dialogDescription', 'Dalam perdagangan telur, sebutan Grade A umumnya menandai telur konsumsi bermutu tinggi. Penilaian melihat cangkang yang bersih dan utuh, lalu kondisi bagian dalam melalui peneropongan (candling): rongga udara yang kecil, putih telur yang jernih dan kental, serta kuning telur yang bulat dan relatif di tengah. Namun, tidak ada satu definisi Grade A yang mengikat semua negara. Di Indonesia, SNI 3926:2023 menjadi standar untuk telur ayam konsumsi, sedangkan USDA di Amerika Serikat menggunakan kelas AA, A, dan B dengan kriteria sendiri. Karena sistem dan batas nilainya berbeda, Grade A Arkarsa adalah klasifikasi internal berdasarkan sortir harian, bukan klaim sertifikasi atau kesesuaian dengan SNI maupun USDA.'],
  ['products.detailsDescription', 'Untuk menilai mutu telur, pemeriksaan mencakup cangkang dan bagian dalam. Cangkang diperiksa kebersihan, keutuhan, serta bentuknya. Peneropongan (candling) membantu menilai rongga udara, putih telur, dan posisi kuning telur. Pada telur bermutu tinggi, ciri yang lazim dicari ialah rongga udara kecil, putih yang jernih dan kental, serta kuning bulat dan relatif di tengah. Kriteria resmi berbeda antarnegara, termasuk acuan SNI 3926:2023 di Indonesia dan kelas USDA di Amerika Serikat. Grade A Arkarsa merupakan klasifikasi internal hasil sortir harian, bukan sertifikasi atau klaim kesesuaian dengan standar tersebut.'],
  ['products.unitValue', 'Kilogram (kg) atau ikat 15 kg'],
  ['gradeGuide.description', 'Grade A tidak memiliki satu definisi yang sama di semua negara. Indonesia memiliki SNI 3926:2023 untuk telur ayam konsumsi, sedangkan USDA Amerika Serikat memakai klasifikasi Grade AA, A, dan B.'],
  ['gradeGuide.dialogTitle', 'Grade A menurut standar negara'],
  ['gradeGuide.dialogDescription', 'Tidak ada satu definisi Grade A yang berlaku seragam di seluruh dunia. Indonesia memiliki SNI 3926:2023 tentang telur ayam konsumsi, sedangkan USDA Amerika Serikat menggunakan klasifikasi Grade AA, A, dan B dengan penilaian mutu serta toleransi lotnya sendiri. Sistem tersebut tidak otomatis setara. Sebutan Grade A Arkarsa adalah klasifikasi mutu internal, bukan sertifikasi atau pernyataan kesesuaian terhadap SNI maupun standar USDA. Dalam sortir harian, kami memeriksa cangkang yang utuh dan bersih, bentuk normal, putih telur yang jernih dan kental, kuning telur yang bulat dan berada di tengah, serta rongga udara dangkal sebagai salah satu indikator kesegaran.'],
  ['products.detailsDescription', 'Tidak ada satu definisi Grade A yang berlaku seragam di seluruh dunia. Indonesia memiliki SNI 3926:2023 tentang telur ayam konsumsi, sedangkan USDA Amerika Serikat menggunakan klasifikasi Grade AA, A, dan B dengan penilaian mutu serta toleransi lotnya sendiri. Sistem tersebut tidak otomatis setara. Sebutan Grade A Arkarsa adalah klasifikasi mutu internal, bukan sertifikasi atau pernyataan kesesuaian terhadap SNI maupun standar USDA. Dalam sortir harian, kami memeriksa cangkang yang utuh dan bersih, bentuk normal, putih telur yang jernih dan kental, kuning telur yang bulat dan berada di tengah, serta rongga udara dangkal sebagai salah satu indikator kesegaran.'],
  ['gradeGuide.eyebrow', 'MENGENAL PRODUK'],
  ['gradeGuide.title', 'Telur ayam negeri Grade A'],
  ['gradeGuide.description', 'Pasokan untuk kebutuhan produksi bakery dan penjualan kembali. Tanyakan detail ukuran dan kondisi sesuai spesifikasi yang tersedia.'],
  ['gradeGuide.dialogTitle', 'Apa arti Grade A?'],
  ['gradeGuide.dialogDescription', 'Grade A adalah kategori produk yang ditawarkan Arkarsa, bukan klaim sertifikasi tertentu. Ukuran dan kondisi telur mengikuti spesifikasi pemasok. Tim sales akan mengonfirmasi detail produk sebelum pesanan disepakati.'],
  ['gradeGuide.dialogButton', 'Memahami Grade A'],
  ['gradeGuide.productLink', 'Lihat detail produk'],
  ['products.detailsDescription', 'Grade A adalah kategori produk yang ditawarkan Arkarsa, bukan klaim sertifikasi tertentu. Ukuran dan kondisi telur mengikuti spesifikasi pemasok. Tim sales akan mengonfirmasi detail produk, ketersediaan, dan pengiriman sebelum pesanan disepakati.'],
  ['gradeGuide.description', 'Telur disiapkan untuk kebutuhan bakery, toko kue, grosir, dan agen. Pemeriksaan fisik membantu mitra menerima produk yang sesuai untuk produksi atau penjualan kembali.'],
  ['gradeGuide.dialogTitle', 'Penjelasan Kategori Grade A'],
  ['gradeGuide.dialogDescription', 'Grade A adalah klasifikasi mutu internal Arkarsa, bukan sertifikasi pihak ketiga. Dalam sortir harian, kami memeriksa telur hasil panen harian dengan cangkang utuh tanpa retak atau retak rambut, bersih dari kotoran dan noda, berbentuk oval normal, serta memiliki ketebalan cangkang yang merata. Melalui peneropongan (candling), rongga udara yang dangkal dan kecil menjadi salah satu indikator kesegaran. Kami juga menilai putih telur yang jernih dan kental serta kuning telur yang bulat, utuh, dan berada di tengah. Pemeriksaan ini membantu menjaga konsistensi penggunaan di bakery dan menekan risiko kerusakan selama distribusi. Tim sales akan mengonfirmasi detail spesifikasi sebelum pesanan disepakati.'],
  ['products.detailsDescription', 'Grade A adalah klasifikasi mutu internal Arkarsa, bukan sertifikasi pihak ketiga. Dalam sortir harian, kami memeriksa telur hasil panen harian dengan cangkang utuh tanpa retak atau retak rambut, bersih dari kotoran dan noda, berbentuk oval normal, serta memiliki ketebalan cangkang yang merata. Melalui peneropongan (candling), rongga udara yang dangkal dan kecil menjadi salah satu indikator kesegaran. Kami juga menilai putih telur yang jernih dan kental serta kuning telur yang bulat, utuh, dan berada di tengah. Pemeriksaan ini membantu menjaga konsistensi penggunaan di bakery dan menekan risiko kerusakan selama distribusi. Tim sales mengonfirmasi spesifikasi sebelum pesanan disepakati.'],
  ['products.requestWhatsappTemplate', 'Halo Tim Arkarsa Nusantara Group, saya ingin meminta penawaran pasokan.\nProduk: Telur Ayam Negeri Grade A\nNama kontak: {name}\nNama usaha: {business}\nJumlah kebutuhan: {quantity} {unit}\nLokasi pengiriman: {location}\nRencana jadwal: {schedule}\nCatatan: {notes}\nHarga referensi: {price}\nMohon konfirmasi harga akhir, ketersediaan, dan jadwal pengiriman. Terima kasih.'],
  ['seo.metaDescription', 'Pemasok telur ayam negeri untuk bakery, toko kue, grosir dan agen di Jabodetabek. Pasokan terjadwal, penawaran transparan, dan layanan B2B.'],
  ['seo.openGraphDescription', 'Pasokan telur untuk kebutuhan bisnis Anda. Diskusikan volume, harga, ketersediaan, dan jadwal pengiriman dengan tim sales.'],
  ['seo.businessDescription', 'Distributor dan pemasok telur ayam negeri untuk bakery, toko kue, grosir dan agen di area Jabodetabek.'],
  ['navigation.routinePrompt', 'Kebutuhan pasokan rutin?'],
  ['navigation.routineLink', 'Bicara dengan tim kami'],
  ['navigation.secondaryAction', 'Lihat cara kami bekerja'],
  ['navigation.utilityStockReady', 'Melayani pesanan bisnis di Jabodetabek'],
  ['navigation.partnerLabel', 'MITRA PASOKAN ANDA'],
  ['contact.heroButton', 'Jadwalkan kebutuhan pasokan'],
  ['contact.quoteButton', 'Minta penawaran pasokan'],
  ['contact.mobileButton', 'Hubungi sales via WhatsApp'],
  ['hero.badge', 'MITRA PASOKAN PANGAN B2B - JABODETABEK'],
  ['hero.titleStart', 'Pasokan yang terjaga.'],
  ['hero.titleHighlight', 'Operasional yang lancar.'],
  ['hero.descriptionStart', 'Telur ayam negeri pilihan untuk kebutuhan rutin '],
  ['hero.descriptionMiddle', ' maupun '],
  ['hero.descriptionEnd', '. Kami membantu bisnis Anda mendapatkan kualitas konsisten dengan pengiriman yang dapat direncanakan.'],
  ['hero.operationsLabel', 'STATUS OPERASIONAL'],
  ['hero.operationsUpdateLabel', 'SUPPLY UPDATE'],
  ['hero.priceLabel', 'HARGA REFERENSI'],
  ['hero.priceDisclaimer', 'Harga mengikuti kondisi pasar. Konfirmasi harga dan ketersediaan sebelum pemesanan.'],
  ['proof.eyebrow', 'DIBANGUN UNTUK KEBUTUHAN USAHA'],
  ['proof.title', 'Pasokan bahan baku yang bisa Anda andalkan setiap hari.'],
  ['proof.items.0.title', 'Standar mutu terjaga'],
  ['proof.items.0.description', 'Sortir dan pengecekan rutin'],
  ['proof.items.1.title', 'Skema sesuai volume'],
  ['proof.items.1.description', 'Untuk usaha dan distributor'],
  ['proof.items.2.title', 'Pengiriman regional'],
  ['proof.items.2.description', 'Jabodetabek dan sekitarnya'],
  ['advantages.title', 'Pasokan dirancang untuk usaha yang terus bergerak.'],
  ['advantages.eyebrow', 'KEMAMPUAN OPERASIONAL'],
  ['advantages.lead', 'Dari konsistensi produk hingga koordinasi pengiriman, kami menyederhanakan kebutuhan pasokan harian agar tim Anda bisa fokus melayani pelanggan.'],
  ['advantages.items.0.label', '01 / MUTU'],
  ['advantages.items.0.title', 'Mutu pilihan, sortir harian'],
  ['advantages.items.0.description', 'Telur segar disortir untuk mendapatkan cangkang bersih dan ukuran yang seragam.'],
  ['advantages.items.1.label', '02 / KEAMANAN'],
  ['advantages.items.1.title', 'Penanganan dan garansi'],
  ['advantages.items.1.description', 'Kami membantu menangani laporan produk rusak saat penerimaan sesuai ketentuan yang disepakati.'],
  ['advantages.items.2.label', '03 / JANGKAUAN'],
  ['advantages.items.2.title', 'Jangkauan distribusi'],
  ['advantages.items.2.descriptionStart', 'Pengiriman ke lokasi usaha secara terkoordinasi. '],
  ['advantages.items.2.descriptionHighlight', 'Pilihan ongkir tersedia'],
  ['advantages.items.2.descriptionEnd', ' sesuai volume pesanan dan area layanan.'],
  ['advantages.items.3.label', '04 / NILAI'],
  ['advantages.items.3.title', 'Harga yang mudah direncanakan'],
  ['advantages.items.3.descriptionStart', 'Harga mengikuti pasar harian. '],
  ['advantages.items.3.descriptionEnd', ' untuk membantu menyusun kebutuhan usaha.'],
  ['advantages.items.3.descriptionStart', 'Harga dapat berubah mengikuti pasar. Hubungi tim sales'],
  ['advantages.items.3.descriptionEnd', ' untuk mengecek harga sebelum memesan.'],
  ['proof.items.0.code', 'A1'],
  ['proof.items.1.code', 'B2B'],
  ['proof.items.2.code', 'JKT'],
  ['aboutPage.storyEyebrow', 'PROFIL PERUSAHAAN'],
  ['solutions.title', 'Solusi untuk setiap alur bisnis.'],
  ['solutions.eyebrow', 'KAMI MEMAHAMI PROSES ANDA'],
  ['solutions.lead', 'Rencana suplai yang menyesuaikan karakter produksi, penyimpanan, dan distribusi setiap mitra.'],
  ['solutions.cards.0.summary', 'Pasokan terukur agar standar resep dan ritme produksi Anda tetap terjaga.'],
  ['solutions.cards.1.summary', 'Penanganan dan koordinasi pengiriman untuk menjaga perputaran stok.'],
  ['delivery.title', 'Jadwal jelas. Penerimaan lebih siap.'],
  ['delivery.description', 'Tim kami membantu mencocokkan volume pesanan dan cakupan layanan sebelum jadwal pengiriman disepakati.'],
  ['delivery.minimumValue', 'Diskusikan volume dengan sales'],
  ['delivery.freeShippingValue', 'Jabodetabek dan area sekitar, berdasarkan alamat tujuan.'],
  ['delivery.noteDescription', 'Biaya dan estimasi waktu dikonfirmasi berdasarkan jumlah, alamat, serta jadwal pemesanan.'],
  ['about.title', 'Rantai pasok yang dibangun dari hubungan jangka panjang.'],
  ['about.description', 'Kami bekerja bersama pelaku usaha pangan untuk menjaga ketersediaan bahan baku dengan komunikasi yang jelas dan layanan yang dapat diandalkan.'],
  ['contactSection.title', 'Mari rencanakan pasokan berikutnya.'],
  ['contactSection.description', 'Sampaikan jenis usaha, volume, dan lokasi Anda. Tim sales kami akan membantu menyiapkan informasi yang sesuai.'],
  ['products.lead', 'Pasokan telur untuk bakery, toko kue, grosir, dan usaha pangan yang membutuhkan komunikasi harga dan jadwal secara langsung.'],
  ['products.priceNote', 'Harga dan ketersediaan mengikuti konfirmasi tim sales sebelum pesanan disepakati.'],
  ['products.detailsTitle', 'Informasi produk untuk kebutuhan usaha.'],
  ['products.detailsDescription', 'Telur ayam negeri Grade A untuk kebutuhan produksi dan distribusi. Ketersediaan, kondisi produk, serta pengiriman dibahas bersama tim sales sebelum pesanan disepakati.'],
  ['products.specOneTitle', 'Pemeriksaan sebelum pasokan'],
  ['products.specOneDescription', 'Kondisi produk diperiksa sebelum pasokan disiapkan.'],
  ['products.specTwoTitle', 'Pilihan satuan'],
  ['products.specTwoDescription', 'Ajukan kebutuhan dalam kilogram atau ikat 15 kg.'],
  ['products.specThreeTitle', 'Pengiriman terkoordinasi'],
  ['products.specThreeDescription', 'Jadwal dan cakupan dikonfirmasi berdasarkan lokasi serta volume.'],
  ['products.requestTitle', 'Ceritakan kebutuhan pasokan Anda.'],
  ['products.requestDescription', 'Isi ringkasan berikut. Pesan permintaan akan dibuka di WhatsApp untuk dikirim ke tim sales.'],
  ['products.requestPrivacy', 'Isian ini hanya disusun menjadi pesan WhatsApp. Website tidak menyimpan permintaan ini.'],
  ['aboutPage.title', 'Rantai pasok yang dibangun dari'],
  ['aboutPage.titleHighlight', 'hubungan jangka panjang.'],
  ['aboutPage.coverDescription', 'Kami membantu bisnis pangan merencanakan pasokan telur dengan komunikasi yang jelas, kebutuhan yang terukur, dan pengiriman yang dikoordinasikan.'],
  ['aboutPage.storyTitle', 'Pasokan harian perlu komunikasi yang bisa diandalkan.'],
  ['aboutPage.storyParagraphOne', 'Arkarsa Nusantara Group melayani kebutuhan telur ayam negeri untuk pelaku usaha pangan. Kami memahami jenis usaha dan volume yang dibutuhkan, kemudian membantu mengonfirmasi harga, ketersediaan, serta pilihan pengiriman.'],
  ['aboutPage.storyParagraphTwo', 'Melalui komunikasi langsung dengan tim sales, mitra dapat membahas kebutuhan pasokan berdasarkan ritme operasional mereka.'],
  ['aboutPage.methodTitle', 'Dari kebutuhan hingga jadwal pasokan.'],
  ['aboutPage.methodDescription', 'Setiap permintaan dibahas berdasarkan volume, lokasi, dan waktu yang dibutuhkan usaha Anda.'],
  ['aboutPage.stepOneTitle', 'Pahami kebutuhan'],
  ['aboutPage.stepOneDescription', 'Ceritakan jenis usaha, jumlah telur, satuan, dan lokasi pengiriman.'],
  ['aboutPage.stepTwoTitle', 'Konfirmasi penawaran'],
  ['aboutPage.stepTwoDescription', 'Tim sales membantu memeriksa harga terbaru, ketersediaan, dan minimum pemesanan.'],
  ['aboutPage.stepThreeTitle', 'Koordinasikan pengiriman'],
  ['aboutPage.stepThreeDescription', 'Lokasi dan jadwal dibicarakan sebelum pasokan disepakati.'],
  ['aboutPage.principlesTitle', 'Kerja sama yang jelas di setiap tahap.'],
  ['aboutPage.principleOneTitle', 'Komunikasi langsung'],
  ['aboutPage.principleOneDescription', 'Diskusikan kebutuhan dan pertanyaan pasokan bersama tim sales.'],
  ['aboutPage.principleTwoTitle', 'Informasi terkonfirmasi'],
  ['aboutPage.principleTwoDescription', 'Harga dan stok dikonfirmasi sebelum pesanan disepakati.'],
  ['aboutPage.principleThreeTitle', 'Perencanaan bersama'],
  ['aboutPage.principleThreeDescription', 'Volume dan pengiriman dikoordinasikan sesuai kebutuhan serta area layanan.'],
  ['aboutPage.contactTitle', 'Butuh mitra pasokan untuk usaha Anda?'],
  ['aboutPage.contactDescription', 'Sampaikan kebutuhan awal Anda. Tim sales akan membantu membahas harga, stok, dan cakupan pengiriman.'],
  ['seo.businessDescription', 'Pemasok telur ayam negeri untuk bakery, toko kue, grosir, dan agen di Jabodetabek.'],
  ['about.title', 'Pasokan telur untuk kebutuhan usaha.'],
  ['about.description', 'Arkarsa memasok telur ayam negeri untuk bakery, toko kue, grosir, dan agen di Jabodetabek. Hubungi tim sales untuk mengecek harga dan ketersediaan.'],
  ['products.lead', 'Telur ayam negeri Grade A untuk bakery, toko kue, grosir, dan agen. Tanyakan harga serta ketersediaan sesuai jumlah dan lokasi usaha Anda.'],
  ['products.detailsDescription', 'Produk ini ditujukan untuk kebutuhan produksi maupun penjualan kembali. Tanyakan kondisi dan ketersediaan sebelum menentukan jumlah pesanan.'],
  ['aboutPage.title', 'Pemasok telur untuk'],
  ['aboutPage.titleHighlight', 'usaha di Jabodetabek.'],
  ['aboutPage.coverDescription', 'Arkarsa memasok telur ayam negeri untuk bakery, toko kue, grosir, dan agen. Tim sales membantu mengecek harga, ketersediaan, dan pengiriman.'],
  ['aboutPage.storyTitle', 'Kami melayani pasokan telur untuk pelaku usaha.'],
  ['aboutPage.storyParagraphOne', 'Arkarsa Nusantara Group berbasis di Bekasi dan melayani kebutuhan telur ayam negeri di Jabodetabek. Mitra kami mencakup bakery, toko kue, grosir, dan agen.'],
  ['aboutPage.storyParagraphTwo', 'Untuk setiap permintaan, tim sales membantu mengecek harga, stok, jumlah, dan alamat pengiriman.'],
  ['seo.pageTitle', 'Arkarsa Nusantara Group | Pasokan Telur Ayam Negeri B2B Jabodetabek'],
  ['seo.metaDescription', 'Distributor B2B telur ayam negeri Grade A dari peternakan sendiri untuk bakery, toko kue, grosir, dan agen di Jabodetabek. Konfirmasi harga harian, stok, dan jadwal pengiriman bersama tim Arkarsa.'],
  ['seo.openGraphTitle', 'Arkarsa Nusantara Group | Pasokan Telur Ayam Negeri B2B'],
  ['seo.openGraphDescription', 'Pasokan telur ayam negeri harian dalam satuan kg atau ikat 15 kg untuk mitra usaha di Jabodetabek. Hubungi tim sales untuk cek harga terbaru dan jadwal kirim.'],
  ['seo.businessDescription', 'Distributor B2B telur ayam negeri Grade A dari peternakan sendiri untuk kebutuhan produksi bakery, toko kue, grosir sembako, dan agen telur di Jabodetabek.'],
  ['navigation.routinePrompt', 'Butuh jadwal pasokan rutin?'],
  ['navigation.routineLink', 'Konsultasi dengan sales'],
  ['navigation.secondaryAction', 'Lihat spesifikasi produk'],
  ['navigation.utilityStockReady', 'Pasokan harian tersedia untuk pengiriman wilayah Jabodetabek'],
  ['navigation.utilityStockCheck', 'Konfirmasi ketersediaan stok harian bersama tim sales'],
  ['contact.whatsappMessages.header', 'Halo Tim Arkarsa Nusantara Group, saya ingin mendiskusikan kebutuhan pasokan telur ayam negeri untuk usaha saya. Mohon informasi harga harian terbaru, ketersediaan stok, dan opsi jadwal pengiriman ke lokasi kami. Terima kasih.'],
  ['contact.whatsappMessages.hero', 'Halo Tim Arkarsa Nusantara Group, saya ingin menjadwalkan pasokan telur untuk usaha saya.\nHarga referensi saat ini: {price}/kg ({cratePrice}/ikat 15 kg).\nJenis usaha: [isi jenis usaha]\nKebutuhan volume: [isi jumlah kg/ikat]\nLokasi pengiriman: [isi kecamatan/kota]\nMohon konfirmasi harga final, ketersediaan stok, dan jadwal kirim. Terima kasih.'],
  ['contact.whatsappMessages.quote', 'Halo Tim Arkarsa Nusantara Group, mohon bantu siapkan penawaran pasokan telur untuk usaha saya.\nHarga referensi saat ini: {price}/kg ({cratePrice}/ikat 15 kg).\nJenis usaha: [isi jenis usaha]\nJumlah kebutuhan: [isi jumlah kg/ikat]\nLokasi pengiriman: [isi kecamatan/kota]\nMohon informasi ketentuan minimum pemesanan, ongkos kirim, ketersediaan stok, dan jadwal pengiriman terdekat. Terima kasih.'],
  ['contact.whatsappMessages.mobile', 'Halo Tim Arkarsa Nusantara Group, saya ingin menanyakan harga dan ketersediaan pasokan telur untuk usaha saya.\nKebutuhan volume: [isi jumlah kg/ikat]\nLokasi pengiriman: [isi kecamatan/kota]\nTerima kasih.'],
  ['stock.readyLabel', 'STOK SIAP DIJADWALKAN'],
  ['stock.unavailableLabel', 'KETERSEDIAAN DIKONFIRMASI SALES'],
  ['hero.descriptionStart', 'Distribusi telur ayam negeri Grade A dengan sortir harian dan timbangan ikat 15 kg untuk '],
  ['hero.descriptionEnd', ' di seluruh Jabodetabek. Tim sales kami mengonfirmasi harga harian, ketersediaan stok, dan jadwal pengiriman langsung ke lokasi usaha Anda.'],
  ['hero.operationsUpdateLabel', 'Pembaruan harga & stok'],
  ['hero.crateUnit', 'Harga per ikat (15 kg)'],
  ['hero.priceDisclaimer', 'Harga mengikuti pergerakan pasar harian dan dapat berubah sewaktu-waktu. Konfirmasikan harga final dan ketersediaan stok bersama tim sales sebelum pemesanan.'],
  ['hero.trustFeatures.0', 'Langsung dari peternakan sendiri'],
  ['hero.trustFeatures.1', 'Sortir fisik cangkang setiap hari'],
  ['hero.trustFeatures.2', 'Timbangan presisi per ikat 15 kg'],
  ['gradeGuide.description', 'Dipilih untuk kebutuhan adonan bakery yang menuntut konsistensi takaran maupun penjualan kembali di tingkat agen dan grosir. Setiap pengiriman disortir agar kondisi cangkang tetap utuh hingga tiba di lokasi.'],
  ['gradeGuide.dialogDescription', 'Telur Grade A adalah klasifikasi internal Arkarsa untuk telur ayam negeri segar hasil panen harian yang lolos sortir fisik dengan cangkang utuh (tidak retak atau bocor), permukaan bersih, serta ukuran dan bobot butir yang seragam. Klasifikasi ini merupakan standar mutu internal pemasok untuk menjaga konsistensi produksi bakery maupun penjualan grosir, bukan klaim sertifikasi lembaga tertentu. Spesifikasi detail akan dikonfirmasi kembali oleh tim sales sebelum pesanan disepakati.'],
  ['advantages.eyebrow', 'STANDAR OPERASIONAL'],
  ['advantages.title', 'Alur pasokan terukur untuk menjaga kelancaran operasional usaha Anda.'],
  ['advantages.lead', 'Kami menjaga proses pengadaan B2B tetap transparan mulai dari pengecekan kondisi barang di gudang hingga konfirmasi biaya dan waktu tiba di tempat Anda.'],
  ['advantages.items.0.title', 'Sortir sebelum pengemasan'],
  ['advantages.items.0.description', 'Setiap batch melewati pemeriksaan keutuhan cangkang dan kebersihan sebelum ditimbang.'],
  ['advantages.items.1.title', 'Volume fleksibel sesuai skala'],
  ['advantages.items.1.description', 'Pengadaan dapat disesuaikan dari kebutuhan produksi harian hingga pasokan rutin mingguan.'],
  ['advantages.items.2.title', 'Distribusi wilayah Jabodetabek'],
  ['advantages.items.2.description', 'Rute pengiriman mencakup Jakarta, Bogor, Depok, Tangerang, dan Bekasi sesuai alamat titik bongkar.'],
  ['advantages.items.3.title', 'Konfirmasi harga pasar aktual'],
  ['advantages.items.3.descriptionStart', 'Harga telur bergerak dinamis mengikuti kondisi pasar harian.'],
  ['advantages.items.3.descriptionEnd', 'Tim sales memberikan rincian harga resmi per kilogram maupun per ikat sebelum Anda mengunci pesanan.'],
  ['solutions.title', 'Skema pasokan yang menyesuaikan ritme bisnis Anda.'],
  ['solutions.eyebrow', 'SEGMEN MITRA USAHA'],
  ['solutions.lead', 'Dapur produksi bakery dan jaringan distribusi grosir memiliki prioritas pengadaan yang berbeda. Kami menyesuaikan satuan, frekuensi, dan jam pengiriman dengan alur kerja masing-masing.'],
  ['solutions.cards.0.title', 'Bakery, pastry, kafe & dapur produksi'],
  ['solutions.cards.0.summary', 'Mendukung konsistensi bahan baku adonan dengan keseragaman ukuran butir dan jadwal kedatangan yang selaras dengan jam persiapan dapur.'],
  ['solutions.cards.0.points.0.lead', 'Takaran terukur:'],
  ['solutions.cards.0.points.0.text', ' memudahkan perhitungan rasio bahan baku untuk produksi harian maupun musiman.'],
  ['solutions.cards.0.points.1.lead', 'Sinkronisasi jam terima:'],
  ['solutions.cards.0.points.1.text', ' waktu pengiriman dikoordinasikan agar tidak mengganggu jadwal operasional dapur.'],
  ['solutions.cards.0.points.2.lead', 'Kontrak jadwal rutin:'],
  ['solutions.cards.0.points.2.text', ' atur frekuensi pengiriman mingguan agar stok bahan baku selalu aman.'],
  ['solutions.cards.1.title', 'Grosir sembako, agen telur & ritel'],
  ['solutions.cards.1.summary', 'Menyediakan pasokan dalam kemasan ikat standar 15 kg yang praktis untuk bongkar muat, penataan stok gudang, serta distribusi ulang ke pelanggan akhir.'],
  ['solutions.cards.1.points.0.lead', 'Kemasan ikat 15 kg:'],
  ['solutions.cards.1.points.0.text', ' mempercepat proses penghitungan fisik dan serah terima di toko maupun gudang.'],
  ['solutions.cards.1.points.1.lead', 'Penyesuaian volume:'],
  ['solutions.cards.1.points.1.text', ' kapasitas pemesanan dapat ditingkatkan mengikuti perputaran penjualan di lokasi Anda.'],
  ['solutions.cards.1.points.2.lead', 'Penawaran kompetitif:'],
  ['solutions.cards.1.points.2.text', ' struktur harga disesuaikan dengan total pengambilan dan rute pengiriman wilayah.'],
  ['delivery.title', 'Kemasan ikat 15 kg untuk efisiensi bongkar muat usaha.'],
  ['delivery.description', 'Setiap ikat diisi dan ditimbang presisi hingga 15 kg menggunakan timbangan terkalibrasi untuk mempermudah pengecekan saat serah terima. Pengiriman mencakup seluruh area Jabodetabek dengan penjadwalan yang disesuaikan rute armada.'],
  ['delivery.minimumValue', 'Disesuaikan dengan rute dan lokasi tujuan (konfirmasi via sales)'],
  ['delivery.freeShippingValue', 'Seluruh Jabodetabek, biaya dihitung berdasarkan volume dan alamat bongkar.'],
  ['delivery.noteDescription', 'Estimasi jam tiba dan rincian biaya pengiriman akan dikonfirmasi secara tertulis oleh tim sales setelah detail jumlah ikat dan alamat lengkap diterima.'],
  ['about.title', 'Mitra distribusi telur ayam negeri dari hulu peternakan ke pelaku usaha.'],
  ['about.description', 'Berbasis di Bekasi, Arkarsa Nusantara Group mengelola pasokan telur ayam negeri langsung dari peternakan sendiri untuk melayani bakery, toko kue, grosir, dan agen di Jabodetabek dengan proses komunikasi yang ringkas dan terukur.'],
  ['about.link', 'Pelajari profil perusahaan'],
  ['about.pointOne', 'Pasokan langsung dari peternakan dengan penyortiran harian.'],
  ['about.pointTwo', 'Konfirmasi harga, stok, dan jadwal kirim secara transparan sebelum transaksi.'],
  ['contactSection.title', 'Rencanakan kebutuhan pasokan telur usaha Anda bersama tim kami.'],
  ['contactSection.description', 'Kirimkan perkiraan jumlah kebutuhan dalam kg atau ikat beserta kecamatan tujuan pengiriman. Tim sales kami akan merespons dengan informasi harga terbaru, status stok, dan opsi jadwal kirim.'],
  ['contactSection.supportNote', 'Seluruh harga, ketersediaan stok, dan jadwal pengiriman dikonfirmasi langsung oleh tim sales.'],
  ['footer.text', '© 2026 Arkarsa Nusantara Group. Distributor B2B telur ayam negeri dari peternakan sendiri untuk wilayah Jabodetabek.'],
  ['products.lead', 'Telur ayam negeri segar hasil panen dan sortir harian dari peternakan Arkarsa. Dirancang untuk memenuhi standar produksi bakery, kuliner, maupun distribusi grosir di wilayah Jabodetabek.'],
  ['products.unitValue', 'Kilogram (kg) atau ikat standar 15 kg'],
  ['products.priceNote', 'Harga di atas merupakan referensi harian. Silakan konfirmasi harga final dan ketersediaan stok kepada tim sales sebelum membuat pesanan.'],
  ['products.detailsTitle', 'Standar penyortiran dan pengemasan untuk kebutuhan komersial.'],
  ['products.detailsDescription', 'Grade A merupakan kategori kualitas internal Arkarsa untuk memastikan telur memiliki cangkang utuh, bersih, dan ukuran yang proporsional untuk kebutuhan usaha, bukan klaim sertifikasi eksternal. Setiap pesanan disiapkan setelah spesifikasi, harga, dan jadwal pengiriman disepakati bersama tim sales.'],
  ['products.specOneTitle', 'Sortir fisik & visual harian'],
  ['products.specOneDescription', 'Telur diperiksa sebelum pengemasan untuk memisahkan butir yang retak atau tidak memenuhi standar tampilan komersial.'],
  ['products.specTwoTitle', 'Kemasan ikat presisi 15 kg'],
  ['products.specTwoDescription', 'Penimbangan dilakukan secara akurat per ikat 15 kg agar memudahkan penghitungan berat bersih saat barang tiba di lokasi Anda.'],
  ['products.specThreeDescription', 'Pengiriman diatur mengikuti kapasitas armada dan akses bongkar muat di alamat usaha Anda di Jakarta, Bogor, Depok, Tangerang, maupun Bekasi.'],
  ['products.requestTitle', 'Kirim rincian kebutuhan pasokan Anda.'],
  ['products.requestDescription', 'Lengkapi data kebutuhan di bawah ini. Sistem akan menyusun format pesan WhatsApp terstruktur agar tim sales dapat langsung mengecek harga dan jadwal pengiriman.'],
  ['products.requestPrivacy', 'Data yang Anda masukkan tidak disimpan di server website dan hanya digunakan untuk membuat draf pesan WhatsApp ke tim sales Arkarsa.'],
  ['products.requestWhatsappTemplate', 'Halo Tim Arkarsa Nusantara Group, saya ingin mengajukan permintaan penawaran pasokan.\nProduk: Telur Ayam Negeri Grade A\nKategori usaha: {category}\nNama kontak: {name}\nNama usaha: {business}\nNomor WhatsApp: {whatsapp}\nJumlah kebutuhan: {quantity} {unit}\nLokasi pengiriman: {location}\nFrekuensi pemesanan: {frequency}\nRencana jadwal kirim: {schedule}\nCatatan tambahan: {notes}\nHarga referensi website: {price}\nMohon konfirmasi harga final, ketersediaan stok, ongkos kirim, dan jadwal pengiriman. Terima kasih.'],
  ['aboutPage.title', 'Mitra distribusi telur ayam negeri untuk'],
  ['aboutPage.titleHighlight', 'pelaku usaha B2B di Jabodetabek.'],
  ['aboutPage.coverDescription', 'Berbasis di Bekasi, Arkarsa Nusantara Group menghubungkan hasil panen peternakan sendiri langsung ke dapur produksi bakery, toko kue, grosir sembako, dan agen telur di Jabodetabek dengan standar penyortiran harian dan komunikasi pesanan yang transparan.'],
  ['aboutPage.storyTitle', 'Fokus pada kepastian pasokan harian dari peternakan sendiri.'],
  ['aboutPage.storyParagraphOne', 'Arkarsa Nusantara Group beroperasi sebagai distributor B2B telur ayam negeri yang berbasis di Bekasi. Dengan mengelola pasokan langsung dari peternakan sendiri, kami menjaga alur penyortiran harian dan kesegaran produk sebelum didistribusikan ke berbagai mitra usaha di Jakarta, Bogor, Depok, Tangerang, dan Bekasi.'],
  ['aboutPage.storyParagraphTwo', 'Kami memahami bahwa kelancaran operasional bakery maupun perputaran stok agen bergantung pada kejelasan mutu, ketepatan timbangan ikat 15 kg, serta kepastian waktu tiba. Oleh karena itu, setiap rincian harga, kondisi stok, dan jadwal pengiriman selalu dikonfirmasi secara terbuka bersama tim sales sebelum transaksi disepakati.'],
  ['aboutPage.methodTitle', 'Tiga tahapan pengadaan pasokan yang ringkas.'],
  ['aboutPage.methodDescription', 'Tanpa proses birokrasi yang rumit. Cukup sampaikan parameter kebutuhan usaha Anda agar tim kami dapat menyiapkan rincian penawaran yang sesuai.'],
  ['aboutPage.stepOneTitle', 'Sampaikan rincian kebutuhan'],
  ['aboutPage.stepOneDescription', 'Informasikan kategori usaha, perkiraan volume dalam kg atau ikat 15 kg, frekuensi pengambilan, serta alamat kecamatan pengiriman.'],
  ['aboutPage.stepTwoTitle', 'Konfirmasi harga & ketersediaan'],
  ['aboutPage.stepTwoDescription', 'Tim sales memeriksa alokasi stok harian dan menghitung penawaran harga aktual beserta estimasi ongkos kirim ke lokasi Anda.'],
  ['aboutPage.stepThreeTitle', 'Kesepakatan jadwal & pengiriman'],
  ['aboutPage.stepThreeDescription', 'Setelah harga dan waktu penerimaan disetujui bersama, pesanan disortir, ditimbang, dan dijadwalkan untuk dikirim ke titik bongkar.'],
  ['aboutPage.principlesTitle', 'Tiga hal yang selalu dipastikan sebelum pesanan dikunci.'],
  ['aboutPage.principleOneTitle', 'Validasi harga & stok harian'],
  ['aboutPage.principleOneDescription', 'Mengingat harga telur mengikuti dinamika pasar, tim sales selalu mengonfirmasi harga terbaru dan ketersediaan kuota sebelum pembayaran atau pengiriman dilakukan.'],
  ['aboutPage.principleTwoTitle', 'Kejelasan titik bongkar & ongkir'],
  ['aboutPage.principleTwoDescription', 'Cakupan rute dan biaya pengiriman dihitung secara proporsional berdasarkan total berat pesanan serta jarak alamat tujuan di Jabodetabek.'],
  ['aboutPage.principleThreeTitle', 'Sinkronisasi waktu serah terima'],
  ['aboutPage.principleThreeDescription', 'Jadwal kedatangan armada disepakati di awal agar proses penurunan barang dan pengecekan fisik berjalan lancar di lokasi usaha Anda.'],
  ['aboutPage.contactTitle', 'Siap mendiskusikan kebutuhan pasokan telur usaha Anda?'],
  ['aboutPage.contactDescription', 'Hubungi tim sales kami dengan menyertakan perkiraan volume dan lokasi usaha. Kami siap membantu menyusun jadwal pasokan yang paling sesuai dengan ritme operasional Anda.'],
  ['contact.whatsappMessages.hero', 'Halo Tim Arkarsa Nusantara Group, saya ingin menjadwalkan kebutuhan pasokan telur.\nHarga referensi: {price}/kg ({cratePrice}/peti 15 kg).\nJenis usaha: [isi jenis usaha]\nKebutuhan: [isi jumlah kg/peti]\nLokasi pengiriman: [isi kecamatan/kota]\nMohon konfirmasi harga, ketersediaan, dan jadwal. Terima kasih.'],
  ['contact.whatsappMessages.quote', 'Halo Tim Arkarsa Nusantara Group, mohon bantu siapkan penawaran pasokan untuk usaha saya.\nHarga referensi: {price}/kg ({cratePrice}/peti 15 kg).\nJenis usaha: [isi jenis usaha]\nJumlah kebutuhan: [isi jumlah kg/peti]\nLokasi pengiriman: [isi kecamatan/kota]\nMohon konfirmasi minimum pemesanan, biaya, ketersediaan, dan jadwal pengiriman. Terima kasih.'],
  ['contact.whatsappMessages.mobile', 'Halo Tim Arkarsa Nusantara Group, saya ingin menanyakan pasokan telur untuk usaha.\nKebutuhan: [isi jumlah kg/peti]\nLokasi pengiriman: [isi kecamatan/kota]\nMohon informasi harga dan jadwal yang tersedia. Terima kasih.'],
  ['hero.descriptionEnd', ' di Jabodetabek. Tim Arkarsa membantu mengecek jumlah, harga, dan jadwal.'],
  ['hero.operationsUpdateLabel', 'Pembaruan pasokan'],
  ['hero.photoAlt', 'Telur ayam negeri untuk kebutuhan usaha.'],
  ['hero.priceLabel', 'Harga per kilogram'],
  ['hero.crateUnit', 'Harga ikat 15 kg'],
  ['hero.trustFeatures.0', 'Peternakan sendiri'],
  ['hero.trustFeatures.1', 'Sortir setiap hari'],
  ['hero.trustFeatures.2', 'Timbangan presisi'],
  ['solutions.title', 'Pasokan mengikuti kebutuhan usaha.'],
  ['solutions.cards.0.title', 'Bakery, pastry & toko kue'],
  ['solutions.cards.0.summary', 'Ceritakan jumlah dan ritme produksi. Tim sales akan membantu mengonfirmasi pasokan dan waktu penerimaan.'],
  ['solutions.cards.0.points.0.text', ' sampaikan jumlah untuk kegiatan usaha.'],
  ['solutions.cards.1.title', 'Grosir sembako & agen telur'],
  ['solutions.cards.1.summary', 'Sampaikan perkiraan volume dan lokasi usaha untuk membahas harga serta jadwal pengiriman.'],
  ['solutions.cards.1.points.1.text', ' sampaikan jadwal pengadaan.'],
  ['delivery.title', 'Peti 15 kg untuk kebutuhan usaha.'],
  ['delivery.description', 'Setiap ikat ditimbang hingga 15 kg dengan timbangan presisi. Biaya dan jadwal kirim Jabodetabek dikonfirmasi berdasarkan jumlah serta alamat tujuan.'],
  ['delivery.noteTitle', 'Catatan pengiriman'],
  ['products.unitValue', 'Kg atau peti 15 kg'],
  ['products.specTwoTitle', 'Dijual per kilogram atau peti'],
  ['products.specTwoDescription', 'Sampaikan kebutuhan dalam kilogram atau peti berisi 15 kg.'],
  ['aboutPage.photoAlt', 'Pasokan telur ayam untuk usaha']
];

const app = express();
app.disable('x-powered-by');
const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET;
const ADMIN_USERNAME = process.env.ADMIN_USERNAME;
const ADMIN_PATH = process.env.ADMIN_PATH || '/admin.html';
const IS_PRODUCTION = process.env.NODE_ENV === 'production';
const projectRoot = path.resolve(__dirname, '..');
const frontendRoot = path.join(projectRoot, 'frontend');

if (ADMIN_PATH !== '/admin.html' && !/^\/[a-zA-Z0-9_-]+(?:\/[a-zA-Z0-9_-]+)*$/.test(ADMIN_PATH)) {
  throw new Error('ADMIN_PATH harus berupa path URL, misalnya /admin.html atau /panel-internal-acak');
}
if (IS_PRODUCTION && !process.env.ADMIN_PATH) {
  throw new Error('ADMIN_PATH wajib diatur di production agar route admin tidak memakai alamat default.');
}
if (IS_PRODUCTION && JWT_SECRET.length < 32) {
  throw new Error('JWT_SECRET harus memiliki minimal 32 karakter di production.');
}
if (IS_PRODUCTION && process.env.ADMIN_PASSWORD.length < 16) {
  throw new Error('ADMIN_PASSWORD harus memiliki minimal 16 karakter di production.');
}

function matchesContentSchema(value, template) {
  if (typeof template === 'string') {
    return typeof value === 'string' && value.length <= 2000 && !value.includes('\0');
  }

  if (Array.isArray(template)) {
    return Array.isArray(value) &&
      value.length === template.length &&
      template.every((item, index) => matchesContentSchema(value[index], item));
  }

  if (template && typeof template === 'object') {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
    const expectedKeys = Object.keys(template).sort();
    const actualKeys = Object.keys(value).sort();
    return expectedKeys.length === actualKeys.length &&
      expectedKeys.every((key, index) =>
        key === actualKeys[index] && matchesContentSchema(value[key], template[key])
      );
  }

  return false;
}

function migrateContent(savedContent) {
  function merge(defaultValue, savedValue) {
    if (typeof defaultValue === 'string') {
      return typeof savedValue === 'string' ? savedValue : defaultValue;
    }

    if (Array.isArray(defaultValue)) {
      return defaultValue.map((value, index) => merge(value, Array.isArray(savedValue) ? savedValue[index] : undefined));
    }

    return Object.fromEntries(
      Object.entries(defaultValue).map(([key, value]) => [
        key,
        merge(value, savedValue && typeof savedValue === 'object' ? savedValue[key] : undefined)
      ])
    );
  }

  const migrated = merge(contentConfig.defaults, savedContent);
  if (savedContent && typeof savedContent === 'object') {
    for (const { path: contentPath, value: oldValue } of legacyHomepageCopy) {
      const pathParts = contentPath.split('.');
      const savedValue = pathParts.reduce((current, key) => current && current[key], savedContent);
      if (savedValue === oldValue) {
        const parent = pathParts.slice(0, -1).reduce((current, key) => current[key], migrated);
        parent[pathParts[pathParts.length - 1]] = pathParts.reduce(
          (current, key) => current[key],
          contentConfig.defaults
        );
      }
    }

    for (const [contentPath, oldValue] of legacyDefaultCopy) {
      const pathParts = contentPath.split('.');
      const savedValue = pathParts.reduce((current, key) => current && current[key], savedContent);
      if (savedValue === oldValue) {
        const parent = pathParts.slice(0, -1).reduce((current, key) => current[key], migrated);
        parent[pathParts[pathParts.length - 1]] = pathParts.reduce(
          (current, key) => current[key],
          contentConfig.defaults
        );
      }
    }

    const legacyDeliveryCopy = [
      {
        path: 'seo.openGraphDescription',
        oldValue: 'Suplai telur segar Grade A langsung dari kandang. Harga penetrasi {price}/kg. Garansi retur 100% & Bebas Ongkir radius 5 km.'
      },
      {
        path: 'contact.whatsappMessages.quote',
        oldValue: 'Halo Tim Sales Arkarsa Nusantara Group, mohon bantu siapkan penawaran harga resmi untuk kebutuhan usaha saya.\nHarga referensi: {price}/kg ({cratePrice}/ikat 15 kg).\nJumlah kebutuhan: [isi jumlah kg/ikat]\nLokasi pengiriman: [isi kecamatan/kota]\nMohon sertakan MOQ, ongkos kirim, dan estimasi pengiriman. Terima kasih.'
      },
      {
        path: 'hero.trustFeatures.2',
        oldValue: 'Bebas Ongkir 5 Km'
      },
      {
        path: 'advantages.items.2.descriptionEnd',
        oldValue: ' khusus radius 5 km (Jatiasih & sekitarnya).'
      }
    ];
    for (const { path: contentPath, oldValue } of legacyDeliveryCopy) {
      const pathParts = contentPath.split('.');
      const savedValue = pathParts.reduce((value, key) => value && value[key], savedContent);
      if (savedValue === oldValue) {
        const parentPath = pathParts.slice(0, -1);
        const parent = parentPath.reduce((value, key) => value[key], migrated);
        parent[pathParts[pathParts.length - 1]] = parentPath
          .concat(pathParts[pathParts.length - 1])
          .reduce((value, key) => value[key], contentConfig.defaults);
      }
    }

    const savedMessage = savedContent.contact && savedContent.contact.whatsappMessage;
    if (typeof savedMessage === 'string' && savedMessage.trim()) {
      const defaultMessages = contentConfig.defaults.contact.whatsappMessages;
      migrated.contact.whatsappMessages = Object.fromEntries(
        Object.keys(defaultMessages).map((key) => [key, defaultMessages[key]])
      );
    }

    migrateHistorySnapshots(savedContent, migrated);
  }

  return migrated;
}

function getContentPath(source, contentPath) {
  return contentPath.split('.').reduce((value, key) => (value ? value[key] : undefined), source);
}

function listContentPaths(source, prefix = '') {
  if (typeof source === 'string') return [prefix];
  if (Array.isArray(source)) {
    return source.flatMap((item, index) => listContentPaths(item, prefix ? `${prefix}.${index}` : String(index)));
  }
  if (source && typeof source === 'object') {
    return Object.entries(source).flatMap(([key, value]) =>
      listContentPaths(value, prefix ? `${prefix}.${key}` : key)
    );
  }
  return [];
}

// Saved content from an earlier release is refreshed to the current defaults whenever it still
// matches a released default word for word. Edited copy keeps its value.
function migrateHistorySnapshots(savedContent, migrated) {
  const contentPaths = listContentPaths(contentConfig.defaults);

  for (const snapshot of contentHistory) {
    for (const contentPath of contentPaths) {
      const snapshotValue = getContentPath(snapshot, contentPath);
      if (typeof snapshotValue !== 'string') continue;
      if (getContentPath(savedContent, contentPath) !== snapshotValue) continue;

      const currentValue = getContentPath(contentConfig.defaults, contentPath);
      if (typeof currentValue !== 'string') continue;

      const pathParts = contentPath.split('.');
      const leaf = pathParts.pop();
      const parent = pathParts.reduce((value, key) => value[key], migrated);
      parent[leaf] = currentValue;
    }
  }
}

if (process.env.TRUST_PROXY === 'true') {
  app.set('trust proxy', 1);
}
app.use((req, res, next) => {
  res.set({
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    'Content-Security-Policy': "default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self'; script-src 'self' 'sha256-nPq3HNU7MnXGWCP6kq4vejbibpk76dksRQQi5IVPEUQ='; style-src 'self' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob:; connect-src 'self'; upgrade-insecure-requests"
  });
  if (IS_PRODUCTION && req.secure) {
    res.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  next();
});
app.use('/api/admin', (req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});
app.use(express.json({ limit: '100kb' }));

const MAX_IMAGE_BYTES = 3 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MEDIA_KEYS = new Set(['home-hero', 'product-main', 'about-profile']);

function detectImageType(buffer) {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return 'image/jpeg';
  if (buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return 'image/png';
  if (buffer.length >= 12 && buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP') return 'image/webp';
  return null;
}

app.get('/api/media/:key', async (req, res) => {
  if (!MEDIA_KEYS.has(req.params.key)) return res.sendStatus(404);
  try {
    const result = await runQuery('SELECT mime_type, image_data, updated_at FROM site_media WHERE media_key = $1', [req.params.key]);
    if (!result.rows.length) return res.sendStatus(204);
    const media = result.rows[0];
    res.set({
      'Content-Type': media.mime_type,
      'Content-Length': String(media.image_data.length),
      'Cache-Control': 'public, max-age=60, stale-while-revalidate=300',
      'ETag': `W/\"${media.updated_at.getTime()}-${media.image_data.length}\"`
    });
    if (req.headers['if-none-match'] === res.get('ETag')) return res.sendStatus(304);
    return res.end(media.image_data);
  } catch (error) {
    console.error('Gagal memuat media situs:', error);
    return res.status(503).json({ success: false, message: 'Gambar sementara tidak tersedia.' });
  }
});

app.get('/api/admin/media', (req, res, next) => authenticateToken(req, res, next), async (req, res) => {
  try {
    const result = await runQuery('SELECT media_key, updated_at FROM site_media ORDER BY media_key');
    res.json({ success: true, data: result.rows.map((row) => ({ key: row.media_key, updatedAt: row.updated_at })) });
  } catch (error) {
    console.error('Gagal memuat daftar media:', error);
    res.status(503).json({ success: false, message: 'Daftar gambar tidak tersedia.' });
  }
});

app.post('/api/admin/media/:key', (req, res, next) => authenticateToken(req, res, next), (req, res) => {
  if (!MEDIA_KEYS.has(req.params.key)) return res.status(404).json({ success: false, message: 'Slot gambar tidak dikenal.' });
  if (!ALLOWED_IMAGE_TYPES.has(req.get('Content-Type'))) {
    return res.status(415).json({ success: false, message: 'Gunakan gambar JPEG, PNG, atau WebP.' });
  }
  express.raw({ type: [...ALLOWED_IMAGE_TYPES], limit: MAX_IMAGE_BYTES })(req, res, async (error) => {
    if (error) {
      const status = error.type === 'entity.too.large' ? 413 : 400;
      return res.status(status).json({ success: false, message: status === 413 ? 'Ukuran gambar maksimal 3 MB.' : 'File gambar tidak dapat dibaca.' });
    }
    const detectedType = detectImageType(req.body);
    if (!detectedType || detectedType !== req.get('Content-Type')) {
      return res.status(415).json({ success: false, message: 'Isi file tidak cocok dengan format gambar yang diizinkan.' });
    }
    try {
      await runQuery(
        `INSERT INTO site_media (media_key, mime_type, image_data, updated_at)
         VALUES ($1, $2, $3, NOW())
         ON CONFLICT (media_key) DO UPDATE SET mime_type = EXCLUDED.mime_type, image_data = EXCLUDED.image_data, updated_at = NOW()`,
        [req.params.key, detectedType, req.body]
      );
      return res.json({ success: true, message: 'Gambar berhasil disimpan.', url: `/api/media/${req.params.key}?v=${Date.now()}` });
    } catch (dbError) {
      console.error('Gagal menyimpan media situs:', dbError);
      return res.status(503).json({ success: false, message: 'Gambar gagal disimpan ke database.' });
    }
  });
});

app.delete('/api/admin/media/:key', (req, res, next) => authenticateToken(req, res, next), async (req, res) => {
  if (!MEDIA_KEYS.has(req.params.key)) return res.status(404).json({ success: false, message: 'Slot gambar tidak dikenal.' });
  try {
    await runQuery('DELETE FROM site_media WHERE media_key = $1', [req.params.key]);
    return res.json({ success: true, message: 'Gambar kustom dihapus.' });
  } catch (error) {
    console.error('Gagal menghapus media situs:', error);
    return res.status(503).json({ success: false, message: 'Gambar gagal dihapus.' });
  }
});

// -------------------------------------------------------------
// 1. PUBLIC ENDPOINT: Diambil oleh Landing Page (index.html)
// -------------------------------------------------------------
app.get('/api/health', (req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json({ success: true, status: 'ok' });
});

app.get('/api/settings', async (req, res) => {
  try {
    const result = await runQuery(
      'SELECT price_per_kg, price_per_crate, is_stock_ready, content, updated_at FROM site_settings ORDER BY id DESC LIMIT 1'
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Data setting tidak ditemukan' });
    }
    res.set('Cache-Control', 'public, max-age=30, stale-while-revalidate=120');
    res.json({
      success: true,
      data: {
        ...result.rows[0],
        content: matchesContentSchema(result.rows[0].content, contentConfig.defaults) &&
          /^\d{8,15}$/.test(result.rows[0].content.contact.whatsappNumber)
          ? migrateContent(result.rows[0].content)
          : contentConfig.defaults
      }
    });
  } catch (err) {
    console.error('Error fetching settings:', err);
    res.status(500).json({ success: false, message: 'Server Internal Error' });
  }
});

// -------------------------------------------------------------
// 2. AUTH ENDPOINT: Login Admin
// -------------------------------------------------------------
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const LOGIN_MAX_FAILURES = 8;

async function trackLoginAttempt(req, res, next) {
  const address = req.ip || req.socket.remoteAddress || 'unknown';
  const key = crypto.createHash('sha256').update(address).digest('hex');

  try {
    if (Math.random() < 0.01) {
      await runQuery("DELETE FROM admin_login_attempts WHERE reset_at < NOW() - INTERVAL '1 day'");
    }
    const result = await runQuery(
      `INSERT INTO admin_login_attempts (ip_hash, attempts, reset_at)
       VALUES ($1, 1, NOW() + ($2 * INTERVAL '1 millisecond'))
       ON CONFLICT (ip_hash) DO UPDATE SET
         attempts = LEAST(
           CASE WHEN admin_login_attempts.reset_at <= NOW() THEN 1 ELSE admin_login_attempts.attempts + 1 END,
           $3
         ),
         reset_at = CASE
           WHEN admin_login_attempts.reset_at <= NOW() THEN EXCLUDED.reset_at
           ELSE admin_login_attempts.reset_at
         END
       RETURNING attempts, reset_at`,
      [key, LOGIN_WINDOW_MS, LOGIN_MAX_FAILURES + 1]
    );
    const attempt = result.rows[0];
    if (Number(attempt.attempts) > LOGIN_MAX_FAILURES) {
      const retryAfter = Math.max(1, Math.ceil((new Date(attempt.reset_at) - Date.now()) / 1000));
      res.set('Retry-After', String(retryAfter));
      return res.status(429).json({
        success: false,
        message: 'Terlalu banyak percobaan masuk. Coba lagi dalam 15 menit.'
      });
    }

    req.loginAttemptKey = key;
    next();
  } catch (err) {
    console.error('Error checking login rate limit:', err);
    res.status(503).json({ success: false, message: 'Login sementara tidak tersedia' });
  }
}

app.post('/api/admin/login', trackLoginAttempt, async (req, res) => {
  const { username, password } = req.body || {};
  if (typeof username !== 'string' || typeof password !== 'string' || !username.trim() || !password) {
    return res.status(400).json({ success: false, message: 'Username dan password wajib diisi' });
  }
  if (username.trim() !== ADMIN_USERNAME) {
    return res.status(401).json({ success: false, message: 'Username atau password salah' });
  }

  try {
    const userResult = await runQuery(
      'SELECT id, username, password_hash FROM admin_users WHERE username = $1',
      [username.trim()]
    );
    if (userResult.rows.length === 0) {
      return res.status(401).json({ success: false, message: 'Username atau password salah' });
    }

    const user = userResult.rows[0];
    const validPassword = await bcrypt.compare(password, user.password_hash);
    if (!validPassword) {
      return res.status(401).json({ success: false, message: 'Username atau password salah' });
    }

    await runQuery('DELETE FROM admin_login_attempts WHERE ip_hash = $1', [req.loginAttemptKey]);

    const token = jwt.sign(
      { id: user.id, username: user.username },
      JWT_SECRET,
      { expiresIn: '8h' }
    );

    res.json({ success: true, message: 'Login Berhasil', token });
  } catch (err) {
    console.error('Error logging in:', err);
    res.status(500).json({ success: false, message: 'Server Internal Error' });
  }
});

// MIDDLEWARE AUTHENTICATION (Cek JWT Token)
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  
  if (!token) {
    return res.status(401).json({ success: false, message: 'Akses ditolak, token tidak ditemukan' });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ success: false, message: 'Token tidak valid atau kadaluwarsa' });
    }
    req.user = user;
    next();
  });
};

// -------------------------------------------------------------
// 3. PRIVATE ENDPOINT: Update Data dari Admin Panel (admin.html)
// -------------------------------------------------------------
app.put('/api/admin/settings', authenticateToken, async (req, res) => {
  const { price_per_kg, price_per_crate, is_stock_ready, content } = req.body || {};
  const calculatedCratePrice = price_per_kg * 15;
  if (
    !Number.isSafeInteger(price_per_kg) ||
    price_per_kg < 1000 ||
    price_per_kg > 1000000 ||
    !Number.isSafeInteger(calculatedCratePrice) ||
    (price_per_crate !== undefined && price_per_crate !== calculatedCratePrice) ||
    typeof is_stock_ready !== 'boolean'
  ) {
    return res.status(400).json({ success: false, message: 'Harga per kg harus antara Rp 1.000 sampai Rp 1.000.000 dan status stok harus valid' });
  }
  if (
    content !== undefined &&
    (!matchesContentSchema(content, contentConfig.defaults) ||
      !/^\d{8,15}$/.test(content.contact.whatsappNumber))
  ) {
    return res.status(400).json({ success: false, message: 'Konten website atau nomor WhatsApp tidak valid' });
  }

  try {
    const updateQuery = `
      UPDATE site_settings 
      SET price_per_kg = $1, 
          price_per_crate = $2, 
          is_stock_ready = $3, 
          content = COALESCE($4::jsonb, content),
          updated_at = NOW() 
      WHERE id = (SELECT id FROM site_settings ORDER BY id DESC LIMIT 1)
      RETURNING *;
    `;
    const result = await runQuery(updateQuery, [
      price_per_kg,
      calculatedCratePrice,
      is_stock_ready,
      content === undefined ? null : JSON.stringify(content)
    ]);

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Data setting tidak ditemukan' });
    }

    res.json({ 
      success: true, 
      message: 'Data landing page berhasil diperbarui!', 
      data: result.rows[0] 
    });
  } catch (err) {
    console.error('Error updating settings:', err);
    res.status(500).json({ success: false, message: 'Gagal memperbarui data' });
  }
});

const publicFiles = {
  '/': 'index.html',
  '/index.html': 'index.html',
  '/produk': 'products.html',
  '/produk.html': 'products.html',
  '/tentang-kami': 'about.html',
  '/tentang-kami.html': 'about.html',
  [ADMIN_PATH]: 'admin.html',
  '/admin.css': 'admin.css',
  '/styles.css': 'styles.css',
  '/editorial.css': 'editorial.css',
  '/story-workspace.css': 'story-workspace.css',
  '/story-workspace.js': 'story-workspace.js',
  '/motion.css': 'motion.css',
  '/product.css': 'product.css',
  '/about.css': 'about.css',
  '/admin.js': 'admin.js',
  '/landing.js': 'landing.js',
  '/products.js': 'products.js',
  '/about.js': 'about.js',
  '/location-autocomplete.css': 'location-autocomplete.css',
  '/location-autocomplete.js': 'location-autocomplete.js',
  '/indonesia-locations.json': 'indonesia-locations.json',
  '/site-media.js': 'site-media.js',
  '/wa-captcha.js': 'wa-captcha.js',
  '/wa-captcha.css': 'wa-captcha.css',
  '/reveal.js': 'reveal.js',
  '/site-content.json': 'site-content.json',
  '/Artifacts/arkarsa_nusantara_group_logo.jpeg': 'Artifacts/arkarsa_nusantara_group_logo.jpeg',
  '/Artifacts/arkarsa-wordmark-transparent.png': 'Artifacts/arkarsa-wordmark-transparent.png',
  '/Artifacts/image_1.jpg': 'Artifacts/image_1.jpg',
  '/Artifacts/image_2.jpg': 'Artifacts/image_2.jpg',
  '/Artifacts/image_3.jpg': 'Artifacts/image_3.jpg',
  '/Artifacts/image_4.jpg': 'Artifacts/image_4.jpg',
  '/Artifacts/image_1-optimized.webp': 'Artifacts/image_1-optimized.webp',
  '/Artifacts/image_2-optimized.webp': 'Artifacts/image_2-optimized.webp',
  '/Artifacts/image_3-optimized.webp': 'Artifacts/image_3-optimized.webp',
  '/Artifacts/image_4-optimized.webp': 'Artifacts/image_4-optimized.webp',
  '/Artifacts/image_5-optimized.webp': 'Artifacts/image_5-optimized.webp',
  '/robots.txt': 'robots.txt',
  '/sitemap.xml': 'sitemap.xml',
  '/arkarsa_nusantara_group_logo.jpeg': 'Artifacts/arkarsa_nusantara_group_logo.jpeg'
};

app.get(Object.keys(publicFiles), (req, res, next) => {
  if (req.path === ADMIN_PATH) {
    res.set({
      'Cache-Control': 'no-store',
      'X-Robots-Tag': 'noindex, nofollow, noarchive'
    });
  }
  res.sendFile(path.join(frontendRoot, publicFiles[req.path]), (err) => {
    if (err) next(err);
  });
});

app.use((req, res) => {
  if (req.path.startsWith('/api/')) {
    return res.status(404).json({ success: false, message: 'Endpoint tidak ditemukan.' });
  }
  return res.status(404).sendFile(path.join(frontendRoot, '404.html'));
});

app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  if (err && err.type === 'entity.parse.failed') {
    return res.status(400).json({ success: false, message: 'Format JSON tidak valid.' });
  }
  console.error('Unhandled server error:', err);
  return res.status(500).json({ success: false, message: 'Terjadi kesalahan pada server.' });
});

// Start Server
const schemaMigrations = [
  {
    version: 1,
    name: 'create-core-tables',
    up: (client) => client.query(`
      CREATE TABLE IF NOT EXISTS admin_users (
        id BIGSERIAL PRIMARY KEY,
        username TEXT NOT NULL UNIQUE,
        password_hash TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS site_settings (
        id BIGSERIAL PRIMARY KEY,
        price_per_kg BIGINT NOT NULL DEFAULT 0,
        price_per_crate BIGINT NOT NULL DEFAULT 0,
        is_stock_ready BOOLEAN NOT NULL DEFAULT FALSE,
        content JSONB NOT NULL DEFAULT '{}'::jsonb,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `)
  },
  {
    version: 2,
    name: 'add-content-and-login-protection',
    up: async (client) => {
      await client.query('ALTER TABLE site_settings ADD COLUMN IF NOT EXISTS content JSONB NOT NULL DEFAULT \'{}\'::jsonb');
      await client.query('ALTER TABLE site_settings ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()');
      await client.query(`
        CREATE TABLE IF NOT EXISTS admin_login_attempts (
          ip_hash CHAR(64) PRIMARY KEY,
          attempts SMALLINT NOT NULL DEFAULT 0,
          reset_at TIMESTAMPTZ NOT NULL
        )
      `);
    }
  },
  {
    version: 3,
    name: 'normalize-and-seed-site-content',
    up: async (client) => {
      await client.query(
        `INSERT INTO site_settings (price_per_kg, price_per_crate, is_stock_ready, content)
         SELECT 0, 0, FALSE, $1::jsonb
         WHERE NOT EXISTS (SELECT 1 FROM site_settings)`,
        [JSON.stringify(contentConfig.defaults)]
      );

      const currentSettings = await client.query(
        'SELECT id, content FROM site_settings ORDER BY id DESC LIMIT 1'
      );
      if (currentSettings.rows.length > 0) {
        const { id, content } = currentSettings.rows[0];
        const migratedContent = migrateContent(content);
        await client.query(
          'UPDATE site_settings SET content = $1::jsonb WHERE id = $2',
          [JSON.stringify(migratedContent), id]
        );
      }

      await client.query(
        `UPDATE site_settings
         SET content = jsonb_set(content, '{seo,metaDescription}', to_jsonb($1::text))
         WHERE id = (SELECT id FROM site_settings ORDER BY id DESC LIMIT 1)
           AND content->'seo'->>'metaDescription' = $2`,
        [
          contentConfig.defaults.seo.metaDescription,
          'Pemasok Telur Ayam Negeri Premium B2B untuk Bakery, Toko Kue & Grosir Sembako Jabodetabek. Garansi retur 100%, stok stabil & harga tangan pertama Rp 22.500/kg.'
        ]
      );
      await client.query(
        `UPDATE site_settings
         SET content = jsonb_set(content, '{seo,pageTitle}', to_jsonb($1::text))
         WHERE id = (SELECT id FROM site_settings ORDER BY id DESC LIMIT 1)
           AND content->'seo'->>'pageTitle' = $2`,
        [
          contentConfig.defaults.seo.pageTitle,
          'Arkarsa Nusantara Group - Supplier Telur Ayam Negeri Premium Jabodetabek'
        ]
      );
      await client.query(
        `UPDATE site_settings
         SET content = jsonb_set(content, '{seo,openGraphDescription}', to_jsonb($1::text))
         WHERE id = (SELECT id FROM site_settings ORDER BY id DESC LIMIT 1)
           AND content->'seo'->>'openGraphDescription' = $2`,
        [
          contentConfig.defaults.seo.openGraphDescription,
          'Suplai telur segar Grade A langsung dari kandang. Harga penetrasi Rp 22.500/kg. Garansi retur 100% & Bebas Ongkir radius 5 km.'
        ]
      );
      for (const contentPath of legacyCorruptedContentPaths) {
        const pathParts = contentPath.split('.');
        await client.query(
          `UPDATE site_settings
           SET content = jsonb_set(content, $1::text[], to_jsonb($2::text), true)
           WHERE id = (SELECT id FROM site_settings ORDER BY id DESC LIMIT 1)
             AND content #>> $1::text[] LIKE '?%'`,
          [pathParts, pathParts.reduce((value, key) => value[key], contentConfig.defaults)]
        );
      }
    }
  },
  {
    version: 4,
    name: 'add-postgres-site-media',
    up: async (client) => {
      await client.query(`
        CREATE TABLE IF NOT EXISTS site_media (
        media_key TEXT PRIMARY KEY CHECK (media_key IN ('home-hero', 'product-main', 'about-profile')),
        mime_type TEXT NOT NULL CHECK (mime_type IN ('image/jpeg', 'image/png', 'image/webp')),
        image_data BYTEA NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `);
      const current = await client.query('SELECT id, content FROM site_settings ORDER BY id DESC LIMIT 1');
      if (current.rows.length) {
        await client.query('UPDATE site_settings SET content = $1::jsonb WHERE id = $2', [
          JSON.stringify(migrateContent(current.rows[0].content)),
          current.rows[0].id
        ]);
      }
    }
  },
  {
    version: 5,
    name: 'refresh-default-site-copy',
    up: async (client) => {
      const current = await client.query('SELECT id, content FROM site_settings ORDER BY id DESC LIMIT 1');
      if (current.rows.length) {
        await client.query('UPDATE site_settings SET content = $1::jsonb WHERE id = $2', [
          JSON.stringify(migrateContent(current.rows[0].content)),
          current.rows[0].id
        ]);
      }
    }
  }
];

async function initializeDatabase() {
  const client = await pool.connect();
  let transactionStarted = false;
  try {
    await client.query('BEGIN');
    transactionStarted = true;
    await client.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        version INTEGER PRIMARY KEY,
        name TEXT NOT NULL,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);
    const appliedResult = await client.query('SELECT version FROM schema_migrations');
    const appliedVersions = new Set(appliedResult.rows.map((row) => Number(row.version)));
    const knownVersions = new Set(schemaMigrations.map((migration) => migration.version));
    const unknownVersion = [...appliedVersions].find((version) => !knownVersions.has(version));
    if (unknownVersion !== undefined) {
      throw new Error(`Database menggunakan versi skema yang belum didukung: ${unknownVersion}`);
    }

    for (const migration of schemaMigrations) {
      if (appliedVersions.has(migration.version)) continue;
      await migration.up(client);
      await client.query(
        'INSERT INTO schema_migrations (version, name) VALUES ($1, $2)',
        [migration.version, migration.name]
      );
    }

    // Saved copy is refreshed on every start so released wording always reaches the live site.
    const storedSettings = await client.query('SELECT id, content FROM site_settings ORDER BY id DESC');
    for (const row of storedSettings.rows) {
      const migratedContent = migrateContent(row.content);
      if (JSON.stringify(migratedContent) === JSON.stringify(row.content)) continue;
      await client.query('UPDATE site_settings SET content = $1::jsonb WHERE id = $2', [
        JSON.stringify(migratedContent),
        row.id
      ]);
    }

    const adminPasswordHash = await bcrypt.hash(process.env.ADMIN_PASSWORD, 10);
    await client.query(
      `INSERT INTO admin_users (username, password_hash)
       VALUES ($1, $2)
       ON CONFLICT (username) DO UPDATE SET password_hash = EXCLUDED.password_hash`,
      [ADMIN_USERNAME, adminPasswordHash]
    );
    await client.query('COMMIT');
    transactionStarted = false;
  } catch (error) {
    if (transactionStarted) {
      try {
        await client.query('ROLLBACK');
      } catch {
        // Keep the original migration error if the connection cannot roll back.
      }
    }
    throw error;
  } finally {
    client.release();
  }
}

async function startServer() {
  await initializeDatabase();
  return app.listen(PORT, () => {
    console.log(`Server Back-End Arkarsa berjalan di http://localhost:${PORT}`);
  });
}

if (require.main === module) {
  startServer().catch((err) => {
    console.error('Gagal menyiapkan database atau menjalankan server:', err);
    process.exitCode = 1;
  });
}

module.exports = app;
module.exports.initializeDatabase = initializeDatabase;
module.exports.closeDatabase = () => pool.end();
