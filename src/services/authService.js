'use strict';

const crypto = require('crypto');
const bcrypt = require('bcrypt');
const db = require('../config/database');
const { signAccess, signRefresh, verifyRefresh } = require('../config/jwt');
const { AppError, ConflictError } = require('../middleware/errorHandler');
const env = require('../config/env');

const BCRYPT_ROUNDS = 12;
const hashToken = (t) => crypto.createHash('sha256').update(t).digest('hex');

const register = async ({ name, email, password, role = 'user' }) => {
  const password_hash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  try {
    const { rows } = await db.query(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES ($1, $2, $3, $4)
       RETURNING id, name, email, role, created_at`,
      [name, email, password_hash, role]
    );
    return rows[0];
  } catch (err) {
    if (err.code === '23505') throw new ConflictError('Email already in use');
    throw err;
  }
};

const login = async ({ email, password }) => {
  const { rows } = await db.query(
    'SELECT id, name, email, role, password_hash FROM users WHERE email = $1',
    [email]
  );
  const user = rows[0];
  if (!user || !(await bcrypt.compare(password, user.password_hash)))
    throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');

  const payload = { sub: user.id, role: user.role };
  const accessToken  = signAccess(payload);
  const refreshToken = signRefresh(payload);

  const expiresAt = new Date(Date.now() + env.jwt.refreshExpiresMs);
  await db.query(
    `INSERT INTO refresh_tokens (user_id, token_hash, expires_at) VALUES ($1, $2, $3)`,
    [user.id, hashToken(refreshToken), expiresAt]
  );

  return {
    user: { id: user.id, name: user.name, email: user.email, role: user.role },
    accessToken,
    refreshToken,
  };
};

const refresh = async (refreshToken) => {
  let payload;
  try { payload = verifyRefresh(refreshToken); }
  catch { throw new AppError('Invalid or expired refresh token', 401, 'INVALID_REFRESH_TOKEN'); }

  const tokenHash = hashToken(refreshToken);
  const { rows } = await db.query(
    `SELECT id FROM refresh_tokens
     WHERE token_hash = $1 AND revoked_at IS NULL AND expires_at > NOW()`,
    [tokenHash]
  );
  if (!rows[0])
    throw new AppError('Refresh token revoked or expired', 401, 'INVALID_REFRESH_TOKEN');

  // Rotate tokens
  await db.query('UPDATE refresh_tokens SET revoked_at = NOW() WHERE token_hash = $1', [tokenHash]);

  const newAccess  = signAccess({ sub: payload.sub, role: payload.role });
  const newRefresh = signRefresh({ sub: payload.sub, role: payload.role });

  const expiresAt = new Date(Date.now() + env.jwt.refreshExpiresMs);
  await db.query(
    `INSERT INTO refresh_tokens (user_id, token_hash, expires_at) VALUES ($1, $2, $3)`,
    [payload.sub, hashToken(newRefresh), expiresAt]
  );

  return { accessToken: newAccess, refreshToken: newRefresh };
};

const logout = async (refreshToken) => {
  await db.query(
    'UPDATE refresh_tokens SET revoked_at = NOW() WHERE token_hash = $1 AND revoked_at IS NULL',
    [hashToken(refreshToken)]
  );
};

module.exports = { register, login, refresh, logout };