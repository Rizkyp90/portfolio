# Portfolio + CMS Admin

Portfolio React (Vite + Tailwind) dengan panel admin untuk mengelola semua konten:
**Projects** (tambah/edit/hapus, upload gambar, urutan, draft/publish), **Profil & Konten**
(hero, about, foto, CV, kontak, sosial media), **Skills**, **Experience & Education**, dan ganti password.

## Arsitektur
- `src/` – frontend (portfolio publik di `/`, admin di `/admin`, di-code-split).
- `server/` – API Express + **MySQL** (mysql2). Tabel dibuat otomatis (`settings`, `projects`, `skills`, `experience`).
- Gambar & CV hasil upload disimpan di folder `data/uploads/`.
- Saat database masih kosong, otomatis diisi konten portfolio awal (`server/seed/`).

## Konfigurasi database (env)
Semua lewat environment variable: `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` (lihat `.env.example`).
Database `DB_NAME` harus sudah ada (tabel dibuat otomatis). Contoh manual:
```sql
CREATE DATABASE portfolio CHARACTER SET utf8mb4;
CREATE USER 'portfolio'@'%' IDENTIFIED BY 'password';
GRANT ALL ON portfolio.* TO 'portfolio'@'%';
```

## Menjalankan (development)
```bash
npm install
cp .env.example .env     # DB_HOST=localhost, dst.
npm run dev:all          # frontend :5173 + API :3001
```
Buka http://localhost:5173 dan admin di http://localhost:5173/admin
(login awal: `ADMIN_USER` / `ADMIN_PASSWORD` dari `.env`; bila kosong `admin` / `admin123` — segera ganti).

## Menjalankan (production, Docker)
```bash
cp .env.example .env     # isi password DB & ADMIN_PASSWORD
docker compose up -d --build
```
Website: http://SERVER:5175 · Admin: http://SERVER:5175/admin

Compose menyertakan container MySQL 8. Untuk MySQL eksternal, hapus service `mysql` di `docker-compose.yml` dan isi `DB_*` di `.env`.

Tanpa Docker: `npm ci && npm run build && npm start` (dengan env `DB_*` ter-set; `npm start` otomatis membaca `.env`).

### Penting
- **Backup database MySQL dan folder `data/`** (gambar upload). Keduanya harus dipertahankan saat update.
- `ADMIN_USER` / `ADMIN_PASSWORD` hanya dipakai saat akun admin belum ada di database. Setelah itu ganti password
  lewat menu **Pengaturan** (mengganti password otomatis mengeluarkan semua sesi lain).
- Pakai HTTPS di production (mis. Caddy/nginx/Traefik di depan) dan set `TRUST_PROXY=true`.
- Login dibatasi 10 percobaan / 15 menit per IP; upload hanya gambar (png/jpg/webp/gif/avif) & PDF, maks 10 MB.

## Environment variable
| Nama | Default | Keterangan |
|---|---|---|
| `PORT` | 3001 (Docker: 5175) | Port server |
| `DB_HOST` `DB_PORT` `DB_USER` `DB_PASSWORD` `DB_NAME` | localhost / 3306 / root / – / portfolio | Koneksi MySQL |
| `DATA_DIR` | `./data` | Lokasi file upload |
| `ADMIN_USER` / `ADMIN_PASSWORD` | `admin` / `admin123` | Kredensial awal |
| `JWT_SECRET` | auto (di DB) | Secret sesi login |
| `TRUST_PROXY` | – | `true` bila di belakang reverse proxy |

## API singkat
`GET /api/portfolio` (publik) · `POST /api/auth/login|logout` · `/api/admin/{projects,skills,experience}` (CRUD + `PUT /order`) ·
`PUT /api/admin/profile` · `POST /api/admin/upload?kind=image|cv`
