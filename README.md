# Arkarsa Nusantara Group

Website B2B dengan halaman publik, portal admin, Express API, dan PostgreSQL.

## Menjalankan secara lokal

1. Pasang Node.js LTS.
2. Salin `backend/.env.example` menjadi `backend/.env`.
3. Isi `DATABASE_URL`, `JWT_SECRET`, `ADMIN_USERNAME`, dan `ADMIN_PASSWORD` dengan nilai lokal Anda.
4. Jalankan:

   ```powershell
   npm ci --prefix backend
   npm start --prefix backend
   ```

5. Buka `http://localhost:5000/` untuk homepage. Secara lokal admin tersedia di `http://localhost:5000/admin.html`, kecuali `ADMIN_PATH` diatur di `.env`.

Server membuat tabel yang dibutuhkan saat pertama berjalan dan membuat atau menyinkronkan akun admin dari environment. Database baru memulai harga pada `0`; masuk ke admin dan isi harga sebelum demo ditayangkan.

## Menjalankan backend dalam Docker

PostgreSQL dan backend terhubung lewat Docker network eksternal `arkarsa-db-private`. PostgreSQL tidak perlu menerbitkan port ke host; backend membaca kredensial dari `backend/.env` dan memakai alias jaringan `arkarsa-postgres-db`.

```powershell
docker start arkarsa-postgres-private
docker compose up --build -d
```

Homepage tersedia di `http://localhost:5001/` dan admin lokal di `http://localhost:5001/admin.html` (atau gunakan nilai `ADMIN_PATH`). Port `5001` dipakai agar tidak berbenturan dengan server Node yang mungkin berjalan langsung di host. Jika port itu terpakai, jalankan dengan `APP_PORT=5002` atau pilih port lain.

Di PowerShell, port alternatif dapat dipilih seperti ini:

```powershell
$env:APP_PORT = "5002"
docker compose up -d
```

## Demo di Render

Repository root harus tetap menjadi root service. Backend membaca konten publik dari `frontend/site-content.json` dan menyajikan halaman serta aset dari folder `frontend/`.

1. Buat repository GitHub privat dan hubungkan ke Render.
2. Buat Web Service dari repository. Render dapat membaca `render.yaml` untuk build dan start command.
3. Isi nilai rahasia yang diminta di Environment:
   - `DATABASE_URL`: connection string PostgreSQL untuk database demo.
   - `ADMIN_USERNAME`: nama akun demo yang tidak dipakai di tempat lain.
   - `ADMIN_PASSWORD`: password unik minimal 16 karakter.
   - `ADMIN_PATH`: path unik, misalnya `/ops-` diikuti rangkaian acak yang panjang.
4. `JWT_SECRET` dibuat oleh Render Blueprint. Jangan menggantinya dengan nilai yang tersimpan di repository.
5. Setelah deploy, buka `https://<service>.onrender.com/<ADMIN_PATH>` untuk admin dan isi harga dari dashboard.

Untuk Render Free, Web Service akan tidur setelah tidak ada trafik selama 15 menit dan biasanya perlu waktu untuk aktif kembali saat kunjungan berikutnya. Database PostgreSQL Free hanya berlaku 30 hari; siapkan PostgreSQL berbayar atau provider lain bila demo harus tetap menyimpan data setelah masa tersebut.

`ADMIN_PATH` mengurangi pemindaian acak, tetapi bukan pengganti autentikasi. API tetap memerlukan kredensial dan token; endpoint login juga membatasi delapan kegagalan per alamat IP dalam 15 menit. Untuk demo publik yang perlu pembatasan identitas, tambahkan Cloudflare Access atau gerbang identitas sejenis di depan halaman admin dan endpoint admin.

Gunakan database demo terpisah dari database operasional. Jangan masukkan `.env`, database URL, password, atau token ke GitHub.

GitHub Pages hanya menyajikan file statis, sehingga tidak dapat menjalankan Express API atau menghubungkan aplikasi ini langsung ke PostgreSQL. Repository tetap dapat berada di GitHub sementara seluruh aplikasi dijalankan sebagai satu Render Web Service.

## Rahasia yang diperlukan

| Nama | Kegunaan |
| --- | --- |
| `DATABASE_URL` | Koneksi PostgreSQL |
| `DATABASE_HOST` | Opsional; host override saat backend berjalan dalam container Docker |
| `JWT_SECRET` | Menandatangani token sesi admin |
| `ADMIN_USERNAME` | Nama akun admin |
| `ADMIN_PASSWORD` | Password admin, disimpan sebagai hash di PostgreSQL |
| `ADMIN_PATH` | Path halaman admin; opsional lokal, gunakan path acak di demo |
| `TRUST_PROXY` | Aktifkan pembacaan alamat IP asli di belakang reverse proxy tepercaya |

## Struktur proyek

```text
Arkarsa-Nusantara-Group/
|-- frontend/             # Homepage, portal admin, CSS, JavaScript, dan aset publik
|-- backend/      # Express API, koneksi PostgreSQL, dan konfigurasi Node.js
|-- .gitignore
|-- render.yaml
`-- README.md
```
