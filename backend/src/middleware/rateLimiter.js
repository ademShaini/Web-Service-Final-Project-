const rateLimit = require('express-rate-limit');
const redisClient = require('../config/redis');

// Custom Redis store for rate limiter
class RedisStore {
  constructor(client) {
    this.client = client;
    this.prefix = 'rl:';
  }

  async increment(key) {
    // If Redis is not connected, allow the request (no rate limiting)
    if (!this.client.isConnected()) {
      return {
        totalHits: 1,
        resetTime: new Date(Date.now() + 60000)
      };
    }

    try {
      const redisKey = this.prefix + key;
      const current = await this.client.incr(redisKey);
      
      if (current === 1) {
        await this.client.expire(redisKey, 60); 
      }
      
      return {
        totalHits: current,
        resetTime: new Date(Date.now() + 60000)
      };
    } catch (error) {
      return {
        totalHits: 1,
        resetTime: new Date(Date.now() + 60000)
      };
    }
  }

  async decrement(key) {
    if (!this.client.isConnected()) return;
    try {
      const redisKey = this.prefix + key;
      await this.client.decr(redisKey);
    } catch (error) {
    }
  }

  async resetKey(key) {
    if (!this.client.isConnected()) return;
    try {
      const redisKey = this.prefix + key;
      await this.client.del(redisKey);
    } catch (error) {
    }
  }
}

// General API rate limiter
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, 
  max: 100, 
  message: {
    success: false,
    message: 'Too many requests, please try again later.',
    retryAfter: '15 minutes'
  },
  standardHeaders: true,
  legacyHeaders: false,
  store: new RedisStore(redisClient),
  skip: (req) => !redisClient.isConnected(),
});

// Strict rate limiter for authentication endpoints
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 50, 
  message: {
    success: false,
    message: 'Too many authentication attempts, please try again later.',
    retryAfter: '15 minutes'
  },
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  store: new RedisStore(redisClient),
  skip: (req) => !redisClient.isConnected(),
});

// Heavy operation limiter (for reports, exports, etc.)
const heavyLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, 
  max: 100,
  message: {
    success: false,
    message: 'Too many heavy operations, please try again later.',
    retryAfter: '1 hour'
  },
  standardHeaders: true,
  legacyHeaders: false,
  store: new RedisStore(redisClient),
  skip: (req) => !redisClient.isConnected(),
});

module.exports = {
  apiLimiter,
  authLimiter,
  heavyLimiter,
};