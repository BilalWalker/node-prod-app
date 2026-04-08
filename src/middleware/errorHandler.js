'use strict';

const logger = require('../config/logger');
const env = require('../config/env');

class AppError extends Error {
  constructor(message, statusCode = 500, code = 'INTERNAL_ERROR') {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.isOperational = true;
  }
}

class NotFoundError extends AppError {
  constructor(resource = 'Resource') {
    super(`${resource} not found`, 404, 'NOT_FOUND');
  }
}

class ValidationError extends AppError {
  constructor(message) {
    super(message, 422, 'VALIDATION_ERROR');
  }
}

class ConflictError extends AppError {
  constructor(message) {
    super(message, 409, 'CONFLICT');
  }
}

// Translates known DB errors into AppErrors
const handleDbError = (err) => {
  if (err.code === '23505') return new ConflictError('A record with that value already exists');
  if (err.code === '23503') return new AppError('Related record not found', 422, 'FOREIGN_KEY_ERROR');
  return err;
};

// Express error-handling middleware (4 args required)
// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  const error = err.code && err.code.match(/^\d{5}$/) ? handleDbError(err) : err;

  const statusCode = error.statusCode ?? 500;
  const isOperational = error.isOperational === true;

  if (!isOperational) {
    logger.error({ err: error, req: { method: req.method, url: req.url } }, 'Unhandled error');
  }

  res.status(statusCode).json({
    error: {
      code: error.code ?? 'INTERNAL_ERROR',
      message: isOperational ? error.message : 'An unexpected error occurred',
      ...(env.isDev && !isOperational && { stack: error.stack }),
    },
  });
};

module.exports = { errorHandler, AppError, NotFoundError, ValidationError, ConflictError };
