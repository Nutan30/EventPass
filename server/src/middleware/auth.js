const jwt = require('jsonwebtoken');
const { env } = require('../config/env');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const auth = asyncHandler(async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new ApiError(401, 'Not authenticated, no token', 'UNAUTHENTICATED');
  }

  const token = authHeader.split(' ')[1];
  let decoded;
  try {
    decoded = jwt.verify(token, env.JWT_SECRET);
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      throw new ApiError(401, 'Token expired', 'TOKEN_EXPIRED');
    }
    throw new ApiError(401, 'Invalid token', 'INVALID_TOKEN');
  }

  req.user = { id: decoded.id, email: decoded.email, role: decoded.role };
  next();
});

module.exports = auth;