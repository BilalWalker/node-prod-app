'use strict';

const { createApp } = require('./app');
const env = require('./config/env');
const logger = require('./config/logger');
const db = require('./config/database');

const app = createApp();

const server = app.listen(env.port, () => {
  logger.info({ port: env.port, env: env.node_env }, 'Server started');
});

// ── Graceful shutdown ──────────────────────────────────────────────────────────
const shutdown = async (signal) => {
  logger.info({ signal }, 'Shutdown signal received, closing gracefully...');

  server.close(async () => {
    logger.info('HTTP server closed');
    await db.close();
    logger.info('Database pool closed');
    process.exit(0);
  });

  // Force exit if graceful shutdown takes too long
  setTimeout(() => {
    logger.error('Forced shutdown after timeout');
    process.exit(1);
  }, 10_000);
};

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

process.on('unhandledRejection', (reason) => {
  logger.error({ reason }, 'Unhandled promise rejection');
});

process.on('uncaughtException', (err) => {
  logger.error({ err }, 'Uncaught exception — shutting down');
  process.exit(1);
});

module.exports = server; // for tests
