const config = require('../config');
const ApiError = require('../utils/ApiError');

exports.notFound = (req, res, next) => next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));

// eslint-disable-next-line no-unused-vars
exports.errorHandler = (err, req, res, next) => {
  let status = err.statusCode || 500;
  let message = err.message;
  if (err.name === 'ValidationError') { status = 422; message = Object.values(err.errors)[0].message; }
  else if (err.name === 'CastError') { status = 400; message = `Invalid value for ${err.path}`; }
  else if (err.code === 11000) { status = 409; message = `Duplicate ${Object.keys(err.keyPattern || {})[0] || 'value'}: this record already exists`; }
  else if (err.type === 'entity.parse.failed') { status = 400; message = 'Malformed JSON in request body'; }
  if (status >= 500) {
    console.error(err);
    if (config.env === 'production') message = 'Something went wrong on the server. Please try again.';
  }
  res.status(status).json({ success: false, message, ...(config.env !== 'production' && status >= 500 ? { stack: err.stack } : {}) });
};
