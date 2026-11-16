# Panduan Setup Arkarsa Nusantara Group

Dokumen ini berisi panduan konfigurasi lokal, menjalankan backend dengan Docker, dan menyiapkan deployment Render atau Vercel.

## Konfigurasi lokal

1. Pasang Node.js LTS.
2. Salin `backend/.env.example` menjadi `backend/.env`.
3. Isi `DATABASE_URL`, `JWT_SECRET`, `ADMIN_USERNAME`, dan `ADMIN_PASSWORD` dengan nilai untuk lingkungan lokal. Jangan gunakan secret lokal untuk production.
4. Pastikan PostgreSQL yang dirujuk `DATABASE_URL` dapat dijangkau dari komputer host. Container PostgreSQL pada jaringan privat yang dipakai Docker Compose tidak membuka port database ke host.
5. Jalankan:

   ```powershell
   npm ci
   npm start
   ```

6. Buka `http://localhost:5000/` untuk homepage, `http://localhost:5000/produk` untuk halaman produk, atau `http://localhost:5000/tentang-kami` untuk profil perusahaan. Admin lokal tersedia di `http://localhost:5000/admin.html`, kecuali `ADMIN_PATH` diatur di `.env`.

Server menyiapkan tabel yang dibutuhkan saat startup dan membuat atau menyelaraskan akun admin dari environment. Database baru memulai harga pada `0`; masuk ke admin dan isi harga sebelum demo ditayangkan.

## Menjalankan backend dengan Docker

Compose mengharapkan container PostgreSQL terhubung ke jaringan eksternal `arkarsa-db-private` menggunakan alias `arkarsa-postgres-db`. Database tidak perlu menerbitkan port ke host. Backend membaca kredensial dari `backend/.env` dan menggunakan alias tersebut untuk koneksi internal.

Pada komputer yang sudah disiapkan dengan container `arkarsa-postgres-private` dan jaringan tersebut:

```powershell
docker start arkarsa-postgres-private
docker compose up --build -d
```

Homepage tersedia di `http://localhost:5001/`, halaman produk di `http://localhost:5001/produk`, profil perusahaan di `http://localhost:5001/tentang-kami`, dan admin lokal biasanya di `http://localhost:5001/admin.html`, kecuali `ADMIN_PATH` diatur. Port 5001 dipakai agar tidak berbenturan dengan server Node yang berjalan langsung di host.

Jika port 5001 terpakai, pilih port lain di PowerShell:

```powershell
$env:APP_PORT = "5002"
docker compose up -d
```

Jaringan Compose bersifat eksternal. Pada setup baru, siapkan database PostgreSQL dan hubungkan ke jaringan `arkarsa-db-private` dengan alias `arkarsa-postgres-db` sebelum menjalankan Compose. Pastikan volume data database tetap terpasang dan jangan jalankan dua container PostgreSQL yang memakai volume sama secara bersamaan.

## Demo di Render

Root repository harus menjadi root service. Backend membaca konfigurasi konten publik dari `frontend/site-content.json` dan menyajikan halaman serta aset dari folder `frontend/`.

1. Hubungkan repository GitHub ke Render.
2. Buat Web Service dari repository. Render dapat membaca `render.yaml` untuk build dan start command.
3. Isi environment variables di Render:
   - `DATABASE_URL`: connection string PostgreSQL yang dapat dijangkau Render.
   - `ADMIN_USERNAME`: nama akun admin khusus deployment.
   - `ADMIN_PASSWORD`: password unik minimal 16 karakter.
   - `ADMIN_PATH`: path admin acak, misalnya `/ops-` diikuti rangkaian karakter acak.
   - `JWT_SECRET`: dibuat oleh Render Blueprint melalui `generateValue`.
4. Setelah deploy, homepage tersedia di root, halaman produk di `/produk`, profil perusahaan di `/tentang-kami`, dan halaman admin di `/<ADMIN_PATH>`.

