const redisClient = require('../config/redis');

const DEFAULT_TTL = 300;

const catalogCache = {
  async get(key) {
    if (!redisClient.isReady) return null;
    try {
      const data = await redisClient.get(key);
      return data ? JSON.parse(data) : null;
    } catch {
      return null;
    }
  },

  async set(key, value, ttlSeconds = DEFAULT_TTL) {
    if (!redisClient.isReady) return;
    try {
      await redisClient.setEx(key, ttlSeconds, JSON.stringify(value));
    } catch {}
  },

  async del(key) {
    if (!redisClient.isReady) return;
    try {
      await redisClient.del(key);
    } catch {}
  },

  async invalidatePrefix(prefix) {
    if (!redisClient.isReady) return;
    try {
      const keys = await redisClient.keys(`${prefix}*`);
      if (keys.length > 0) {
        await redisClient.del(keys);
      }
    } catch {}
  },
};

module.exports = { catalogCache };
