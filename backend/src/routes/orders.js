const express = require('express');
const db = require('../config/db');
const { catalogCache } = require('../utils/cache');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');
const payment = require('../services/payment');

const router = express.Router();

const VALID_PAYMENT_METHODS = ['Transfer'] // 'Transfer' = bayar online lewat Midtrans; COD dimatikan dulu;

// POST /api/orders - Buyer checkout
router.post('/', authenticateToken, authorizeRoles('pembeli'), async (req, res) => {
  const { items, metode_pembayaran, alamat_pengiriman, catatan = '' } = req.body;

  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ success: false, message: 'Keranjang belanja kosong.' });
  }
  if (!VALID_PAYMENT_METHODS.includes(metode_pembayaran)) {
    return res.status(400).json({ success: false, message: 'Metode pembayaran tidak valid.' });
  }
  if (!alamat_pengiriman || !alamat_pengiriman.trim()) {
    return res.status(400).json({ success: false, message: 'Alamat pengiriman wajib diisi.' });
  }

  if (!payment.isConfigured()) {
    return res.status(503).json({ success: false, message: 'Pembayaran online belum dikonfigurasi.' });
  }

  const client = await db.pool.connect();
  let committed = false;
  try {
    await client.query('BEGIN');

    let totalBayar = 0;
    const verifiedItems = [];

    for (const item of items) {
      const productId = Number(item.id_produk);
      const qty = Number(item.jumlah_beli);
      if (!Number.isInteger(productId) || !Number.isInteger(qty) || qty <= 0) {
        throw new Error('INVALID_ITEM');
      }

      const prodRes = await client.query(
        'SELECT id_produk, nama_produk, harga::float8 AS harga, stok FROM produk WHERE id_produk = $1 FOR UPDATE',
        [productId]
      );
      if (prodRes.rowCount === 0) {
        throw new Error(`PRODUCT_NOT_FOUND:${productId}`);
      }
      const product = prodRes.rows[0];
      if (product.stok < qty) {
        throw new Error(`OUT_OF_STOCK:${product.nama_produk}`);
      }

      const subtotal = Number(product.harga) * qty;
      totalBayar += subtotal;
      verifiedItems.push({ id_produk: product.id_produk, jumlah_beli: qty, subtotal });

      await client.query('UPDATE produk SET stok = stok - $1, updated_at = NOW() WHERE id_produk = $2', [
        qty,
        product.id_produk,
      ]);
    }

    // Jika bayar menggunakan E-Wallet PasarSegar, validasi dan potong saldo pembeli
    if (metode_pembayaran === 'E-Wallet') {
      const walletRes = await client.query(
        'SELECT saldo::float8 AS saldo FROM pengguna WHERE id_pengguna = $1 FOR UPDATE',
        [req.user.id]
      );
      const currentSaldo = Number(walletRes.rows[0]?.saldo || 0);
      if (currentSaldo < totalBayar) {
        throw new Error('INSUFFICIENT_WALLET');
      }
      await client.query('UPDATE pengguna SET saldo = saldo - $1 WHERE id_pengguna = $2', [
        totalBayar,
        req.user.id,
      ]);
    }

    const orderRes = await client.query(
      `INSERT INTO pesanan (id_pengguna, total_bayar, status_pesanan, metode_pembayaran, alamat_pengiriman, catatan)
       VALUES ($1, $2, 'Menunggu', $3, $4, $5)
       RETURNING *`,
      [req.user.id, totalBayar, metode_pembayaran, alamat_pengiriman.trim(), catatan.trim()]
    );
    const order = orderRes.rows[0];

    if (metode_pembayaran === 'E-Wallet') {
      await client.query(
        `INSERT INTO transaksi_saldo (id_pengguna, id_pesanan, jenis_transaksi, nominal, metode_tujuan, status_transaksi)
         VALUES ($1, $2, 'Pembayaran Checkout', $3, 'Saldo PasarSegar', 'Berhasil')`,
        [req.user.id, order.id_pesanan, totalBayar]
      );
    }

    for (const item of verifiedItems) {
      await client.query(
        `INSERT INTO detail_pesanan (id_pesanan, id_produk, jumlah_beli, subtotal)
         VALUES ($1, $2, $3, $4)`,
        [order.id_pesanan, item.id_produk, item.jumlah_beli, item.subtotal]
      );
    }

    await client.query(
      `INSERT INTO pengiriman (id_pesanan, nama_kurir, no_resi, status_pengiriman)
       VALUES ($1, 'Menunggu Penugasan Kurir', '', 'Sedang Dikemas')`,
      [order.id_pesanan]
    );

    await client.query(
      `UPDATE pengguna SET alamat_pengiriman = $1 WHERE id_pengguna = $2 AND (alamat_pengiriman IS NULL OR alamat_pengiriman = '')`,
      [alamat_pengiriman.trim(), req.user.id]
    );

    const midtransOrderId = `PS-${order.id_pesanan}-${Date.now()}`;
    await client.query('UPDATE pesanan SET midtrans_order_id = $1 WHERE id_pesanan = $2', [midtransOrderId, order.id_pesanan]);

    await client.query('COMMIT');
    committed = true;
    await catalogCache.invalidatePrefix('catalog:');
    for (const item of verifiedItems) {
      await catalogCache.del(`product:${item.id_produk}`);
    }

    let paymentUrl;
    try {
      paymentUrl = await payment.createTransaction({ orderId: midtransOrderId, amount: Math.round(totalBayar) });
    } catch (err) {
      console.error('Buat transaksi Midtrans gagal:', err.message);
      await payment.cancelUnpaid(order.id_pesanan);
      return res.status(502).json({ success: false, message: 'Gagal menghubungi layanan pembayaran. Silakan coba lagi.' });
    }
    await db.query('UPDATE pesanan SET payment_url = $1 WHERE id_pesanan = $2', [paymentUrl, order.id_pesanan]);

    return res.status(201).json({
      success: true,
      message: 'Pesanan dibuat, lanjutkan pembayaran.',
      data: { ...order, total_bayar: Number(order.total_bayar), payment_url: paymentUrl },
    });
  } catch (err) {
    if (!committed) await client.query('ROLLBACK');
    if (err.message === 'INVALID_ITEM') {
      return res.status(400).json({ success: false, message: 'Data produk atau jumlah beli tidak valid.' });
    }
    if (err.message === 'INSUFFICIENT_WALLET') {
      return res.status(400).json({
        success: false,
        message: 'Saldo E-Wallet PasarSegar tidak mencukupi. Silakan Top Up terlebih dahulu di menu Akun.',
      });
    }
    if (err.message.startsWith('OUT_OF_STOCK:')) {
      const name = err.message.split(':')[1];
      return res.status(400).json({ success: false, message: `Stok tidak mencukupi untuk ${name}.` });
    }
    if (err.message.startsWith('PRODUCT_NOT_FOUND:')) {
      return res.status(404).json({ success: false, message: 'Produk tidak ditemukan.' });
    }
    console.error('Checkout error:', err);
    return res.status(500).json({ success: false, message: 'Gagal memproses checkout.' });
  } finally {
    client.release();
  }
});

