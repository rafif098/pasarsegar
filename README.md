# 🌱 PasarSegar — Marketplace Sayur & Buah Segar Langsung dari Petani

> Platform e-commerce agrikultur full-stack responsif (**Mobile & Desktop**) yang menghubungkan petani lokal terverifikasi langsung dengan keluarga dan dapur bisnis kuliner (F&B) secara transparan.

![React](https://img.shields.io/badge/Frontend-React%20%2B%20Vite-2E7D32?style=flat-square&logo=react)
![Node.js](https://img.shields.io/badge/Backend-Node.js%20%2B%20Express-339933?style=flat-square&logo=nodedotjs)
![PostgreSQL](https://img.shields.io/badge/Database-PostgreSQL-4169E1?style=flat-square&logo=postgresql&logoColor=white)
![TailwindCSS](https://img.shields.io/badge/Styling-Tailwind%20CSS-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)

---

## ✨ Fitur Utama

- **Multi-Role Marketplace:** Mendukung alur penuh untuk **Pembeli (Rumah Tangga & F&B)**, **Mitra Petani (Penjual)**, dan **Admin**.
- **Autentikasi Lengkap:** Login & registrasi dengan Email/Password (JWT), **Google OAuth 2.0**, serta pemisahan hak akses berbasis peran.
- **Katalog & Keranjang Responsif:** Pencarian produk segar, filter kategori, drawer keranjang belanja mobile-friendly, dan checkout multi-metode pembayaran (*E-Wallet, Transfer Bank, COD*).
- **Dashboard Mitra Petani & Admin:** Manajemen produk panen, pemrosesan pesanan, dompet/saldo transaksi, serta moderasi operasional.
- **Performa & Keamanan:** *In-memory catalog cache*, *API rate limiter*, validasi ketat `JWT_SECRET`, serta endpoint pemantauan `GET /api/health`.

---

## 🛠️ Tech Stack

| Layer | Teknologi |
| :--- | :--- |
| **Frontend** | React (Vite), HTML5, CSS3, Tailwind CSS, Lucide Icons |
| **Backend** | Node.js, Express.js, JWT Auth (`pembeli`, `penjual`, `admin`), Google OAuth 2.0, API Rate Limiter, In-Memory Catalog Cache |
| **Database** | PostgreSQL (berjalan lokal tanpa Docker) |
| **DevOps & Deploy** | GitHub Actions CI/CD (`.github/workflows/deploy.yml`), Nginx config (`nginx.conf`), endpoint monitoring `GET /api/health` |

---

## 🚀 Setup Lokal (Tanpa Docker)

### 1. Persiapan PostgreSQL Lokal
Pastikan service PostgreSQL aktif di `localhost:5432` dengan kredensial sesuai `backend/.env` (default `postgres:postgres`, database `pasarsegar`).

### 2. Backend Setup
```bash
cd backend
cp .env.example .env
# Isi JWT_SECRET (wajib minimal 32 karakter unik, bukan nilai default)
# Isi GOOGLE_CLIENT_ID jika mengaktifkan login Google
npm install
npm run db:setup   # Menjalankan migrasi schema.sql & seed data awal Indonesia
npm run dev        # Menjalankan API server di http://localhost:5000
```

### 3. Frontend Setup
```bash
cd frontend
cp .env.example .env
# Isi VITE_GOOGLE_CLIENT_ID (samakan dengan GOOGLE_CLIENT_ID di backend)
# Pastikan http://localhost:5173 (atau domain HTTPS produksi) terdaftar di Authorized JavaScript origins Google Cloud Console
npm install
npm run dev        # Menjalankan Vite dev server di http://localhost:5173
```

---

## 🔑 Akun Demo (Seed Data)

Kata sandi untuk semua akun demo: **`pasarsegar123`**  
*(Tombol masuk cepat hanya tampil pada mode development `npm run dev`.)*

| Peran | Email | Keterangan |
| :--- | :--- | :--- |
| **Pembeli Rumah Tangga** | `siti@pasarsegar.id` | Belanja kebutuhan dapur harian |
| **Pembeli Bisnis F&B** | `bistro@pasarsegar.id` | Pengadaan bahan baku restoran/kafe |
| **Mitra Petani (Penjual)** | `hendra@kebunlembang.id` | Kebun Lembang, Bandung Barat |
| **Mitra Petani (Penjual)** | `sri@tanimalang.id` | Tani Malang, Jawa Timur |
| **Admin** | `admin@pasarsegar.id` | Moderasi & operasional platform |
