const express = require('express');
const db = require('../config/db');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

// Public: list verified partner farmer stores
router.get('/stores', async (req, res) => {
  try {
    const result = await db.query(
      `SELECT
        j.id_penjual,
        j.nama_toko_mitra,
        j.nama_petani,
        j.lokasi_lahan,
        j.rating_penjual::float8 AS rating_penjual,
        j.status_verifikasi,
        COUNT(p.id_produk)::int AS jumlah_produk
      FROM penjual j
      LEFT JOIN produk p ON p.id_penjual = j.id_penjual AND p.stok > 0
      GROUP BY j.id_penjual
      ORDER BY j.rating_penjual DESC`
    );
    return res.json({ success: true, data: result.rows });
  } catch (err) {
    console.error('Fetch stores error:', err);
    return res.status(500).json({ success: false, message: 'Gagal memuat daftar mitra petani.' });
  }
});

// Seller: overview dashboard metrics
router.get('/overview', authenticateToken, authorizeRoles('penjual'), async (req, res) => {
  try {
    const sellerId = req.user.id;

    const [profileRes, statsRes, todayRes, productStatsRes] = await Promise.all([
      db.query(
        `SELECT id_penjual, nama_toko_mitra, nama_petani, email, lokasi_lahan, no_telpon, rating_penjual::float8 AS rating_penjual, status_verifikasi
         FROM penjual WHERE id_penjual = $1`,
        [sellerId]
      ),
      db.query(
        `SELECT
          COUNT(DISTINCT o.id_pesanan)::int AS total_pesanan,
          COUNT(DISTINCT CASE WHEN o.status_pesanan = 'Menunggu' THEN o.id_pesanan END)::int AS pesanan_menunggu,
          COUNT(DISTINCT CASE WHEN o.status_pesanan = 'Diproses' THEN o.id_pesanan END)::int AS pesanan_diproses,
          COUNT(DISTINCT CASE WHEN o.status_pesanan = 'Dikirim' THEN o.id_pesanan END)::int AS pesanan_dikirim,
          COUNT(DISTINCT CASE WHEN o.status_pesanan = 'Selesai' THEN o.id_pesanan END)::int AS pesanan_selesai,
          COALESCE(SUM(CASE WHEN o.status_pembayaran = 'Lunas' THEN d.subtotal ELSE 0 END), 0)::float8 AS total_pendapatan,
          COALESCE(SUM(CASE WHEN o.status_pesanan = 'Selesai' AND o.status_pembayaran = 'Lunas' THEN d.subtotal ELSE 0 END), 0)::float8 AS saldo_cair,
          COALESCE(SUM(CASE WHEN o.status_pesanan != 'Selesai' AND o.status_pembayaran = 'Lunas' THEN d.subtotal ELSE 0 END), 0)::float8 AS saldo_tertahan
        FROM detail_pesanan d
        JOIN produk p ON d.id_produk = p.id_produk
        JOIN pesanan o ON d.id_pesanan = o.id_pesanan
        WHERE p.id_penjual = $1`,
        [sellerId]
      ),
      db.query(
        `SELECT
          COUNT(DISTINCT o.id_pesanan)::int AS pesanan_hari_ini,
          COALESCE(SUM(d.subtotal), 0)::float8 AS penjualan_hari_ini
        FROM detail_pesanan d
        JOIN produk p ON d.id_produk = p.id_produk
        JOIN pesanan o ON d.id_pesanan = o.id_pesanan
        WHERE p.id_penjual = $1 AND o.status_pembayaran = 'Lunas' AND o.tanggal_pesanan >= CURRENT_DATE`,
        [sellerId]
      ),
      db.query(
        `SELECT
          COUNT(*)::int AS total_produk,
          COUNT(CASE WHEN stok <= 10 THEN 1 END)::int AS stok_menipis
        FROM produk WHERE id_penjual = $1`,
        [sellerId]
      ),
    ]);

    return res.json({
      success: true,
      data: {
        store: profileRes.rows[0],
        metrics: {
          ...statsRes.rows[0],
          ...todayRes.rows[0],
          ...productStatsRes.rows[0],
        },
      },
    });
  } catch (err) {
    console.error('Seller overview error:', err);
    return res.status(500).json({ success: false, message: 'Gagal memuat ringkasan toko.' });
  }
});

