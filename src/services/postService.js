'use strict';

const db = require('../config/database');
const { NotFoundError } = require('../middleware/errorHandler');

const findByUser = async (userId, { limit = 20, offset = 0 } = {}) => {
  const { rows } = await db.query(
    'SELECT id, user_id, title, body, created_at, updated_at FROM posts WHERE user_id = $1 ORDER BY created_at DESC LIMIT $2 OFFSET $3',
    [userId, limit, offset]
  );
  const { rows: countRows } = await db.query(
    'SELECT COUNT(*)::int AS total FROM posts WHERE user_id = $1',
    [userId]
  );
  return { posts: rows, total: countRows[0].total };
};

const findById = async (id) => {
  const { rows } = await db.query(
    'SELECT id, user_id, title, body, created_at, updated_at FROM posts WHERE id = $1',
    [id]
  );
  if (!rows[0]) throw new NotFoundError('Post');
  return rows[0];
};

const create = async (userId, { title, body }) => {
  const { rows } = await db.query(
    'INSERT INTO posts (user_id, title, body) VALUES ($1, $2, $3) RETURNING id, user_id, title, body, created_at, updated_at',
    [userId, title, body]
  );
  return rows[0];
};

const remove = async (id) => {
  const { rowCount } = await db.query('DELETE FROM posts WHERE id = $1', [id]);
  if (rowCount === 0) throw new NotFoundError('Post');
};

module.exports = { findByUser, findById, create, remove };
