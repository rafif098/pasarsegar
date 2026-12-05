const express = require('express');
const db = require('../config/db');
const { catalogCache } = require('../utils/cache');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

const VALID_CATEGORIES = ['Buah', 'Sayur', 'Paket Hemat'];
const VALID_UNITS = ['kg', 'ikat', 'paket'];

// GET /api/products - Public catalog with in-memory caching
router.get('/', async (req, res) => {
  try {
    const { search = '', kategori = '', sort = 'newest', sellerId = '' } = req.query;
    const cacheKey = `catalog:${kategori}:${search.toLowerCase().trim()}:${sort}:${sellerId}`;

    const cached = await catalogCache.get(cacheKey);
    if (cached) {
      return res.json({
        success: true,
        cached: true,
        data: cached,
      });
    }

    const conditions = [];
    const params = [];

    if (kategori && kategori !== 'Semua') {
      params.push(kategori);
      conditions.push(`p.kategori = $${params.length}`);
    }

    if (sellerId) {
      params.push(Number(sellerId));
      conditions.push(`p.id_penjual = $${params.length}`);
    }

    if (search.trim()) {
      params.push(`%${search.trim()}%`);
      conditions.push(
        `(p.nama_produk ILIKE $${params.length} OR p.deskripsi_produk ILIKE $${params.length} OR j.nama_toko_mitra ILIKE $${params.length} OR j.lokasi_lahan ILIKE $${params.length})`
      );
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    let orderBy = 'p.created_at DESC, p.id_produk DESC';
    if (sort === 'price_asc') orderBy = 'p.harga ASC';
    else if (sort === 'price_desc') orderBy = 'p.harga DESC';
    else if (sort === 'rating') orderBy = 'j.rating_penjual DESC, p.id_produk DESC';

    const query = `
      SELECT
        p.id_produk,
        p.id_penjual,
        p.nama_produk,
        p.kategori,
        p.harga::float8 AS harga,
        p.stok,
        p.satuan,
        p.deskripsi_produk,
        p.foto_url,
        p.created_at,
        j.nama_toko_mitra,
        j.nama_petani,
        j.lokasi_lahan,
        j.rating_penjual::float8 AS rating_penjual,
        j.status_verifikasi,
        COALESCE(ROUND(AVG(u.rating)::numeric, 1), j.rating_penjual)::float8 AS rating_produk,
        COUNT(u.id_ulasan)::int AS jumlah_ulasan
      FROM produk p
      JOIN penjual j ON p.id_penjual = j.id_penjual
      LEFT JOIN ulasan u ON u.id_produk = p.id_produk
      ${whereClause}
      GROUP BY p.id_produk, j.id_penjual
      ORDER BY ${orderBy}
    `;

    const result = await db.query(query, params);
    await catalogCache.set(cacheKey, result.rows);

    return res.json({
      success: true,
      cached: false,
      data: result.rows,
    });
  } catch (err) {
    console.error('Fetch products error:', err);
    return res.status(500).json({ success: false, message: 'Gagal memuat katalog produk.' });
  }
});

// GET /api/products/:id - Product detail + farmer origin + reviews
router.get('/:id', async (req, res) => {
  try {
    const productId = Number(req.params.id);
    if (!Number.isInteger(productId) || productId <= 0) {
      return res.status(400).json({ success: false, message: 'ID produk tidak valid.' });
    }

    const cacheKey = `product:${productId}`;
    const cached = await catalogCache.get(cacheKey);
    if (cached) {
      return res.json({ success: true, cached: true, data: cached });
    }

    const productRes = await db.query(
      `SELECT
        p.id_produk,
        p.id_penjual,
        p.nama_produk,
        p.kategori,
        p.harga::float8 AS harga,
        p.stok,
        p.satuan,
        p.deskripsi_produk,
        p.foto_url,
        p.created_at,
        j.nama_toko_mitra,
        j.nama_petani,
        j.lokasi_lahan,
        j.no_telpon AS telpon_penjual,
        j.rating_penjual::float8 AS rating_penjual,
        j.status_verifikasi
      FROM produk p
      JOIN penjual j ON p.id_penjual = j.id_penjual
      WHERE p.id_produk = $1`,
      [productId]
    );

    if (productRes.rowCount === 0) {
      return res.status(404).json({ success: false, message: 'Produk tidak ditemukan.' });
    }

    const reviewsRes = await db.query(
      `SELECT
        u.id_ulasan,
        u.rating,
        u.komentar,
        u.created_at,
        g.nama_lengkap AS nama_pembeli
      FROM ulasan u
      JOIN pengguna g ON u.id_pengguna = g.id_pengguna
      WHERE u.id_produk = $1
      ORDER BY u.created_at DESC`,
      [productId]
    );

    const payload = {
      ...productRes.rows[0],
      ulasan: reviewsRes.rows,
    };

    await catalogCache.set(cacheKey, payload);
    return res.json({ success: true, cached: false, data: payload });
  } catch (err) {
    console.error('Fetch product detail error:', err);
    return res.status(500).json({ success: false, message: 'Gagal memuat detail produk.' });
  }
});

// POST /api/products - Seller creates produce
router.post('/', authenticateToken, authorizeRoles('penjual'), async (req, res) => {
  try {
    const { nama_produk, kategori, harga, stok, satuan, deskripsi_produk, foto_url } = req.body;

    if (!nama_produk || !VALID_CATEGORIES.includes(kategori) || harga == null || stok == null || !VALID_UNITS.includes(satuan)) {
      return res.status(400).json({
        success: false,
        message: 'Data produk tidak lengkap atau kategori/satuan tidak valid.',
      });
    }

    const result = await db.query(
      `INSERT INTO produk (id_penjual, nama_produk, kategori, harga, stok, satuan, deskripsi_produk, foto_url)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *, harga::float8 AS harga`,
      [
        req.user.id,
        nama_produk.trim(),
        kategori,
        Number(harga),
        Number(stok),
        satuan,
        (deskripsi_produk || '').trim(),
        (foto_url || '/images/products/sayur-default.svg').trim(),
      ]
    );

    await catalogCache.invalidatePrefix('catalog:');
    return res.status(201).json({
      success: true,
      message: 'Produk berhasil ditambahkan ke katalog.',
      data: result.rows[0],
    });
  } catch (err) {
    console.error('Create product error:', err);
    return res.status(500).json({ success: false, message: 'Gagal menambahkan produk.' });
  }
});

// PUT /api/products/:id - Seller updates own produce
router.put('/:id', authenticateToken, authorizeRoles('penjual'), async (req, res) => {
  try {
    const productId = Number(req.params.id);
    const { nama_produk, kategori, harga, stok, satuan, deskripsi_produk, foto_url } = req.body;

    if (kategori && !VALID_CATEGORIES.includes(kategori)) {
      return res.status(400).json({ success: false, message: 'Kategori tidak valid.' });
    }
    if (satuan && !VALID_UNITS.includes(satuan)) {
      return res.status(400).json({ success: false, message: 'Satuan tidak valid.' });
    }

    const result = await db.query(
      `UPDATE produk
       SET nama_produk = COALESCE($1, nama_produk),
           kategori = COALESCE($2, kategori),
           harga = COALESCE($3, harga),
           stok = COALESCE($4, stok),
           satuan = COALESCE($5, satuan),
           deskripsi_produk = COALESCE($6, deskripsi_produk),
           foto_url = COALESCE($7, foto_url),
           updated_at = NOW()
       WHERE id_produk = $8 AND id_penjual = $9
       RETURNING *, harga::float8 AS harga`,
      [
        nama_produk ? nama_produk.trim() : null,
        kategori || null,
        harga != null ? Number(harga) : null,
        stok != null ? Number(stok) : null,
        satuan || null,
        deskripsi_produk != null ? deskripsi_produk.trim() : null,
        foto_url ? foto_url.trim() : null,
        productId,
        req.user.id,
      ]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ success: false, message: 'Produk tidak ditemukan atau bukan milik toko Anda.' });
    }

    await catalogCache.invalidatePrefix('catalog:');
    await catalogCache.del(`product:${productId}`);

    return res.json({
      success: true,
      message: 'Produk berhasil diperbarui.',
      data: result.rows[0],
    });
  } catch (err) {
    console.error('Update product error:', err);
    return res.status(500).json({ success: false, message: 'Gagal memperbarui produk.' });
  }
});

