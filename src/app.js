'use strict';

const express = require('express');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const pinoHttp = require('pino-http');

const env = require('./config/env');
const logger = require('./config/logger');
const db = require('./config/database');
const usersRouter = require('./routes/users');
const authRouter  = require('./routes/auth');
const { errorHandler, NotFoundError } = require('./middleware/errorHandler');

const createApp = () => {
  const app = express();

  // ── Security headers ────────────────────────────────────────────────────────
  app.use(helmet());

  // ── Request logging ─────────────────────────────────────────────────────────
  if (!env.isTest) {
    app.use(pinoHttp({ logger }));
  }

  // ── Body parsing ─────────────────────────────────────────────────────────────
  app.use(express.json({ limit: '1mb' }));

  // ── Rate limiting ─────────────────────────────────────────────────────────────
  app.use(
    rateLimit({
      windowMs: env.rateLimit.windowMs,
      max: env.rateLimit.max,
      standardHeaders: true,
      legacyHeaders: false,
      message: { error: { code: 'RATE_LIMITED', message: 'Too many requests, please try again later.' } },
    })
  );

  // ── Health check ──────────────────────────────────────────────────────────────
  app.get('/health', async (req, res) => {
    try {
      const dbOk = await db.healthCheck();
      res.json({ status: 'ok', db: dbOk ? 'ok' : 'error', uptime: process.uptime() });
    } catch (err) {
      res.status(503).json({ status: 'error', db: 'error' });
    }
  });

  // ── API routes ────────────────────────────────────────────────────────────────
  app.use('/api/v1/auth',  authRouter); 
  app.use('/api/v1/users', usersRouter);

  // ── 404 catch-all ────────────────────────────────────────────────────────────
  app.use((req, res, next) => next(new NotFoundError('Route')));

  // ── Global error handler ──────────────────────────────────────────────────────
  app.use(errorHandler);

  return app;
};

module.exports = { createApp };
