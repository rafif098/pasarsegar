const express = require('express');
const db = require('../config/db');
const { catalogCache } = require('../utils/cache');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

router.use(authenticateToken, authorizeRoles('admin'));

// GET /api/admin/overview
router.get('/overview', async (req, res) => {
  try {
    const [buyers, sellers, products, orders] = await Promise.all([
      db.query("SELECT COUNT(*)::int AS total FROM pengguna WHERE role = 'pembeli'"),
      db.query('SELECT COUNT(*)::int AS total FROM penjual'),
      db.query('SELECT COUNT(*)::int AS total FROM produk'),
      db.query('SELECT COUNT(*)::int AS total, COALESCE(SUM(total_bayar), 0)::float8 AS gmv FROM pesanan'),
    ]);

    return res.json({
      success: true,
      data: {
        total_pembeli: buyers.rows[0].total,
        total_penjual: sellers.rows[0].total,
        total_produk: products.rows[0].total,
        total_pesanan: orders.rows[0].total,
        total_gmv: orders.rows[0].gmv,
        cache: catalogCache.getStats(),
      },
    });
  } catch (err) {
    console.error('Admin overview error:', err);
    return res.status(500).json({ success: false, message: 'Gagal memuat ringkasan admin.' });
  }
});

// GET /api/admin/sellers
router.get('/sellers', async (req, res) => {
  try {
    const result = await db.query(
      `SELECT id_penjual, nama_toko_mitra, nama_petani, email, lokasi_lahan, no_telpon, rating_penjual::float8 AS rating_penjual, status_verifikasi, created_at
       FROM penjual ORDER BY created_at DESC`
    );
    return res.json({ success: true, data: result.rows });
  } catch (err) {
    console.error('Admin sellers error:', err);
    return res.status(500).json({ success: false, message: 'Gagal memuat data mitra petani.' });
  }
});

// PUT /api/admin/sellers/:id/verify
router.put('/sellers/:id/verify', async (req, res) => {
  try {
    const sellerId = Number(req.params.id);
    const { status_verifikasi } = req.body;
    if (!['Menunggu', 'Terverifikasi', 'Ditolak'].includes(status_verifikasi)) {
      return res.status(400).json({ success: false, message: 'Status verifikasi tidak valid.' });
    }
    const result = await db.query(
      `UPDATE penjual SET status_verifikasi = $1 WHERE id_penjual = $2
       RETURNING id_penjual, nama_toko_mitra, status_verifikasi`,
      [status_verifikasi, sellerId]
    );
    if (result.rowCount === 0) {
      return res.status(404).json({ success: false, message: 'Mitra penjual tidak ditemukan.' });
    }
    await catalogCache.invalidatePrefix('catalog:');
    return res.json({ success: true, message: 'Status verifikasi diperbarui.', data: result.rows[0] });
  } catch (err) {
    console.error('Verify seller error:', err);
    return res.status(500).json({ success: false, message: 'Gagal memperbarui verifikasi.' });
  }
});

module.exports = router;