// DELETE /api/products/:id - Seller deletes own produce
router.delete('/:id', authenticateToken, authorizeRoles('penjual'), async (req, res) => {
  try {
    const productId = Number(req.params.id);

    const usedInOrders = await db.query('SELECT 1 FROM detail_pesanan WHERE id_produk = $1 LIMIT 1', [productId]);
    if (usedInOrders.rowCount > 0) {
      // Soft-zero stock if already referenced by historical orders
      const updated = await db.query(
        'UPDATE produk SET stok = 0, updated_at = NOW() WHERE id_produk = $1 AND id_penjual = $2 RETURNING id_produk',
        [productId, req.user.id]
      );
      if (updated.rowCount === 0) {
        return res.status(404).json({ success: false, message: 'Produk tidak ditemukan.' });
      }
      await catalogCache.invalidatePrefix('catalog:');
      await catalogCache.del(`product:${productId}`);
      return res.json({
        success: true,
        message: 'Produk memiliki riwayat pesanan sehingga stok dinonaktifkan menjadi 0.',
      });
    }

    const result = await db.query('DELETE FROM produk WHERE id_produk = $1 AND id_penjual = $2 RETURNING id_produk', [
      productId,
      req.user.id,
    ]);
    if (result.rowCount === 0) {
      return res.status(404).json({ success: false, message: 'Produk tidak ditemukan atau bukan milik Anda.' });
    }

    await catalogCache.invalidatePrefix('catalog:');
    await catalogCache.del(`product:${productId}`);
    return res.json({ success: true, message: 'Produk berhasil dihapus.' });
  } catch (err) {
    console.error('Delete product error:', err);
    return res.status(500).json({ success: false, message: 'Gagal menghapus produk.' });
  }
});

module.exports = router;