// GET /api/orders/my - Buyer order history + delivery tracking + review info
router.get('/my', authenticateToken, authorizeRoles('pembeli'), async (req, res) => {
  try {
    const ordersRes = await db.query(
      `SELECT
        o.id_pesanan,
        o.tanggal_pesanan,
        o.total_bayar::float8 AS total_bayar,
        o.status_pesanan,
        o.metode_pembayaran,
        o.alamat_pengiriman,
        o.catatan,
        o.status_pembayaran,
        o.payment_url,
        pg.id_pengiriman,
        pg.nama_kurir,
        pg.no_resi,
        pg.status_pengiriman,
        pg.waktu_sampai
      FROM pesanan o
      LEFT JOIN pengiriman pg ON pg.id_pesanan = o.id_pesanan
      WHERE o.id_pengguna = $1
      ORDER BY o.tanggal_pesanan DESC`,
      [req.user.id]
    );

    const orderIds = ordersRes.rows.map((r) => r.id_pesanan);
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
        p.foto_url,
        p.id_penjual,
        j.nama_toko_mitra,
        u.id_ulasan,
        u.rating AS user_rating,
        u.komentar AS user_komentar
      FROM detail_pesanan d
      JOIN produk p ON d.id_produk = p.id_produk
      JOIN penjual j ON p.id_penjual = j.id_penjual
      LEFT JOIN ulasan u ON u.id_pesanan = d.id_pesanan AND u.id_produk = d.id_produk AND u.id_pengguna = $2
      WHERE d.id_pesanan = ANY($1::int[])`,
      [orderIds, req.user.id]
    );

    const itemsByOrder = new Map();
    for (const row of detailsRes.rows) {
      if (!itemsByOrder.has(row.id_pesanan)) itemsByOrder.set(row.id_pesanan, []);
      itemsByOrder.get(row.id_pesanan).push(row);
    }

    const orders = ordersRes.rows.map((order) => ({
      ...order,
      items: itemsByOrder.get(order.id_pesanan) || [],
    }));

    return res.json({ success: true, data: orders });
  } catch (err) {
    console.error('Fetch buyer orders error:', err);
    return res.status(500).json({ success: false, message: 'Gagal memuat daftar pesanan.' });
  }
});

// PUT /api/orders/:id/confirm - Buyer confirms delivery received & releases funds to Seller
router.put('/:id/confirm', authenticateToken, authorizeRoles('pembeli'), async (req, res) => {
  try {
    const orderId = Number(req.params.id);
    const client = await db.pool.connect();
    try {
      await client.query('BEGIN');
      const orderRes = await client.query(
        `UPDATE pesanan SET status_pesanan = 'Selesai'
         WHERE id_pesanan = $1 AND id_pengguna = $2 AND status_pesanan = 'Dikirim' AND status_pembayaran = 'Lunas'
         RETURNING id_pesanan`,
        [orderId, req.user.id]
      );
      if (orderRes.rowCount === 0) {
        await client.query('ROLLBACK');
        return res.status(404).json({ success: false, message: 'Pesanan belum bisa dikonfirmasi (harus lunas dan sudah dikirim).' });
      }
      await client.query(
        `UPDATE pengiriman
         SET status_pengiriman = 'Diterima', waktu_sampai = COALESCE(waktu_sampai, NOW())
         WHERE id_pesanan = $1`,
        [orderId]
      );

      // Teruskan dana hasil penjualan ke saldo_penjualan masing-masing Mitra Petani
      const sellerEarnings = await client.query(
        `SELECT p.id_penjual, SUM(d.subtotal)::float8 AS pendapatan
         FROM detail_pesanan d
         JOIN produk p ON p.id_produk = d.id_produk
         WHERE d.id_pesanan = $1
         GROUP BY p.id_penjual`,
        [orderId]
      );

      for (const row of sellerEarnings.rows) {
        await client.query(
          'UPDATE penjual SET saldo_penjualan = saldo_penjualan + $1 WHERE id_penjual = $2',
          [row.pendapatan, row.id_penjual]
        );
      }

      await client.query('COMMIT');
      return res.json({ success: true, message: 'Pesanan ditandai selesai. Dana diteruskan ke penjual & Anda dapat memberi ulasan.' });
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  } catch (err) {
    console.error('Confirm order error:', err);
    return res.status(500).json({ success: false, message: 'Gagal mengkonfirmasi penerimaan pesanan.' });
  }
});

// POST /api/orders/:id/check-payment - Tanya status terbaru ke Midtrans
router.post('/:id/check-payment', authenticateToken, authorizeRoles('pembeli'), async (req, res) => {
  try {
    const result = await db.query(
      `SELECT id_pesanan, midtrans_order_id,
              tanggal_pesanan < NOW() - make_interval(mins => $3) AS expired
       FROM pesanan WHERE id_pesanan = $1 AND id_pengguna = $2 AND midtrans_order_id IS NOT NULL`,
      [Number(req.params.id), req.user.id, payment.EXPIRY_MINUTES + 30]
    );
    if (result.rowCount === 0) {
      return res.status(404).json({ success: false, message: 'Pesanan tidak ditemukan.' });
    }
    await payment.syncOrder(result.rows[0]);
    return res.json({ success: true, message: 'Status pembayaran diperbarui.' });
  } catch (err) {
    console.error('Check payment error:', err);
    return res.status(502).json({ success: false, message: 'Gagal mengecek status pembayaran.' });
  }
});

// POST /api/orders/:id/reviews - Buyer submits review for a product in an order
router.post('/:id/reviews', authenticateToken, authorizeRoles('pembeli'), async (req, res) => {
  const orderId = Number(req.params.id);
  const { id_produk, rating, komentar = '' } = req.body;

  const numRating = Number(rating);
  if (!id_produk || !Number.isInteger(numRating) || numRating < 1 || numRating > 5) {
    return res.status(400).json({ success: false, message: 'Rating harus antara 1 hingga 5.' });
  }

  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');

    const verifyRes = await client.query(
      `SELECT p.id_penjual
       FROM pesanan o
       JOIN detail_pesanan d ON d.id_pesanan = o.id_pesanan
       JOIN produk p ON p.id_produk = d.id_produk
       WHERE o.id_pesanan = $1 AND o.id_pengguna = $2 AND d.id_produk = $3`,
      [orderId, req.user.id, Number(id_produk)]
    );

    if (verifyRes.rowCount === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ success: false, message: 'Produk tidak ditemukan dalam pesanan Anda.' });
    }

    const sellerId = verifyRes.rows[0].id_penjual;

    await client.query(
      `INSERT INTO ulasan (id_pesanan, id_produk, id_pengguna, id_penjual, rating, komentar)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (id_pesanan, id_produk, id_pengguna)
       DO UPDATE SET rating = EXCLUDED.rating, komentar = EXCLUDED.komentar, created_at = NOW()`,
      [orderId, Number(id_produk), req.user.id, sellerId, numRating, komentar.trim()]
    );

    await client.query(
      `UPDATE penjual
       SET rating_penjual = COALESCE((SELECT ROUND(AVG(rating)::numeric, 2) FROM ulasan WHERE id_penjual = $1), 5.00)
       WHERE id_penjual = $1`,
      [sellerId]
    );

    await client.query('COMMIT');
    await catalogCache.invalidatePrefix('catalog:');
    await catalogCache.del(`product:${Number(id_produk)}`);

    return res.status(201).json({ success: true, message: 'Terima kasih! Ulasan dan rating Anda telah tersimpan.' });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Submit review error:', err);
    return res.status(500).json({ success: false, message: 'Gagal menyimpan ulasan.' });
  } finally {
    client.release();
  }
});

module.exports = router;
