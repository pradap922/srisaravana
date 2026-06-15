const logger = require('../utils/logger');
const ApiResponse = require('../utils/apiResponse');

const errorHandler = (err, req, res, next) => {
  let statusCode = res.statusCode === 200 ? 500 : res.statusCode;
  let message = err.message || 'Internal Server Error';

  // Mongoose bad ObjectId
  if (err.name === 'CastError') {
    statusCode = 404;
    message = `Resource not found with ID of ${err.value}`;
  }

  // Mongoose duplicate key
  if (err.code === 11000) {
    statusCode = 400;
    message = 'Duplicate field value entered';
  }

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    statusCode = 400;
    message = Object.values(err.errors).map(val => val.message).join(', ');
  }

  // Joi validation error
  if (err.isJoi) {
    statusCode = 400;
    message = err.details.map(detail => detail.message).join(', ');
  }

  if (statusCode === 500) {
    logger.error(`[Error] ${err.message}`, { stack: err.stack, path: req.originalUrl, method: req.method });
  } else {
    logger.warn(`[ClientError] ${message} - ${req.originalUrl}`);
  }

  return new ApiResponse(false, message, process.env.NODE_ENV === 'production' ? null : err.stack, statusCode).send(res);
};

module.exports = errorHandler;
