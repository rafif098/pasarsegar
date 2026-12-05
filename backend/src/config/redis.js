const { createClient } = require('redis');

const redisClient = createClient({
  url: process.env.REDIS_URL || 'redis://127.0.0.1:6379',
  socket: {
    reconnectStrategy: (retries) => (retries > 3 ? false : retries * 500),
  },
});

redisClient.on('error', (err) => {
  console.warn('[Redis] Tidak terhubung, menggunakan fallback:', err.message);
});

(async () => {
  try {
    await redisClient.connect();
    console.log('[Redis] Terhubung ke server cache');
  } catch (err) {
    console.warn('[Redis] Gagal koneksi awal, berjalan tanpa cache.');
  }
})();

module.exports = redisClient;
