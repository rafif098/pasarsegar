# PasarSegar — Marketplace Sayur & Buah Segar Langsung dari Petani

Aplikasi web full-stack responsif (Mobile & Desktop) yang menghubungkan petani lokal langsung dengan konsumen rumah tangga dan bisnis kuliner (F&B).

## Tech Stack
- **Frontend:** React (Vite), HTML5, CSS3, Tailwind CSS, Lucide Icons
- **Backend:** Node.js, Express.js, JWT Auth (`pembeli`, `penjual`, `admin`), In-Memory Catalog Cache
- **Database:** PostgreSQL (berjalan lokal tanpa Docker)
- **Ops:** GitHub Actions CI/CD (`.github/workflows/deploy.yml`), Nginx config (`nginx.conf`), endpoint monitoring `GET /api/health`

## Setup Lokal (Tanpa Docker)

### 1. Persiapan PostgreSQL Lokal
Pastikan service PostgreSQL aktif di `localhost:5432` dengan kredensial sesuai `backend/.env` (default `postgres:postgres`, database `pasarsegar`).

### 2. Backend Setup
```bash
cd backend
cp .env.example .env   # lalu isi JWT_SECRET
npm install
npm run db:setup   # Menjalankan migrasi schema.sql & seed data awal Indonesia
npm run dev        # Menjalankan API server di http://localhost:5000
```

### 3. Frontend Setup
```bash
cd frontend
cp .env.example .env
npm install
npm run dev        # Menjalankan Vite dev server di http://localhost:5173
```

## Akun Demo (Seed Data)
Kata sandi semua akun demo: `pasarsegar123`
- **Pembeli Rumah Tangga:** `siti@pasarsegar.id`
- **Pembeli Bisnis F&B:** `bistro@pasarsegar.id`
- **Mitra Petani (Penjual):** `hendra@kebunlembang.id` / `sri@tanimalang.id`
- **Admin:** `admin@pasarsegar.id`