// Seller: incoming orders containing seller's products
router.get('/orders', authenticateToken, authorizeRoles('penjual'), async (req, res) => {
  try {
    const sellerId = req.user.id;
    const ordersRes = await db.query(
      `SELECT DISTINCT
        o.id_pesanan,
        o.tanggal_pesanan,
        o.status_pesanan,
        o.metode_pembayaran,
        o.status_pembayaran,
        o.alamat_pengiriman,
        o.catatan,
        g.nama_lengkap AS nama_pembeli,
        g.no_telpon AS telpon_pembeli,
        pg.nama_kurir,
        pg.no_resi,
        pg.status_pengiriman,
        pg.waktu_sampai
      FROM pesanan o
      JOIN detail_pesanan d ON d.id_pesanan = o.id_pesanan
      JOIN produk p ON p.id_produk = d.id_produk
      JOIN pengguna g ON g.id_pengguna = o.id_pengguna
      LEFT JOIN pengiriman pg ON pg.id_pesanan = o.id_pesanan
      WHERE p.id_penjual = $1
      ORDER BY o.tanggal_pesanan DESC`,
      [sellerId]
    );

    const orderIds = ordersRes.rows.map((o) => o.id_pesanan);
    if (orderIds.length === 0) {
      return res.json({ success: true, data: [] });
    }

    const detailsRes = await db.query(
      `SELECT
        d.id_detail,
        d.id_pesanan,
        d.id_produk,
        d.jumlah_beli,
        d.subtotal::float8 AS subtotal,
        p.nama_produk,
        p.satuan,
        p.foto_url
      FROM detail_pesanan d
      JOIN produk p ON p.id_produk = d.id_produk
      WHERE d.id_pesanan = ANY($1::int[]) AND p.id_penjual = $2`,
      [orderIds, sellerId]
    );

    const itemsByOrder = new Map();
    for (const row of detailsRes.rows) {
      if (!itemsByOrder.has(row.id_pesanan)) itemsByOrder.set(row.id_pesanan, []);
      itemsByOrder.get(row.id_pesanan).push(row);
    }

    const data = ordersRes.rows.map((o) => {
      const items = itemsByOrder.get(o.id_pesanan) || [];
      const subtotalToko = items.reduce((sum, item) => sum + item.subtotal, 0);
      return { ...o, items, subtotal_toko: subtotalToko };
    });

    return res.json({ success: true, data });
  } catch (err) {
    console.error('Seller orders error:', err);
    return res.status(500).json({ success: false, message: 'Gagal memuat pesanan masuk.' });
  }
});

// Seller: update order status & assign courier/tracking number
router.put('/orders/:id/status', authenticateToken, authorizeRoles('penjual'), async (req, res) => {
  const orderId = Number(req.params.id);
  const { status_pesanan, nama_kurir, no_resi, status_pengiriman } = req.body;

  const validOrderStatus = ['Diproses', 'Dikirim']; // 'Selesai' hanya lewat konfirmasi pembeli
  const validShipStatus = ['Sedang Dikemas', 'Di Jalan'];

  if (status_pesanan && !validOrderStatus.includes(status_pesanan)) {
    return res.status(400).json({ success: false, message: 'Status pesanan tidak valid.' });
  }
  if (status_pengiriman && !validShipStatus.includes(status_pengiriman)) {
    return res.status(400).json({ success: false, message: 'Status pengiriman tidak valid.' });
  }

  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');

    // Verify seller owns at least one item in this order
    const check = await client.query(
      `SELECT 1 FROM detail_pesanan d
       JOIN produk p ON p.id_produk = d.id_produk
       WHERE d.id_pesanan = $1 AND p.id_penjual = $2 LIMIT 1`,
      [orderId, req.user.id]
    );
    if (check.rowCount === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ success: false, message: 'Pesanan tidak ditemukan untuk toko Anda.' });
    }

    const orderState = await client.query(
      'SELECT status_pesanan, status_pembayaran FROM pesanan WHERE id_pesanan = $1 FOR UPDATE',
      [orderId]
    );
    const state = orderState.rows[0];
    if (state.status_pembayaran !== 'Lunas' || ['Selesai', 'Dibatalkan'].includes(state.status_pesanan)) {
      await client.query('ROLLBACK');
      return res.status(409).json({ success: false, message: 'Pesanan belum lunas atau sudah ditutup.' });
    }

    let derivedShipStatus = status_pengiriman || null;
    if (!derivedShipStatus && status_pesanan) {
      if (status_pesanan === 'Diproses' || status_pesanan === 'Menunggu') derivedShipStatus = 'Sedang Dikemas';
      else if (status_pesanan === 'Dikirim') derivedShipStatus = 'Di Jalan';
      else if (status_pesanan === 'Selesai') derivedShipStatus = 'Diterima';
    }

    if (status_pesanan) {
      await client.query('UPDATE pesanan SET status_pesanan = $1 WHERE id_pesanan = $2', [status_pesanan, orderId]);
    }

    await client.query(
      `UPDATE pengiriman
       SET nama_kurir = COALESCE($1, nama_kurir),
           no_resi = COALESCE($2, no_resi),
           status_pengiriman = COALESCE($3, status_pengiriman),
           waktu_sampai = CASE WHEN $3 = 'Diterima' THEN COALESCE(waktu_sampai, NOW()) ELSE waktu_sampai END
       WHERE id_pesanan = $4`,
      [nama_kurir || null, no_resi != null ? no_resi : null, derivedShipStatus, orderId]
    );

    await client.query('COMMIT');
    return res.json({ success: true, message: 'Status pesanan dan pengiriman berhasil diperbarui.' });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Update order status error:', err);
    return res.status(500).json({ success: false, message: 'Gagal memperbarui status pesanan.' });
  } finally {
    client.release();
  }
});

// Seller: buyer reviews for seller's products
router.get('/reviews', authenticateToken, authorizeRoles('penjual'), async (req, res) => {
  try {
    const result = await db.query(
      `SELECT
        u.id_ulasan,
        u.rating,
        u.komentar,
        u.created_at,
        p.nama_produk,
        g.nama_lengkap AS nama_pembeli
      FROM ulasan u
      JOIN produk p ON u.id_produk = p.id_produk
      JOIN pengguna g ON u.id_pengguna = g.id_pengguna
      WHERE u.id_penjual = $1
      ORDER BY u.created_at DESC`,
      [req.user.id]
    );
    return res.json({ success: true, data: result.rows });
  } catch (err) {
    console.error('Seller reviews error:', err);
    return res.status(500).json({ success: false, message: 'Gagal memuat ulasan pembeli.' });
  }
});

module.exports = router;
