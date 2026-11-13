# Arkarsa Nusantara Group

Website B2B untuk Arkarsa Nusantara Group, pemasok telur ayam negeri bagi bakery, toko kue, grosir, dan pelaku usaha pangan di Jabodetabek. Website membantu calon mitra memahami layanan, melihat informasi harga dan status stok yang dikelola admin, lalu menghubungi tim sales melalui WhatsApp.

Proyek ini berisi homepage publik, portal admin, API, dan penyimpanan PostgreSQL dalam satu aplikasi. Frontend dibuat dengan HTML, CSS, dan JavaScript; backend memakai Node.js dan Express.

## Fitur utama

- Homepage berisi profil layanan pasokan B2B, informasi harga, ketersediaan stok, dan kanal kontak sales.
- Pesan WhatsApp disusun dari informasi yang tampil pada website.
- Portal admin untuk memperbarui harga per kilogram, harga per peti 15 kg, status stok, serta konten homepage.
- API publik untuk membaca pengaturan website dan endpoint admin yang memerlukan login serta token.
- PostgreSQL menyimpan harga, status stok, dan konten yang dapat diubah admin.
- Docker Compose menjalankan backend dan menghubungkannya ke PostgreSQL melalui jaringan Docker privat.

## Cara kerja

```mermaid
flowchart LR
  Browser[Pengunjung dan admin] --> Web[Express: halaman dan API]
  Web --> Frontend[Frontend HTML, CSS, JavaScript]
  Web --> Database[(PostgreSQL)]
  Admin[Admin login] --> Web
```

Express menyajikan file pada `frontend/` dan API di `/api`. Homepage membaca harga, stok, dan konten dari API. Perubahan admin dikirim kembali ke API, diverifikasi, lalu disimpan di PostgreSQL.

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
|-- frontend/             # Homepage, portal admin, aset, dan konfigurasi konten
|-- backend/              # Express API, koneksi database, dan Dockerfile
|-- docs/SETUP.md         # Panduan konfigurasi lokal, Docker, Render, dan Vercel
|-- compose.yaml          # Service backend pada jaringan Docker privat
|-- render.yaml           # Konfigurasi Render Web Service
|-- vercel.json           # Konfigurasi fungsi dan bundling halaman admin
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

Konfigurasi mendukung pengembangan lokal, Docker, Render, dan Vercel Functions. Vercel menjalankan Express sebagai function dan menyajikan aset homepage dari `public/` hasil build; file admin disertakan ke bundle function agar route admin dapat memakai `ADMIN_PATH`. Sebelum dipakai untuk operasi produksi, siapkan PostgreSQL produksi yang persisten dan dapat dijangkau dari hosting, secret khusus production, role database dengan hak minimum, backup yang dapat dipulihkan, serta pemeriksaan keamanan dan operasional. Container PostgreSQL lokal di jaringan Docker privat tidak dapat digunakan langsung oleh Render maupun Vercel.

Jangan commit `backend/.env`, password, token, atau connection string database. Gunakan `backend/.env.example` sebagai contoh konfigurasi.
