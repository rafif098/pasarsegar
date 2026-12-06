const express = require('express');
const db = require('../config/db');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

// Mutasi saldo dimatikan sampai terhubung ke payment gateway
router.post('*', (req, res) =>
  res.status(503).json({ success: false, message: 'Fitur saldo sementara dinonaktifkan.' })
);

// GET /api/wallet/me - Cek saldo & riwayat mutasi Pembeli
router.get('/me', authenticateToken, authorizeRoles('pembeli', 'admin'), async (req, res) => {
  try {
    const userRes = await db.query(
      'SELECT id_pengguna, nama_lengkap, saldo::float8 AS saldo FROM pengguna WHERE id_pengguna = $1',
      [req.user.id]
    );
    if (userRes.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Pengguna tidak ditemukan.' });
    }

    const historyRes = await db.query(
      `SELECT id_transaksi, id_pesanan, jenis_transaksi, nominal::float8 AS nominal, metode_tujuan, status_transaksi, created_at
       FROM transaksi_saldo
       WHERE id_pengguna = $1
       ORDER BY created_at DESC
       LIMIT 30`,
      [req.user.id]
    );

    return res.json({
      success: true,
      data: {
        saldo: Number(userRes.rows[0].saldo || 0),
        riwayat: historyRes.rows,
      },
    });
  } catch (err) {
    console.error('Wallet me error:', err);
    return res.status(500).json({ success: false, message: 'Gagal memuat data saldo.' });
  }
});

// POST /api/wallet/topup - Top Up Saldo E-Wallet Pembeli
router.post('/topup', authenticateToken, authorizeRoles('pembeli', 'admin'), async (req, res) => {
  const nominal = Number(req.body.nominal);
  const metodeTujuan = String(req.body.metode_tujuan || 'Transfer Bank').trim();

  if (!nominal || nominal < 10000) {
    return res.status(400).json({ success: false, message: 'Nominal top up minimal Rp10.000.' });
  }

  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');

    const updateRes = await client.query(
      'UPDATE pengguna SET saldo = saldo + $1 WHERE id_pengguna = $2 RETURNING saldo::float8 AS saldo',
      [nominal, req.user.id]
    );

    await client.query(
      `INSERT INTO transaksi_saldo (id_pengguna, jenis_transaksi, nominal, metode_tujuan, status_transaksi)
       VALUES ($1, 'Top Up', $2, $3, 'Berhasil')`,
      [req.user.id, nominal, metodeTujuan]
    );

    const historyRes = await client.query(
      `SELECT id_transaksi, id_pesanan, jenis_transaksi, nominal::float8 AS nominal, metode_tujuan, status_transaksi, created_at
       FROM transaksi_saldo
       WHERE id_pengguna = $1
       ORDER BY created_at DESC
       LIMIT 30`,
      [req.user.id]
    );

    await client.query('COMMIT');
    return res.json({
      success: true,
      message: 'Top up saldo berhasil.',
      data: {
        saldo: Number(updateRes.rows[0].saldo),
        riwayat: historyRes.rows,
      },
    });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Topup error:', err);
    return res.status(500).json({ success: false, message: 'Gagal memproses top up saldo.' });
  } finally {
    client.release();
  }
});

// POST /api/wallet/withdraw - Tarik Dana E-Wallet Pembeli
router.post('/withdraw', authenticateToken, authorizeRoles('pembeli', 'admin'), async (req, res) => {
  const nominal = Number(req.body.nominal);
  const metodeTujuan = String(req.body.metode_tujuan || 'Rekening Bank').trim();

  if (!nominal || nominal < 10000) {
    return res.status(400).json({ success: false, message: 'Nominal penarikan minimal Rp10.000.' });
  }

  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');

    const userRes = await client.query(
      'SELECT saldo::float8 AS saldo FROM pengguna WHERE id_pengguna = $1 FOR UPDATE',
      [req.user.id]
    );
    const currentSaldo = Number(userRes.rows[0]?.saldo || 0);
    if (currentSaldo < nominal) {
      await client.query('ROLLBACK');
      return res.status(400).json({ success: false, message: 'Saldo tidak mencukupi untuk penarikan dana.' });
    }

    const updateRes = await client.query(
      'UPDATE pengguna SET saldo = saldo - $1 WHERE id_pengguna = $2 RETURNING saldo::float8 AS saldo',
      [nominal, req.user.id]
    );

    await client.query(
      `INSERT INTO transaksi_saldo (id_pengguna, jenis_transaksi, nominal, metode_tujuan, status_transaksi)
       VALUES ($1, 'Tarik Dana', $2, $3, 'Berhasil')`,
      [req.user.id, nominal, metodeTujuan]
    );

    const historyRes = await client.query(
      `SELECT id_transaksi, id_pesanan, jenis_transaksi, nominal::float8 AS nominal, metode_tujuan, status_transaksi, created_at
       FROM transaksi_saldo
       WHERE id_pengguna = $1
       ORDER BY created_at DESC
       LIMIT 30`,
      [req.user.id]
    );

    await client.query('COMMIT');
    return res.json({
      success: true,
      message: 'Penarikan dana berhasil diproses.',
      data: {
        saldo: Number(updateRes.rows[0].saldo),
        riwayat: historyRes.rows,
      },
    });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Withdraw error:', err);
    return res.status(500).json({ success: false, message: 'Gagal memproses penarikan dana.' });
  } finally {
    client.release();
  }
});

