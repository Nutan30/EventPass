const ApiError = require('../utils/ApiError');

const validate = (schema) => (req, res, next) => {
  try {
    req.body = schema.parse(req.body);
    next();
  } catch (err) {
    const message = err.errors && err.errors[0] ? err.errors[0].message : 'Validation failed';
    next(new ApiError(400, message, 'VALIDATION_ERROR'));
  }
};

module.exports = { validate };