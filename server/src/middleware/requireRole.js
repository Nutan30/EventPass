const ApiError = require('../utils/ApiError');

const requireRole = (...roles) => (req, res, next) => {
  if (!req.user) {
    throw new ApiError(401, 'Not authenticated', 'UNAUTHENTICATED');
  }
  if (!roles.includes(req.user.role)) {
    throw new ApiError(403, 'Forbidden: insufficient role', 'FORBIDDEN');
  }
  next();
};

module.exports = requireRole;