const redisClient = require('../config/redis');

/**
 * Cache middleware - caches GET requests (works without Redis)
 * @param {number} duration - Cache duration in seconds (default: 300)
 */
const cache = (duration = 300) => {
  return async (req, res, next) => {
    if (req.method !== 'GET') {
      return next();
    }

    if (!redisClient.isConnected()) {
      return next();
    }

    const key = `cache:${req.originalUrl || req.url}`;

    try {
      const cachedData = await redisClient.get(key);

      if (cachedData) {
        console.log(`Cache HIT: ${key}`);
        return res.json(JSON.parse(cachedData));
      }

      console.log(`Cache MISS: ${key}`);

      const originalJson = res.json.bind(res);

      res.json = (data) => {
        if (redisClient.isConnected()) {
          redisClient.setEx(key, duration, JSON.stringify(data))
            .catch(err => console.error('Cache write error:', err.message));
        }
        return originalJson(data);
      };

      next();
    } catch (error) {
      console.error('Cache middleware error:', error.message);
      next(); 
    }
  };
};

module.exports = cache;