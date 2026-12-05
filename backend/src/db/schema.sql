-- PasarSegar PostgreSQL Database Schema (Multi-User ERD)

CREATE TABLE IF NOT EXISTS pengguna (
  id_pengguna SERIAL PRIMARY KEY,
  nama_lengkap VARCHAR(120) NOT NULL,
  email VARCHAR(150) UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  no_telpon VARCHAR(30) NOT NULL,
  alamat_pengiriman TEXT NOT NULL DEFAULT '',
  role VARCHAR(20) NOT NULL DEFAULT 'pembeli' CHECK (role IN ('pembeli', 'admin')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS penjual (
  id_penjual SERIAL PRIMARY KEY,
  nama_toko_mitra VARCHAR(150) NOT NULL,
  nama_petani VARCHAR(120) NOT NULL,
  email VARCHAR(150) UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  lokasi_lahan VARCHAR(180) NOT NULL,
  no_telpon VARCHAR(30) NOT NULL,
  rating_penjual NUMERIC(3, 2) NOT NULL DEFAULT 5.00,
  status_verifikasi VARCHAR(30) NOT NULL DEFAULT 'Terverifikasi' CHECK (status_verifikasi IN ('Menunggu', 'Terverifikasi', 'Ditolak')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS produk (
  id_produk SERIAL PRIMARY KEY,
  id_penjual INTEGER NOT NULL REFERENCES penjual(id_penjual) ON DELETE CASCADE,
  nama_produk VARCHAR(150) NOT NULL,
  kategori VARCHAR(30) NOT NULL CHECK (kategori IN ('Buah', 'Sayur', 'Paket Hemat')),
  harga NUMERIC(12, 2) NOT NULL CHECK (harga >= 0),
  stok INTEGER NOT NULL DEFAULT 0 CHECK (stok >= 0),
  satuan VARCHAR(20) NOT NULL CHECK (satuan IN ('kg', 'ikat', 'paket')),
  deskripsi_produk TEXT NOT NULL DEFAULT '',
  foto_url TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS pesanan (
  id_pesanan SERIAL PRIMARY KEY,
  id_pengguna INTEGER NOT NULL REFERENCES pengguna(id_pengguna) ON DELETE CASCADE,
  tanggal_pesanan TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  total_bayar NUMERIC(12, 2) NOT NULL CHECK (total_bayar >= 0),
  status_pesanan VARCHAR(30) NOT NULL DEFAULT 'Menunggu' CHECK (status_pesanan IN ('Menunggu', 'Diproses', 'Dikirim', 'Selesai')),
  metode_pembayaran VARCHAR(30) NOT NULL CHECK (metode_pembayaran IN ('E-Wallet', 'Transfer', 'COD')),
  alamat_pengiriman TEXT NOT NULL DEFAULT '',
  catatan TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS detail_pesanan (
  id_detail SERIAL PRIMARY KEY,
  id_pesanan INTEGER NOT NULL REFERENCES pesanan(id_pesanan) ON DELETE CASCADE,
  id_produk INTEGER NOT NULL REFERENCES produk(id_produk) ON DELETE RESTRICT,
  jumlah_beli INTEGER NOT NULL CHECK (jumlah_beli > 0),
  subtotal NUMERIC(12, 2) NOT NULL CHECK (subtotal >= 0)
);

CREATE TABLE IF NOT EXISTS pengiriman (
  id_pengiriman SERIAL PRIMARY KEY,
  id_pesanan INTEGER UNIQUE NOT NULL REFERENCES pesanan(id_pesanan) ON DELETE CASCADE,
  nama_kurir VARCHAR(100) NOT NULL DEFAULT 'Kurir PasarSegar',
  no_resi VARCHAR(80) NOT NULL DEFAULT '',
  status_pengiriman VARCHAR(30) NOT NULL DEFAULT 'Sedang Dikemas' CHECK (status_pengiriman IN ('Sedang Dikemas', 'Di Jalan', 'Diterima')),
  waktu_sampai TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS ulasan (
  id_ulasan SERIAL PRIMARY KEY,
  id_pesanan INTEGER NOT NULL REFERENCES pesanan(id_pesanan) ON DELETE CASCADE,
  id_produk INTEGER NOT NULL REFERENCES produk(id_produk) ON DELETE CASCADE,
  id_pengguna INTEGER NOT NULL REFERENCES pengguna(id_pengguna) ON DELETE CASCADE,
  id_penjual INTEGER NOT NULL REFERENCES penjual(id_penjual) ON DELETE CASCADE,
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  komentar TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (id_pesanan, id_produk, id_pengguna)
);

CREATE INDEX IF NOT EXISTS idx_produk_kategori ON produk(kategori);
CREATE INDEX IF NOT EXISTS idx_produk_penjual ON produk(id_penjual);
CREATE INDEX IF NOT EXISTS idx_pesanan_pengguna ON pesanan(id_pengguna);
CREATE INDEX IF NOT EXISTS idx_detail_pesanan_order ON detail_pesanan(id_pesanan);
CREATE INDEX IF NOT EXISTS idx_ulasan_produk ON ulasan(id_produk);
CREATE INDEX IF NOT EXISTS idx_ulasan_penjual ON ulasan(id_penjual);
