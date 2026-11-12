# Panduan Setup Arkarsa Nusantara Group

Dokumen ini berisi panduan konfigurasi lokal, menjalankan backend dengan Docker, dan menyiapkan demo Render.

## Konfigurasi lokal

1. Pasang Node.js LTS.
2. Salin `backend/.env.example` menjadi `backend/.env`.
3. Isi `DATABASE_URL`, `JWT_SECRET`, `ADMIN_USERNAME`, dan `ADMIN_PASSWORD` dengan nilai untuk lingkungan lokal. Jangan gunakan secret lokal untuk production.
4. Pastikan PostgreSQL yang dirujuk `DATABASE_URL` dapat dijangkau dari komputer host. Container PostgreSQL pada jaringan privat yang dipakai Docker Compose tidak membuka port database ke host.
5. Jalankan:

   ```powershell
   npm ci --prefix backend
   npm start --prefix backend
   ```

6. Buka `http://localhost:5000/`. Admin lokal tersedia di `http://localhost:5000/admin.html`, kecuali `ADMIN_PATH` diatur di `.env`.

Server menyiapkan tabel yang dibutuhkan saat startup dan membuat atau menyelaraskan akun admin dari environment. Database baru memulai harga pada `0`; masuk ke admin dan isi harga sebelum demo ditayangkan.

## Menjalankan backend dengan Docker

Compose mengharapkan container PostgreSQL terhubung ke jaringan eksternal `arkarsa-db-private` menggunakan alias `arkarsa-postgres-db`. Database tidak perlu menerbitkan port ke host. Backend membaca kredensial dari `backend/.env` dan menggunakan alias tersebut untuk koneksi internal.

Pada komputer yang sudah disiapkan dengan container `arkarsa-postgres-private` dan jaringan tersebut:

```powershell
docker start arkarsa-postgres-private
docker compose up --build -d
```

Homepage tersedia di `http://localhost:5001/`; admin lokal biasanya di `http://localhost:5001/admin.html`, kecuali `ADMIN_PATH` diatur. Port 5001 dipakai agar tidak berbenturan dengan server Node yang berjalan langsung di host.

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
4. Setelah deploy, buka `https://<service>.onrender.com/<ADMIN_PATH>`.

Database Docker lokal pada jaringan privat tidak bisa dijangkau Render. Gunakan PostgreSQL ter-host yang sesuai, dan gunakan database terpisah dari data operasional sampai konfigurasi backup, keamanan, dan pemulihan siap.

`ADMIN_PATH` hanya mengurangi pemindaian acak dan bukan pengganti login. API admin tetap memerlukan kredensial dan token. Login membatasi delapan kegagalan per alamat IP dalam 15 menit. Untuk membatasi akses admin demo publik berdasarkan identitas, tambahkan Cloudflare Access atau gerbang identitas sejenis.

Konfigurasi `render.yaml` saat ini memilih paket Free. Render menyatakan paket Free ditujukan untuk eksperimen dan demo, bukan aplikasi produksi. Free Web Service dapat tidur setelah 15 menit tanpa trafik dan Free PostgreSQL berakhir setelah 30 hari. Pilih paket dan database persisten yang sesuai jika demo perlu tersedia terus-menerus.

GitHub Pages hanya menyajikan file statis, sehingga tidak dapat menjalankan Express API atau menghubungkan aplikasi ini langsung ke PostgreSQL.

## Environment variables

| Nama | Kegunaan |
| --- | --- |
| `DATABASE_URL` | Connection string PostgreSQL |
| `DATABASE_HOST` | Opsional; Compose mengatur host database ke alias jaringan privat |
| `JWT_SECRET` | Menandatangani token admin; minimal 32 karakter di production |
| `ADMIN_USERNAME` | Nama akun admin |
| `ADMIN_PASSWORD` | Password akun admin; minimal 16 karakter di production |
| `ADMIN_PATH` | Path admin; wajib disetel di production |
| `TRUST_PROXY` | Aktifkan pembacaan IP asli di belakang reverse proxy tepercaya |

Jangan masukkan `.env`, URL database, password, atau token ke GitHub. `.gitignore` mengecualikan file `.env`, sedangkan `.env.example` boleh di-commit.
