const express = require('express');
const db = require('../config/db');
const { catalogCache } = require('../utils/cache');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

router.use(authenticateToken, authorizeRoles('admin'));

// GET /api/admin/overview
router.get('/overview', async (req, res) => {
  try {
    const colCheck = await db.query(
      `SELECT 1 FROM information_schema.columns
       WHERE table_name = 'pengguna' AND column_name = 'role'`
    );
    const buyerQuery =
      colCheck.rowCount > 0
        ? "SELECT COUNT(*)::int AS total FROM pengguna WHERE role = 'pembeli'"
        : 'SELECT COUNT(*)::int AS total FROM pengguna';

    const [buyers, sellers, products, orders] = await Promise.all([
      db.query(buyerQuery),
      db.query('SELECT COUNT(*)::int AS total FROM penjual'),
      db.query('SELECT COUNT(*)::int AS total FROM produk'),
      db.query('SELECT COUNT(*)::int AS total, COALESCE(SUM(total_bayar) FILTER (WHERE status_pembayaran = \'Lunas\'), 0)::float8 AS gmv FROM pesanan'),
    ]);

    return res.json({
      success: true,
      data: {
        total_pembeli: buyers.rows[0].total,
        total_penjual: sellers.rows[0].total,
        total_produk: products.rows[0].total,
        total_pesanan: orders.rows[0].total,
        total_gmv: orders.rows[0].gmv,
        cache: typeof catalogCache?.getStats === "function" ? catalogCache.getStats() : { hitRate: 0, status: "unavailable" },
      },
    });
  } catch (err) {
    console.error('Admin overview error:', err);
    return res.status(500).json({
      success: false,
      message: "Gagal memuat ringkasan admin.",
    });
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
    return res.status(500).json({
      success: false,
      message: "Gagal memuat data mitra petani.",
    });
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

// PUT /api/admin/products/:id - Admin moderates product
router.put('/products/:id', async (req, res) => {
  try {
    const productId = Number(req.params.id);
    const { nama_produk, kategori, harga, stok, satuan, deskripsi_produk } = req.body;
    const result = await db.query(
      `UPDATE produk
       SET nama_produk = COALESCE($1, nama_produk),
           kategori = COALESCE($2, kategori),
           harga = COALESCE($3, harga),
           stok = COALESCE($4, stok),
           satuan = COALESCE($5, satuan),
           deskripsi_produk = COALESCE($6, deskripsi_produk),
           updated_at = NOW()
       WHERE id_produk = $7
       RETURNING *, harga::float8 AS harga`,
      [
        nama_produk ? nama_produk.trim() : null,
        kategori || null,
        harga != null ? Number(harga) : null,
        stok != null ? Number(stok) : null,
        satuan || null,
        deskripsi_produk != null ? deskripsi_produk.trim() : null,
        productId,
      ]
    );
    if (result.rowCount === 0) {
      return res.status(404).json({ success: false, message: 'Produk tidak ditemukan.' });
    }
    await catalogCache.invalidatePrefix('catalog:');
    await catalogCache.del(`product:${productId}`);
    return res.json({ success: true, message: 'Produk berhasil dimoderasi.', data: result.rows[0] });
  } catch (err) {
    console.error('Admin update product error:', err);
    return res.status(500).json({ success: false, message: 'Gagal memperbarui produk.' });
  }
});

// DELETE /api/admin/products/:id - Admin removes product
router.delete('/products/:id', async (req, res) => {
  try {
    const productId = Number(req.params.id);
    const usedInOrders = await db.query('SELECT 1 FROM detail_pesanan WHERE id_produk = $1 LIMIT 1', [productId]);
    if (usedInOrders.rowCount > 0) {
      await db.query('UPDATE produk SET stok = 0, updated_at = NOW() WHERE id_produk = $1', [productId]);
      await catalogCache.invalidatePrefix('catalog:');
      await catalogCache.del(`product:${productId}`);
      return res.json({ success: true, message: 'Produk memiliki riwayat pesanan; stok dinonaktifkan menjadi 0.' });
    }
    const result = await db.query('DELETE FROM produk WHERE id_produk = $1 RETURNING id_produk', [productId]);
    if (result.rowCount === 0) {
      return res.status(404).json({ success: false, message: 'Produk tidak ditemukan.' });
    }
    await catalogCache.invalidatePrefix('catalog:');
    await catalogCache.del(`product:${productId}`);
    return res.json({ success: true, message: 'Produk berhasil dihapus oleh admin.' });
  } catch (err) {
    console.error('Admin delete product error:', err);
    return res.status(500).json({ success: false, message: 'Gagal menghapus produk.' });
  }
});

module.exports = router;
