const redis = require('redis');

let redisClient = null;
let isRedisConnected = false;

const createRedisClient = async () => {
  try {
    redisClient = redis.createClient({
      socket: {
        host: process.env.REDIS_HOST || 'localhost',
        port: process.env.REDIS_PORT || 6379,
        connectTimeout: 5000,
        reconnectStrategy: (retries) => {
          if (retries > 3) {
            console.log('Redis: Max reconnection attempts reached. Running without cache.');
            return false; 
          }
          return Math.min(retries * 100, 1000);
        }
      }
    });

    redisClient.on('error', (err) => {
      isRedisConnected = false;
      if (err.code === 'ECONNREFUSED' || err.code === 'ENOTFOUND') {
        console.error(`Redis not available (${err.code}). API will run without caching.`);
      }
    });

    redisClient.on('connect', () => {
      isRedisConnected = true;
      console.log('Redis connected successfully');
    });

    redisClient.on('ready', () => {
      isRedisConnected = true;
    });

    redisClient.on('end', () => {
      isRedisConnected = false;
    });

    await redisClient.connect();
  } catch (error) {
    console.error('Redis connection failed. API will run without caching.');
    isRedisConnected = false;
    redisClient = null;
  }
};

createRedisClient().catch(() => {
  console.log('⚠️  Redis initialization failed. Continuing without cache...');
});

const safeRedisClient = {
  get: async (key) => {
    if (!isRedisConnected || !redisClient) return null;
    try {
      return await redisClient.get(key);
    } catch (error) {
      return null;
    }
  },

  setEx: async (key, seconds, value) => {
    if (!isRedisConnected || !redisClient) return null;
    try {
      return await redisClient.setEx(key, seconds, value);
    } catch (error) {
      return null;
    }
  },

  incr: async (key) => {
    if (!isRedisConnected || !redisClient) return 1;
    try {
      return await redisClient.incr(key);
    } catch (error) {
      return 1;
    }
  },

  decr: async (key) => {
    if (!isRedisConnected || !redisClient) return null;
    try {
      return await redisClient.decr(key);
    } catch (error) {
      return null;
    }
  },

  expire: async (key, seconds) => {
    if (!isRedisConnected || !redisClient) return null;
    try {
      return await redisClient.expire(key, seconds);
    } catch (error) {
      return null;
    }
  },

  del: async (key) => {
    if (!isRedisConnected || !redisClient) return null;
    try {
      return await redisClient.del(key);
    } catch (error) {
      return null;
    }
  },

  isConnected: () => isRedisConnected
};

module.exports = safeRedisClient;