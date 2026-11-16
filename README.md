# Arkarsa Nusantara Group

Website B2B untuk Arkarsa Nusantara Group, pemasok telur ayam negeri bagi bakery, toko kue, grosir, dan pelaku usaha pangan di Jabodetabek. Website membantu calon mitra memahami layanan, melihat produk serta informasi harga dan stok, lalu mengirim permintaan penawaran ke tim sales melalui WhatsApp.

Proyek ini berisi homepage publik, portal admin, API, dan penyimpanan PostgreSQL dalam satu aplikasi. Frontend dibuat dengan HTML, CSS, dan JavaScript; backend memakai Node.js dan Express.

## Fitur utama

- Homepage berisi profil layanan pasokan B2B, informasi harga, ketersediaan stok, dan kanal kontak sales.
- Halaman Tentang Kami terpisah dengan profil perusahaan, wilayah layanan, dan alur kerja pasokan.
- Halaman produk Telur Ayam Negeri Grade A dengan ringkasan spesifikasi dan formulir permintaan pasokan.
- Formulir produk menyusun permintaan ke WhatsApp; pesanan belum tersimpan atau terkonfirmasi sampai sales menindaklanjuti.
- Pesan WhatsApp disusun dari informasi yang tampil pada website.
- Portal admin untuk memperbarui harga, status stok, konten Beranda, Produk, Tentang Kami, dan foto utama tiap halaman.
- API publik untuk membaca pengaturan website dan endpoint admin yang memerlukan login serta token.
- PostgreSQL menyimpan harga, status stok, konten, dan maksimal tiga foto situs. Admin memilih foto dari perangkat; browser mengecilkan foto ke WebP sebelum mengirimkannya ke database.
- Docker Compose menjalankan backend dan menghubungkannya ke PostgreSQL melalui jaringan Docker privat.

## Cara kerja

```mermaid
flowchart LR
  Browser[Pengunjung dan admin] --> Web[Express: halaman dan API]
  Web --> Frontend[Frontend HTML, CSS, JavaScript]
  Web --> Database[(PostgreSQL)]
  Admin[Admin login] --> Web
```

Express menyajikan file pada `frontend/` dan API di `/api`. Halaman publik membaca informasi dan konten yang dapat diubah admin dari API. Perubahan teks, harga, stok, dan gambar melewati endpoint admin terautentikasi lalu disimpan di PostgreSQL. Gambar tidak memakai layanan bucket terpisah; ukuran database dan backup bertambah saat foto diganti.

## Teknologi

| Bagian | Teknologi |
| --- | --- |
| Frontend | HTML, CSS, JavaScript |
| Backend/API | Node.js, Express |
| Database | PostgreSQL |
| Login admin | bcrypt dan JSON Web Token |
| Container lokal | Docker, Docker Compose |
| Hosting demo | Vercel Functions atau Render Web Service |

## Struktur proyek

```text
Arkarsa-Nusantara-Group/
|-- frontend/             # Homepage, halaman produk, Tentang Kami, portal admin, dan aset
|-- backend/              # Express API, koneksi database, dan Dockerfile
|-- package.json          # Dependency dan perintah proyek untuk lokal, Docker, dan Vercel
|-- package-lock.json     # Lockfile dependency proyek
|-- docs/SETUP.md         # Panduan konfigurasi lokal, Docker, Render, dan Vercel
|-- compose.yaml          # Service backend pada jaringan Docker privat
|-- render.yaml           # Konfigurasi Render Web Service
|-- vercel.json           # Konfigurasi fungsi, bundling halaman, dan header keamanan
|-- server.js             # Entry point Express untuk Vercel
|-- scripts/              # Persiapan aset statis saat build Vercel
|-- .gitignore            # Mengecualikan secret dan file hasil build
|-- .dockerignore         # Mencegah secret dan dependency lokal masuk image
`-- README.md             # Ringkasan proyek
```

## Menjalankan proyek

Panduan konfigurasi environment, menjalankan backend, Docker, serta demo Render dan Vercel tersedia di [docs/SETUP.md](docs/SETUP.md).

Untuk alur Docker pada mesin yang sudah memiliki PostgreSQL di jaringan `arkarsa-db-private`:

```powershell
docker start arkarsa-postgres-private
docker compose up --build -d
```

Homepage lokal tersedia di `http://localhost:5001/`. Rincian prasyarat database dan konfigurasi hosting ada di panduan setup.

## Status deploy

Konfigurasi build untuk pengembangan lokal, Docker, Render, dan Vercel Functions tersedia. GitHub Actions memeriksa syntax JavaScript, skema konten admin, build Vercel, rute dasar, dan header keamanan. Untuk go-live produksi tetap diperlukan PostgreSQL persisten, secret production khusus, backup dan pemulihan yang sudah diuji, serta monitoring. Container PostgreSQL lokal di jaringan Docker privat tidak dapat digunakan langsung oleh Render maupun Vercel.

Jangan commit `backend/.env`, password, token, atau connection string database. Gunakan `backend/.env.example` sebagai contoh konfigurasi.
