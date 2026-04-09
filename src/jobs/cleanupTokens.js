'use strict';

const db = require('../config/database');
const logger = require('../config/logger');

const INTERVAL_MS = 60 * 60 * 1000; // every hour

const cleanup = async () => {
  try {
    const { rowCount } = await db.query(`
      DELETE FROM refresh_tokens
      WHERE expires_at < NOW()
         OR (revoked_at IS NOT NULL AND revoked_at < NOW() - INTERVAL '7 days')
    `);
    if (rowCount > 0) logger.info({ rowCount }, 'Cleaned up expired/revoked refresh tokens');
  } catch (err) {
    logger.error({ err }, 'Token cleanup job failed');
  }
};

const start = () => {
  cleanup(); // run immediately on boot
  return setInterval(cleanup, INTERVAL_MS);
};

module.exports = { start };