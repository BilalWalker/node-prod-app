'use strict';

const pino = require('pino');
const env = require('./env');

const logger = pino({
  level: env.isTest ? 'silent' : 'info',
  ...(env.isDev && {
    transport: {
      target: 'pino-pretty',
      options: { colorize: true, translateTime: 'SYS:standard' },
    },
  }),
});

module.exports = logger;
