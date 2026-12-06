const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const dotenv = require('dotenv');

dotenv.config();

const db = require('./config/db');
const { catalogCache } = require('./utils/cache');
const authRoutes = require('./routes/auth');
const productRoutes = require('./routes/products');
const orderRoutes = require('./routes/orders');
const sellerRoutes = require('./routes/seller');
const adminRoutes = require('./routes/admin');
const walletRoutes = require('./routes/wallet');
const paymentRoutes = require('./routes/payments');
const payment = require('./services/payment');

if (process.env.NODE_ENV === 'production' && !process.env.CORS_ORIGIN) {
  throw new Error('CORS_ORIGIN wajib diisi di production.');
}

const app = express();
// Percaya header X-Forwarded-For hanya dari reverse proxy lokal (Nginx)
app.set('trust proxy', 'loopback');
const PORT = Number(process.env.PORT || 5000);

app.use(helmet({ crossOriginResourcePolicy: false }));
app.use(
  cors({
    origin: process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',') : true,
    credentials: true,
  })
);
app.use(express.json({ limit: '2mb' }));
app.use(morgan('dev'));

// Monitoring / Healthcheck Endpoint
app.get('/api/health', async (req, res) => {
  const start = Date.now();
  try {
    await db.query('SELECT 1');
    return res.json({
      status: 'ok',
      service: 'PasarSegar API',
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.floor(process.uptime()),
      database: {
        connected: true,
        latencyMs: Date.now() - start,
      },
      cache: (typeof catalogCache?.getStats === "function" ? catalogCache.getStats() : { hitRate: 0, status: "unavailable" }),
    });
  } catch (err) {
    return res.status(503).json({
      status: 'degraded',
      service: 'PasarSegar API',
      timestamp: new Date().toISOString(),
      database: {
        connected: false,
        error: err.message,
      },
      cache: (typeof catalogCache?.getStats === "function" ? catalogCache.getStats() : { hitRate: 0, status: "unavailable" }),
    });
  }
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/seller', sellerRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/wallet', walletRoutes);
app.use('/api/payments', paymentRoutes);

app.use((req, res) => {
  res.status(404).json({ success: false, message: `Endpoint ${req.originalUrl} tidak ditemukan.` });
});

app.use((err, req, res, _next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ success: false, message: 'Terjadi kesalahan internal server.' });
});

if (require.main === module) {
  if (payment.isConfigured()) {
    setInterval(() => payment.sweepUnpaid().catch((err) => console.error('Sweep pembayaran:', err.message)), 5 * 60 * 1000).unref();
  }
  app.listen(PORT, () => {
    console.log(`PasarSegar backend running on http://localhost:${PORT}`);
  });
}

module.exports = app;