Database Docker lokal pada jaringan privat tidak bisa dijangkau Render. Gunakan PostgreSQL ter-host yang sesuai, dan gunakan database terpisah dari data operasional sampai konfigurasi backup, keamanan, dan pemulihan siap.

`ADMIN_PATH` hanya mengurangi pemindaian acak dan bukan pengganti login. API admin tetap memerlukan kredensial dan token. Login membatasi delapan percobaan per alamat IP dalam 15 menit menggunakan catatan PostgreSQL bersama agar batas tetap berlaku lintas instance Vercel. Hanya hash SHA-256 dari alamat IP yang disimpan dan catatan lama dibersihkan berkala. Untuk membatasi akses admin demo publik berdasarkan identitas, tambahkan Cloudflare Access atau gerbang identitas sejenis.

Konfigurasi `render.yaml` saat ini memilih paket Free. Render menyatakan paket Free ditujukan untuk eksperimen dan demo, bukan aplikasi produksi. Free Web Service dapat tidur setelah 15 menit tanpa trafik dan Free PostgreSQL berakhir setelah 30 hari. Pilih paket dan database persisten yang sesuai jika demo perlu tersedia terus-menerus.

GitHub Pages hanya menyajikan file statis, sehingga tidak dapat menjalankan Express API atau menghubungkan aplikasi ini langsung ke PostgreSQL.

## Deploy ke Vercel Functions

Repository ini memakai Express sebagai satu Vercel Function. Build menyalin aset frontend selain `admin.html` ke `public/` untuk disajikan sebagai file statis. Homepage, halaman produk, dan profil perusahaan dapat diakses publik; halaman admin tetap dimuat oleh Express melalui `ADMIN_PATH`. `vercel.json` menyertakan file HTML yang dilayani Express ke bundle function. Server tidak menjalankan `listen()` atau perubahan skema database pada setiap invocation; server lokal dan Docker menjalankan migrasi database saat start.

1. Siapkan PostgreSQL ter-host yang menerima koneksi dari Vercel. Database pada Docker lokal/jaringan privat tidak dapat diakses dari Vercel.
2. Impor repository di Vercel dengan **Root Directory** pada folder repository (root proyek), bukan `backend/`.
3. Tambahkan environment variables pada Vercel untuk Production. Gunakan database dan kredensial terpisah untuk Preview; jangan arahkan Preview ke database produksi. Aktifkan Deployment Protection untuk preview yang tidak boleh diakses publik.
   - `DATABASE_URL`: URL PostgreSQL produksi; gunakan pooler jika penyedia database menyediakannya.
   - `JWT_SECRET`: random secret minimal 32 karakter.
   - `ADMIN_USERNAME`: nama akun admin deployment.
   - `ADMIN_PASSWORD`: password unik minimal 16 karakter.
   - `ADMIN_PATH`: path acak panjang, diawali `/`, misalnya `/ops-<random>`.
   - `TRUST_PROXY`: set ke `true` agar pembatasan login memakai alamat IP pengunjung yang diteruskan Vercel.
4. Jalankan persiapan skema database **sekali** menggunakan `DATABASE_URL` yang sama dengan deployment. Cara praktisnya, setelah memasang Vercel CLI dan menghubungkan proyek lokal:

   ```powershell
   vercel env pull backend/.env.vercel --environment=production
   $env:ENV_FILE = "backend/.env.vercel"
   npm run db:prepare
   Remove-Item Env:ENV_FILE
   ```

   File `.env.vercel` diabaikan Git. Jika memakai pengguna migrasi database terpisah, set `MIGRATION_DATABASE_URL` di shell sebelum perintah `npm run db:prepare`; URL ini hanya digunakan oleh perintah tersebut. Migrasi dicatat pada tabel `schema_migrations` dan dijalankan secara transaksional. Migrasi versi 4 menambahkan tabel media gambar dan menambah bidang konten halaman Produk serta Tentang Kami tanpa menghapus konten yang sudah tersimpan. Perintah ini juga menyelaraskan akun admin. Ambil snapshot database terlebih dahulu dan jalankan migrasi secara manual setelah meninjau perubahan skema; jangan jalankan dari setiap request.
