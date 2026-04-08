'use strict';

const { verifyAccess } = require('../config/jwt');
const { AppError } = require('./errorHandler');

const authenticate = (req, res, next) => {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer '))
    return next(new AppError('Missing or invalid Authorization header', 401, 'UNAUTHORIZED'));

  try {
    req.user = verifyAccess(header.slice(7));
    next();
  } catch {
    next(new AppError('Invalid or expired access token', 401, 'UNAUTHORIZED'));
  }
};

module.exports = { authenticate };