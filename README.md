# Arkarsa Nusantara Group

Website B2B Arkarsa Nusantara Group, distributor telur ayam negeri untuk bakery, toko kue, grosir, dan agen di Jabodetabek. Pengunjung dapat mengenal layanan, melihat informasi produk, dan menyusun permintaan penawaran melalui WhatsApp.

Website, API Express, portal admin, dan integrasi PostgreSQL berada dalam satu repository. Panduan konfigurasi dan deployment yang lebih lengkap tersedia di [docs/SETUP.md](docs/SETUP.md).

## Fitur

- Beranda dengan informasi pasokan, harga, layanan, dan kanal kontak sales.
- Halaman Produk yang menjelaskan Grade A sebagai kategori produk yang ditawarkan, bukan klaim sertifikasi.
- Formulir permintaan produk yang memvalidasi data lalu menyusun pesan WhatsApp. Pengiriman formulir tidak membuat atau mengonfirmasi pesanan.
- Halaman Tentang Kami untuk menjelaskan profil Arkarsa sebagai distributor B2B.
- Admin untuk mengubah harga, status stok, teks halaman, foto, dan template pesan WhatsApp.
- Penyimpanan konten dan maksimal tiga foto di PostgreSQL. Foto diproses di browser sebelum diunggah; slot foto yang kosong menggunakan gambar fallback.
- Tampilan responsif dan gerakan antarmuka yang menghormati pengaturan `prefers-reduced-motion`.

## Teknologi

| Bagian | Teknologi |
| --- | --- |
| Frontend | HTML, CSS, JavaScript |
| Backend dan API | Node.js 22, Express |
| Database | PostgreSQL |
| Autentikasi admin | bcrypt, JSON Web Token |
| Container | Docker, Docker Compose |
| Hosting | Render atau Vercel Functions |

Express menyajikan halaman dari `frontend/` dan API di `/api`. Perubahan konten, harga, stok, dan foto melalui endpoint admin terautentikasi. Foto disimpan di database, bukan pada layanan object storage terpisah.

## Struktur repository

```text
.
├── backend/              # Express, koneksi dan migrasi database, contoh environment
├── frontend/             # Halaman publik, admin, aset, konten, dan skrip frontend
├── scripts/              # Pemeriksaan konten, CSP, smoke test, dan build Vercel
├── docs/SETUP.md         # Panduan lokal, Docker, Render, dan Vercel
├── .github/workflows/    # Pemeriksaan CI
├── compose.yaml          # Backend pada jaringan PostgreSQL Docker
├── render.yaml           # Konfigurasi Render
├── vercel.json           # Build dan konfigurasi Vercel
├── server.js             # Entry point Vercel Functions
├── package.json          # Perintah dan dependency proyek
└── README.md
```

Folder `public/` dibuat oleh build Vercel dan tidak disimpan di Git. Halaman admin tetap disajikan oleh Express melalui `ADMIN_PATH`, bukan sebagai file statis publik.

## Menjalankan secara lokal

Prasyarat: Node.js 22 dan PostgreSQL yang dapat dijangkau dari komputer host.

1. Salin `backend/.env.example` menjadi `backend/.env`.
2. Atur `DATABASE_URL`, `JWT_SECRET`, `ADMIN_USERNAME`, dan `ADMIN_PASSWORD` untuk lingkungan lokal. Jangan gunakan secret lokal di production.
3. Jalankan:

   ```powershell
   npm ci
   npm start
   ```

4. Buka `http://localhost:5000/`. Halaman produk ada di `/produk`, Tentang Kami di `/tentang-kami`, dan admin biasanya di `/admin.html` kecuali `ADMIN_PATH` diatur.

Saat server lokal mulai, skema database disiapkan dan akun admin diselaraskan dari environment. Database baru menggunakan harga awal `0`; atur harga melalui admin sebelum situs digunakan.

Untuk konfigurasi Docker, Render, Vercel, variabel environment, dan migrasi database, ikuti [panduan setup](docs/SETUP.md).

## Perintah proyek

| Perintah | Kegunaan |
| --- | --- |
| `npm start` | Menjalankan backend lokal |
| `npm run check:content` | Memvalidasi skema dan field konten admin |
| `npm run sync:content` | Menyelaraskan konten default ke HTML fallback |
| `node scripts/smoke-test-pages.js` | Menguji rute, header keamanan, dan alur media |
| `npm run build:vercel` | Menyalin aset publik ke `public/` untuk deployment Vercel |
| `npm run db:prepare` | Menyiapkan skema dan akun admin, lihat panduan setup |

## Catatan deployment

GitHub Actions menjalankan pemeriksaan syntax, CSP, konten, build Vercel, dan smoke test. Sebelum go-live, siapkan PostgreSQL persisten, secret khusus production, backup beserta uji pemulihan, serta monitoring. PostgreSQL lokal pada jaringan Docker privat tidak dapat diakses langsung oleh Render atau Vercel.

Jangan commit file `.env`, kredensial, token, atau connection string. Gunakan `backend/.env.example` sebagai template dan simpan secret hosting pada pengaturan environment platform.