5. Deploy dari root repository. Setelah domain aktif, homepage menggunakan domain root, halaman produk tersedia pada `https://<domain>/produk`, profil perusahaan pada `https://<domain>/tentang-kami`, dan halaman admin pada `https://<domain>/<ADMIN_PATH>`.

Gunakan PostgreSQL terkelola dan URL yang dirancang untuk function/serverless. Pool koneksi runtime dibatasi kecil untuk deployment Vercel. Pastikan jaringan database mengizinkan koneksi dari deployment, atau gunakan mekanisme koneksi/pooler yang direkomendasikan penyedia database. Pilih region function dekat database. Vercel tetap membutuhkan database eksternal; konfigurasi ini memindahkan aplikasi API ke Functions, bukan memindahkan database ke Vercel.

Jika `ADMIN_PASSWORD` diubah di Vercel, jalankan kembali `npm run db:prepare` dengan environment baru agar hash akun admin di PostgreSQL ikut diperbarui. Jangan gunakan password lokal di `backend/.env` untuk hosting. Untuk pemisahan hak akses lebih baik, gunakan kredensial migrasi yang punya hak perubahan skema hanya saat menjalankan `db:prepare`, dan kredensial runtime dengan hak data yang diperlukan aplikasi.

Untuk mencoba routing Vercel di komputer lokal, jalankan `vercel dev` dari root repository setelah environment variables tersedia. Build command yang dikonfigurasi adalah `npm run build:vercel`; aset hasil build berada di `public/` dan folder tersebut tidak di-commit.

## Environment variables

| Nama | Kegunaan |
| --- | --- |
| `DATABASE_URL` | Connection string PostgreSQL |
| `MIGRATION_DATABASE_URL` | Opsional; kredensial dengan izin migrasi, hanya dipakai `db:prepare` |
| `DATABASE_HOST` | Opsional; Compose mengatur host database ke alias jaringan privat |
| `JWT_SECRET` | Menandatangani token admin; minimal 32 karakter di production |
| `ADMIN_USERNAME` | Nama akun admin |
| `ADMIN_PASSWORD` | Password akun admin; minimal 16 karakter di production |
| `ADMIN_PATH` | Path admin; wajib disetel di production |
| `TRUST_PROXY` | Aktifkan pembacaan IP asli di belakang reverse proxy tepercaya |

Vercel menyediakan `VERCEL=1` pada runtime; konfigurasi pool PostgreSQL menggunakan nilai ini untuk membatasi koneksi per function instance.

### Foto yang dikelola melalui admin

Admin dapat memilih foto Beranda, Produk, dan Tentang Kami dari perangkat. Browser mengecilkan gambar ke WebP sebelum mengirimkannya. Server menerima JPEG, PNG, atau WebP dengan batas 3 MB per gambar hasil pemrosesan dan menyimpan isi file pada tabel `site_media` di PostgreSQL. Tidak ada layanan object storage tambahan, tetapi bila PostgreSQL di-host, data gambar tetap berada di database hosted yang sama.

Maksimal ada tiga slot gambar yang tetap tersimpan, sehingga kapasitas media dari fitur ini dibatasi sekitar 9 MB ditambah overhead database. Mengganti gambar akan menimpa slot lama. Sertakan tabel `site_media` dalam backup PostgreSQL dan uji pemulihannya. Migrasi versi 4 harus sudah diterapkan sebelum admin menggunakan pengelolaan gambar. Jika admin menghapus foto, halaman memakai gambar fallback yang tersedia.

Jangan masukkan `.env`, URL database, password, atau token ke GitHub. `.gitignore` mengecualikan file `.env`, sedangkan `.env.example` boleh di-commit.