// GET /api/wallet/seller - Cek Saldo Penjualan Mitra Petani
router.get('/seller', authenticateToken, authorizeRoles('penjual'), async (req, res) => {
  try {
    const sellerRes = await db.query(
      'SELECT id_penjual, nama_toko_mitra, saldo_penjualan::float8 AS saldo_penjualan FROM penjual WHERE id_penjual = $1',
      [req.user.id]
    );
    if (sellerRes.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Data penjual tidak ditemukan.' });
    }

    const historyRes = await db.query(
      `SELECT id_transaksi, id_pesanan, jenis_transaksi, nominal::float8 AS nominal, metode_tujuan, status_transaksi, created_at
       FROM transaksi_saldo
       WHERE id_penjual = $1
       ORDER BY created_at DESC
       LIMIT 30`,
      [req.user.id]
    );

    return res.json({
      success: true,
      data: {
        saldo_penjualan: Number(sellerRes.rows[0].saldo_penjualan || 0),
        riwayat: historyRes.rows,
      },
    });
  } catch (err) {
    console.error('Seller wallet error:', err);
    return res.status(500).json({ success: false, message: 'Gagal memuat saldo penjualan.' });
  }
});

// POST /api/wallet/seller/withdraw - Mencairkan Saldo Penjualan Mitra Petani
router.post('/seller/withdraw', authenticateToken, authorizeRoles('penjual'), async (req, res) => {
  const nominal = Number(req.body.nominal);
  const metodeTujuan = String(req.body.metode_tujuan || 'Rekening Mitra Petani').trim();

  if (!nominal || nominal < 10000) {
    return res.status(400).json({ success: false, message: 'Nominal pencairan minimal Rp10.000.' });
  }

  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');

    const sellerRes = await client.query(
      'SELECT saldo_penjualan::float8 AS saldo_penjualan FROM penjual WHERE id_penjual = $1 FOR UPDATE',
      [req.user.id]
    );
    const currentSaldo = Number(sellerRes.rows[0]?.saldo_penjualan || 0);
    if (currentSaldo < nominal) {
      await client.query('ROLLBACK');
      return res.status(400).json({ success: false, message: 'Saldo penjualan tidak mencukupi.' });
    }

    const updateRes = await client.query(
      'UPDATE penjual SET saldo_penjualan = saldo_penjualan - $1 WHERE id_penjual = $2 RETURNING saldo_penjualan::float8 AS saldo_penjualan',
      [nominal, req.user.id]
    );

    await client.query(
      `INSERT INTO transaksi_saldo (id_penjual, jenis_transaksi, nominal, metode_tujuan, status_transaksi)
       VALUES ($1, 'Pencairan Saldo', $2, $3, 'Berhasil')`,
      [req.user.id, nominal, metodeTujuan]
    );

    const historyRes = await client.query(
      `SELECT id_transaksi, id_pesanan, jenis_transaksi, nominal::float8 AS nominal, metode_tujuan, status_transaksi, created_at
       FROM transaksi_saldo
       WHERE id_penjual = $1
       ORDER BY created_at DESC
       LIMIT 30`,
      [req.user.id]
    );

    await client.query('COMMIT');
    return res.json({
      success: true,
      message: 'Pencairan saldo penjualan berhasil diproses.',
      data: {
        saldo_penjualan: Number(updateRes.rows[0].saldo_penjualan),
        riwayat: historyRes.rows,
      },
    });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Seller withdraw error:', err);
    return res.status(500).json({ success: false, message: 'Gagal mencairkan saldo penjualan.' });
  } finally {
    client.release();
  }
});

module.exports = router;
