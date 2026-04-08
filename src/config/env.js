'use strict';

require('dotenv').config();

const required = (name) => {
  const val = process.env[name];
  if (!val) throw new Error(`Missing required env var: ${name}`);
  return val;
};

const optional = (name, fallback) => process.env[name] ?? fallback;

module.exports = {
  node_env: optional('NODE_ENV', 'development'),
  port: parseInt(optional('PORT', '3000'), 10),
  isDev: optional('NODE_ENV', 'development') === 'development',
  isTest: optional('NODE_ENV', 'development') === 'test',

  db: {
    host: optional('DB_HOST', 'localhost'),
    port: parseInt(optional('DB_PORT', '5432'), 10),
    name: optional('DB_NAME', 'prodapp'),
    user: optional('DB_USER', 'produser'),
    password: optional('DB_PASSWORD', 'prodpassword'),
    poolMin: parseInt(optional('DB_POOL_MIN', '2'), 10),
    poolMax: parseInt(optional('DB_POOL_MAX', '10'), 10),
  },

  rateLimit: {
    windowMs: parseInt(optional('RATE_LIMIT_WINDOW_MS', '60000'), 10),
    max: parseInt(optional('RATE_LIMIT_MAX', '100'), 10),
  },

  jwt: {
  accessSecret:     required('JWT_ACCESS_SECRET'),
  refreshSecret:    required('JWT_REFRESH_SECRET'),
  accessExpiresIn:  optional('JWT_ACCESS_EXPIRES_IN',  '15m'),
  refreshExpiresIn: optional('JWT_REFRESH_EXPIRES_IN', '7d'),
  refreshExpiresMs: parseInt(optional('JWT_REFRESH_EXPIRES_MS', String(7 * 24 * 60 * 60 * 1000)), 10),
},
};
