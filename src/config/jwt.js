'use strict';

const jwt = require('jsonwebtoken');
const env = require('./env');

const signAccess   = (payload) => jwt.sign(payload, env.jwt.accessSecret,  { expiresIn: env.jwt.accessExpiresIn });
const signRefresh  = (payload) => jwt.sign(payload, env.jwt.refreshSecret, { expiresIn: env.jwt.refreshExpiresIn });
const verifyAccess  = (token)  => jwt.verify(token, env.jwt.accessSecret);
const verifyRefresh = (token)  => jwt.verify(token, env.jwt.refreshSecret);

module.exports = { signAccess, signRefresh, verifyAccess, verifyRefresh };