const { getRedisClient, isRedisReady } = require('../config/redis');

/**
 * Safely retrieve a JSON value from Redis cache.
 * Returns null on cache miss or if Redis is unavailable.
 */
const getCache = async (key) => {
  if (!isRedisReady()) return null;

  try {
    const client = getRedisClient();
    const raw = await client.get(key);
    return raw ? JSON.parse(raw) : null;
  } catch (error) {
    console.warn(`Redis getCache error for "${key}": ${error.message}`);
    return null;
  }
};

/**
 * Safely store a JSON value in Redis cache with a TTL in seconds.
 */
const setCache = async (key, value, ttlSeconds = 300) => {
  if (!isRedisReady()) return false;

  try {
    const client = getRedisClient();
    await client.set(key, JSON.stringify(value), 'EX', ttlSeconds);
    return true;
  } catch (error) {
    console.warn(`Redis setCache error for "${key}": ${error.message}`);
    return false;
  }
};

/**
 * Delete a specific key from Redis cache.
 */
const deleteCache = async (key) => {
  if (!isRedisReady()) return false;

  try {
    const client = getRedisClient();
    await client.del(key);
    return true;
  } catch (error) {
    console.warn(`Redis deleteCache error for "${key}": ${error.message}`);
    return false;
  }
};

/**
 * Delete all keys matching a pattern (e.g., "dashboard:stats:*").
 */
const deleteCacheByPattern = async (pattern) => {
  if (!isRedisReady()) return false;

  try {
    const client = getRedisClient();
    const keys = await client.keys(pattern);
    if (keys.length > 0) {
      await client.del(...keys);
    }
    return true;
  } catch (error) {
    console.warn(`Redis deleteCacheByPattern error for "${pattern}": ${error.message}`);
    return false;
  }
};

module.exports = {
  getCache,
  setCache,
  deleteCache,
  deleteCacheByPattern
};
