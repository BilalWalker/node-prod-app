'use strict';

const db = require('../config/database');
const { NotFoundError } = require('../middleware/errorHandler');

const findAll = async ({ limit = 20, offset = 0 } = {}) => {
  const { rows } = await db.query(
    'SELECT id, name, email, role, created_at, updated_at FROM users ORDER BY created_at DESC LIMIT $1 OFFSET $2',
    [limit, offset]
  );
  const { rows: countRows } = await db.query('SELECT COUNT(*)::int AS total FROM users');
  return { users: rows, total: countRows[0].total };
};

const findById = async (id) => {
  const { rows } = await db.query(
    'SELECT id, name, email, role, created_at, updated_at FROM users WHERE id = $1',
    [id]
  );
  if (!rows[0]) throw new NotFoundError('User');
  return rows[0];
};

const create = async ({ name, email, role = 'user' }) => {
  const { rows } = await db.query(
    `INSERT INTO users (name, email, password_hash, role)
     VALUES ($1, $2, '', $3)
     RETURNING id, name, email, role, created_at, updated_at`,
    [name, email, role]
  );
  return rows[0];
};

const update = async (id, { name, email }) => {
  await findById(id); // throws 404 if not found

  const fields = [];
  const values = [];
  let idx = 1;

  if (name !== undefined) { fields.push(`name = $${idx++}`); values.push(name); }
  if (email !== undefined) { fields.push(`email = $${idx++}`); values.push(email); }
  if (role  !== undefined) { fields.push(`role = $${idx++}`);  values.push(role); }


  if (fields.length === 0) return findById(id);

  values.push(id);
  const { rows } = await db.query(
    `UPDATE users SET ${fields.join(', ')} WHERE id = $${idx} RETURNING id, name, email, created_at, updated_at`,
    values
  );
  return rows[0];
};

const remove = async (id) => {
  const { rowCount } = await db.query('DELETE FROM users WHERE id = $1', [id]);
  if (rowCount === 0) throw new NotFoundError('User');
};

module.exports = { findAll, findById, create, update, remove };
