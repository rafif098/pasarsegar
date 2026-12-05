/**
 * Lightweight in-memory TTL cache for catalog and public store queries.
 */
class MemoryCache {
  constructor(defaultTtlSeconds = 60) {
    this.defaultTtlMs = defaultTtlSeconds * 1000;
    this.store = new Map();
    this.stats = {
      hits: 0,
      misses: 0,
      sets: 0,
      invalidations: 0,
    };
  }

  get(key) {
    const entry = this.store.get(key);
    if (!entry) {
      this.stats.misses += 1;
      return null;
    }
    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      this.stats.misses += 1;
      return null;
    }
    this.stats.hits += 1;
    return entry.value;
  }

  set(key, value, ttlSeconds) {
    const ttlMs = (ttlSeconds || this.defaultTtlMs / 1000) * 1000;
    this.store.set(key, {
      value,
      expiresAt: Date.now() + ttlMs,
    });
    this.stats.sets += 1;
  }

  del(key) {
    if (this.store.delete(key)) {
      this.stats.invalidations += 1;
    }
  }

  invalidatePrefix(prefix) {
    let removed = 0;
    for (const key of this.store.keys()) {
      if (key.startsWith(prefix)) {
        this.store.delete(key);
        removed += 1;
      }
    }
    if (removed > 0) {
      this.stats.invalidations += removed;
    }
    return removed;
  }

  clear() {
    const count = this.store.size;
    this.store.clear();
    this.stats.invalidations += count;
  }

  getStats() {
    const total = this.stats.hits + this.stats.misses;
    return {
      keys: this.store.size,
      hits: this.stats.hits,
      misses: this.stats.misses,
      sets: this.stats.sets,
      invalidations: this.stats.invalidations,
      hitRate: total > 0 ? Number(((this.stats.hits / total) * 100).toFixed(2)) : 0,
    };
  }
}

const ttl = Number(process.env.CACHE_TTL_SECONDS || 60);
const catalogCache = new MemoryCache(ttl);

module.exports = {
  MemoryCache,
  catalogCache,
};
