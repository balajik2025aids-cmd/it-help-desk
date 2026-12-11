const Redis = require('ioredis');

let redisClient = null;
let redisAvailable = false;

/**
 * Initialize Redis client.
 * Redis is strictly used for caching; if Redis is unavailable or misconfigured,
 * the application logs a warning and continues operating normally without cache.
 */
const connectRedis = () => {
  const redisUrl = process.env.REDIS_URL;

  if (!redisUrl || process.env.NODE_ENV === 'test') {
    if (process.env.NODE_ENV !== 'test') {
      console.warn('REDIS_URL not set. Running without Redis cache.');
    }
    return null;
  }

  try {
    redisClient = new Redis(redisUrl, {
      maxRetriesPerRequest: 1,
      enableReadyCheck: true,
      connectTimeout: 5000,
      retryStrategy: (times) => {
        // Stop retrying after 3 attempts so the app doesn't hang or spam logs
        if (times > 3) {
          return null;
        }
        return Math.min(times * 500, 2000);
      }
    });

    redisClient.on('ready', () => {
      redisAvailable = true;
      console.log('Redis connected and ready for caching');
    });

    redisClient.on('error', (err) => {
      redisAvailable = false;
      console.warn(`Redis warning (cache disabled until reconnected): ${err.message}`);
    });

    redisClient.on('end', () => {
      redisAvailable = false;
    });

    return redisClient;
  } catch (error) {
    redisAvailable = false;
    console.warn(`Redis initialization failed: ${error.message}`);
    return null;
  }
};

const getRedisClient = () => redisClient;
const isRedisReady = () => Boolean(redisClient && redisAvailable && redisClient.status === 'ready');

const disconnectRedis = async () => {
  if (redisClient) {
    try {
      await redisClient.quit();
    } catch {
      redisClient.disconnect();
    }
    redisClient = null;
    redisAvailable = false;
  }
};

module.exports = {
  connectRedis,
  getRedisClient,
  isRedisReady,
  disconnectRedis
};
