const rateLimit = require('express-rate-limit');
const { env } = require('../config/env');

const createLimiter = (max) =>
  rateLimit({
    windowMs: env.RATE_LIMIT_WINDOW_MS,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req, res) => {
      res.status(429).json({
        success: false,
        message: 'Too many requests, please try again later',
        code: 'RATE_LIMITED',
      });
    },
  });

// General API rate limit
const apiLimiter = createLimiter(env.RATE_LIMIT_MAX);

// Stricter limit for auth endpoints (login/register)
const authLimiter = createLimiter(Math.max(1, Math.floor(env.RATE_LIMIT_MAX / 10)));

module.exports = { apiLimiter, authLimiter };