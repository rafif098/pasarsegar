const express = require('express');
const bcrypt = require('bcryptjs');
const db = require('../config/db');
const { generateToken, authenticateToken } = require('../middleware/auth');
const { rateLimit } = require('../middleware/rateLimit');

const router = express.Router();

const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 20 });
router.use(['/login', '/register'], authLimiter);

// Register Pembeli (Buyer)
router.post('/register/pembeli', async (req, res) => {
  try {
    const { nama_lengkap, email, password, no_telpon, alamat_pengiriman } = req.body;
    if (!nama_lengkap || !email || !password || !no_telpon) {
      return res.status(400).json({
        success: false,
        message: 'Nama lengkap, email, kata sandi, dan nomor telepon wajib diisi.',
      });
    }

    const existing = await db.query('SELECT id_pengguna FROM pengguna WHERE email = $1', [email.toLowerCase()]);
    if (existing.rowCount > 0) {
      return res.status(409).json({ success: false, message: 'Email sudah terdaftar sebagai pembeli.' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const result = await db.query(
      `INSERT INTO pengguna (nama_lengkap, email, password_hash, no_telpon, alamat_pengiriman, role)
       VALUES ($1, $2, $3, $4, $5, 'pembeli')
       RETURNING id_pengguna, nama_lengkap, email, no_telpon, alamat_pengiriman, role, created_at`,
      [nama_lengkap.trim(), email.toLowerCase().trim(), passwordHash, no_telpon.trim(), (alamat_pengiriman || '').trim()]
    );

    const user = result.rows[0];
    const token = generateToken({
      id: user.id_pengguna,
      email: user.email,
      role: user.role,
      nama: user.nama_lengkap,
    });

    return res.status(201).json({
      success: true,
      message: 'Registrasi pembeli berhasil.',
      token,
      user: { ...user, id: user.id_pengguna },
    });
  } catch (err) {
    console.error('Register pembeli error:', err);
    return res.status(500).json({ success: false, message: 'Gagal mendaftarkan pembeli.' });
  }
});

// Register Penjual (Farmer / Seller)
router.post('/register/penjual', async (req, res) => {
  try {
    const { nama_toko_mitra, nama_petani, email, password, lokasi_lahan, no_telpon } = req.body;
    if (!nama_toko_mitra || !nama_petani || !email || !password || !lokasi_lahan || !no_telpon) {
      return res.status(400).json({
        success: false,
        message: 'Semua field profil toko petani wajib diisi.',
      });
    }

    const existing = await db.query('SELECT id_penjual FROM penjual WHERE email = $1', [email.toLowerCase()]);
    if (existing.rowCount > 0) {
      return res.status(409).json({ success: false, message: 'Email sudah terdaftar sebagai mitra petani.' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const result = await db.query(
      `INSERT INTO penjual (nama_toko_mitra, nama_petani, email, password_hash, lokasi_lahan, no_telpon, rating_penjual, status_verifikasi)
       VALUES ($1, $2, $3, $4, $5, $6, 5.00, 'Menunggu')
       RETURNING id_penjual, nama_toko_mitra, nama_petani, email, lokasi_lahan, no_telpon, rating_penjual, status_verifikasi, created_at`,
      [
        nama_toko_mitra.trim(),
        nama_petani.trim(),
        email.toLowerCase().trim(),
        passwordHash,
        lokasi_lahan.trim(),
        no_telpon.trim(),
      ]
    );

    const seller = result.rows[0];
    const token = generateToken({
      id: seller.id_penjual,
      email: seller.email,
      role: 'penjual',
      nama: seller.nama_petani,
      toko: seller.nama_toko_mitra,
    });

    return res.status(201).json({
      success: true,
      message: 'Registrasi mitra petani berhasil.',
      token,
      user: { ...seller, id: seller.id_penjual, role: 'penjual' },
    });
  } catch (err) {
    console.error('Register penjual error:', err);
    return res.status(500).json({ success: false, message: 'Gagal mendaftarkan mitra petani.' });
  }
});

// Unified Login (pembeli, penjual, admin)
router.post('/login', async (req, res) => {
  try {
    const { email, password, loginAs } = req.body;
    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email dan kata sandi wajib diisi.' });
    }

    const normalizedEmail = email.toLowerCase().trim();

    if (loginAs === 'penjual') {
      const sellerRes = await db.query('SELECT * FROM penjual WHERE email = $1', [normalizedEmail]);
      if (sellerRes.rowCount === 0) {
        return res.status(401).json({ success: false, message: 'Email atau kata sandi mitra petani salah.' });
      }
      const seller = sellerRes.rows[0];
      const valid = await bcrypt.compare(password, seller.password_hash);
      if (!valid) {
        return res.status(401).json({ success: false, message: 'Email atau kata sandi mitra petani salah.' });
      }
      const { password_hash, ...safeSeller } = seller;
      const token = generateToken({
        id: seller.id_penjual,
        email: seller.email,
        role: 'penjual',
        nama: seller.nama_petani,
        toko: seller.nama_toko_mitra,
      });
      return res.json({
        success: true,
        token,
        user: { ...safeSeller, id: seller.id_penjual, role: 'penjual' },
      });
    }

    // Check pengguna first (pembeli or admin)
    const userRes = await db.query('SELECT * FROM pengguna WHERE email = $1', [normalizedEmail]);
    if (userRes.rowCount > 0) {
      const user = userRes.rows[0];
      const valid = await bcrypt.compare(password, user.password_hash);
      if (!valid) {
        return res.status(401).json({ success: false, message: 'Email atau kata sandi salah.' });
      }
      const { password_hash, ...safeUser } = user;
      const token = generateToken({
        id: user.id_pengguna,
        email: user.email,
        role: user.role,
        nama: user.nama_lengkap,
      });
      return res.json({
        success: true,
        token,
        user: { ...safeUser, id: user.id_pengguna },
      });
    }

    // Fallback check penjual if loginAs wasn't explicitly set
    if (!loginAs) {
      const sellerRes = await db.query('SELECT * FROM penjual WHERE email = $1', [normalizedEmail]);
      if (sellerRes.rowCount > 0) {
        const seller = sellerRes.rows[0];
        const valid = await bcrypt.compare(password, seller.password_hash);
        if (!valid) {
          return res.status(401).json({ success: false, message: 'Email atau kata sandi salah.' });
        }
        const { password_hash, ...safeSeller } = seller;
        const token = generateToken({
          id: seller.id_penjual,
          email: seller.email,
          role: 'penjual',
          nama: seller.nama_petani,
          toko: seller.nama_toko_mitra,
        });
        return res.json({
          success: true,
          token,
          user: { ...safeSeller, id: seller.id_penjual, role: 'penjual' },
        });
      }
    }

    return res.status(401).json({ success: false, message: 'Akun tidak ditemukan.' });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ success: false, message: 'Terjadi kesalahan saat masuk.' });
  }
});

// Get current profile
router.get('/me', authenticateToken, async (req, res) => {
  try {
    if (req.user.role === 'penjual') {
      const result = await db.query(
        `SELECT id_penjual, nama_toko_mitra, nama_petani, email, lokasi_lahan, no_telpon, rating_penjual, status_verifikasi, created_at
         FROM penjual WHERE id_penjual = $1`,
        [req.user.id]
      );
      if (result.rowCount === 0) {
        return res.status(404).json({ success: false, message: 'Profil penjual tidak ditemukan.' });
      }
      return res.json({ success: true, user: { ...result.rows[0], id: result.rows[0].id_penjual, role: 'penjual' } });
    }

    const result = await db.query(
      `SELECT id_pengguna, nama_lengkap, email, no_telpon, alamat_pengiriman, role, created_at
       FROM pengguna WHERE id_pengguna = $1`,
      [req.user.id]
    );
    if (result.rowCount === 0) {
      return res.status(404).json({ success: false, message: 'Profil pengguna tidak ditemukan.' });
    }
    return res.json({ success: true, user: { ...result.rows[0], id: result.rows[0].id_pengguna } });
  } catch (err) {
    console.error('Fetch me error:', err);
    return res.status(500).json({ success: false, message: 'Gagal memuat profil.' });
  }
});

// Update profile / delivery address
router.put('/profile', authenticateToken, async (req, res) => {
  try {
    if (req.user.role === 'penjual') {
      const { nama_toko_mitra, nama_petani, lokasi_lahan, no_telpon } = req.body;
      const result = await db.query(
        `UPDATE penjual
         SET nama_toko_mitra = COALESCE($1, nama_toko_mitra),
             nama_petani = COALESCE($2, nama_petani),
             lokasi_lahan = COALESCE($3, lokasi_lahan),
             no_telpon = COALESCE($4, no_telpon)
         WHERE id_penjual = $5
         RETURNING id_penjual, nama_toko_mitra, nama_petani, email, lokasi_lahan, no_telpon, rating_penjual, status_verifikasi`,
        [nama_toko_mitra, nama_petani, lokasi_lahan, no_telpon, req.user.id]
      );
      return res.json({
        success: true,
        message: 'Profil toko petani diperbarui.',
        user: { ...result.rows[0], id: result.rows[0].id_penjual, role: 'penjual' },
      });
    }

    const { nama_lengkap, no_telpon, alamat_pengiriman } = req.body;
    const result = await db.query(
      `UPDATE pengguna
       SET nama_lengkap = COALESCE($1, nama_lengkap),
           no_telpon = COALESCE($2, no_telpon),
           alamat_pengiriman = COALESCE($3, alamat_pengiriman)
       WHERE id_pengguna = $4
       RETURNING id_pengguna, nama_lengkap, email, no_telpon, alamat_pengiriman, role, created_at`,
      [nama_lengkap, no_telpon, alamat_pengiriman, req.user.id]
    );
    return res.json({
      success: true,
      message: 'Profil & alamat pengiriman diperbarui.',
      user: { ...result.rows[0], id: result.rows[0].id_pengguna },
    });
  } catch (err) {
    console.error('Update profile error:', err);
    return res.status(500).json({ success: false, message: 'Gagal memperbarui profil.' });
  }
});

// Tambahkan di bagian atas backend/src/routes/auth.js
const crypto = require('crypto');
const { OAuth2Client } = require('google-auth-library');

// Tambahkan sebelum `module.exports = router;` di backend/src/routes/auth.js
const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

// Google OAuth Login (pembeli atau penjual terdaftar)
router.post('/google', async (req, res) => {
  try {
    const { credential, role } = req.body;
    if (!credential) {
      return res.status(400).json({ success: false, message: 'Credential Google wajib dikirim.' });
    }

    const clientId = process.env.GOOGLE_CLIENT_ID;
    if (!clientId) {
      return res.status(500).json({ success: false, message: 'GOOGLE_CLIENT_ID belum dikonfigurasi di server.' });
    }

    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: clientId,
    });
    const payload = ticket.getPayload();

    if (!payload || !payload.email || !payload.email_verified) {
      return res.status(401).json({ success: false, message: 'Token Google tidak valid atau email belum terverifikasi.' });
    }

    const normalizedEmail = payload.email.toLowerCase().trim();
    const fullName = (payload.name || normalizedEmail.split('@')[0]).trim();

    if (role === 'penjual') {
      const sellerRes = await db.query('SELECT * FROM penjual WHERE email = $1', [normalizedEmail]);
      if (sellerRes.rowCount === 0) {
        return res.status(404).json({
          success: false,
          message: 'Email Google ini belum terdaftar sebagai mitra petani. Silakan daftar akun mitra petani terlebih dahulu.',
        });
      }

      const seller = sellerRes.rows[0];
      const { password_hash, ...safeSeller } = seller;
      const token = generateToken({
        id: seller.id_penjual,
        email: seller.email,
        role: 'penjual',
        nama: seller.nama_petani,
        toko: seller.nama_toko_mitra,
      });

      return res.json({
        success: true,
        token,
        user: { ...safeSeller, id: seller.id_penjual, role: 'penjual' },
      });
    }

    let userRes = await db.query('SELECT * FROM pengguna WHERE email = $1', [normalizedEmail]);
    let user;

    if (userRes.rowCount > 0) {
      user = userRes.rows[0];
    } else {
      const randomPassword = crypto.randomBytes(32).toString('hex');
      const passwordHash = await bcrypt.hash(randomPassword, 10);
      const insertRes = await db.query(
        `INSERT INTO pengguna (nama_lengkap, email, password_hash, no_telpon, alamat_pengiriman, role)
         VALUES ($1, $2, $3, $4, $5, 'pembeli')
         RETURNING id_pengguna, nama_lengkap, email, no_telpon, alamat_pengiriman, role, created_at`,
        [fullName, normalizedEmail, passwordHash, '-', '']
      );
      user = insertRes.rows[0];
    }

    const { password_hash, ...safeUser } = user;
    const token = generateToken({
      id: user.id_pengguna,
      email: user.email,
      role: user.role,
      nama: user.nama_lengkap,
    });

    return res.json({
      success: true,
      token,
      user: { ...safeUser, id: user.id_pengguna },
    });
  } catch (err) {
    console.error('Google auth error:', err);
    return res.status(401).json({ success: false, message: 'Gagal memverifikasi login Google.' });
  }
});

module.exports = router;
