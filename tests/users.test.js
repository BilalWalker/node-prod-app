'use strict';

require('./setup');

const request = require('supertest');
const { createApp } = require('../src/app');
const db = require('../src/config/database');

const app = createApp();

// Clean slate before each test
beforeEach(async () => {
  await db.query('DELETE FROM posts');
  await db.query('DELETE FROM users');
});

afterAll(async () => {
  await db.close();
});

// ── Helpers ───────────────────────────────────────────────────────────────────
const createUser = (overrides = {}) =>
  request(app)
    .post('/api/v1/users')
    .send({ name: 'Alice', email: 'alice@example.com', ...overrides });

// ── Health check ──────────────────────────────────────────────────────────────
describe('GET /health', () => {
  it('returns 200 with status ok', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.db).toBe('ok');
  });
});

// ── Users ─────────────────────────────────────────────────────────────────────
describe('POST /api/v1/users', () => {
  it('creates a user and returns 201', async () => {
    const res = await createUser();
    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({ name: 'Alice', email: 'alice@example.com' });
    expect(res.body.data.id).toBeDefined();
  });

  it('returns 422 when email is missing', async () => {
    const res = await request(app).post('/api/v1/users').send({ name: 'Bob' });
    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('returns 409 on duplicate email', async () => {
    await createUser();
    const res = await createUser();
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('CONFLICT');
  });
});

describe('GET /api/v1/users', () => {
  it('returns paginated list', async () => {
    await createUser({ email: 'a@example.com' });
    await createUser({ name: 'Bob', email: 'b@example.com' });

    const res = await request(app).get('/api/v1/users');
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBe(2);
    expect(res.body.meta.total).toBe(2);
  });
});

describe('GET /api/v1/users/:id', () => {
  it('returns user by id', async () => {
    const { body } = await createUser();
    const res = await request(app).get(`/api/v1/users/${body.data.id}`);
    expect(res.status).toBe(200);
    expect(res.body.data.id).toBe(body.data.id);
  });

  it('returns 404 for unknown id', async () => {
    const res = await request(app).get('/api/v1/users/00000000-0000-0000-0000-000000000000');
    expect(res.status).toBe(404);
  });

  it('returns 422 for invalid uuid', async () => {
    const res = await request(app).get('/api/v1/users/not-a-uuid');
    expect(res.status).toBe(422);
  });
});

describe('PATCH /api/v1/users/:id', () => {
  it('updates user fields', async () => {
    const { body } = await createUser();
    const res = await request(app)
      .patch(`/api/v1/users/${body.data.id}`)
      .send({ name: 'Alice Updated' });
    expect(res.status).toBe(200);
    expect(res.body.data.name).toBe('Alice Updated');
  });

  it('returns 422 when body is empty', async () => {
    const { body } = await createUser();
    const res = await request(app).patch(`/api/v1/users/${body.data.id}`).send({});
    expect(res.status).toBe(422);
  });
});

describe('DELETE /api/v1/users/:id', () => {
  it('deletes user and returns 204', async () => {
    const { body } = await createUser();
    const res = await request(app).delete(`/api/v1/users/${body.data.id}`);
    expect(res.status).toBe(204);
  });

  it('returns 404 when user does not exist', async () => {
    const res = await request(app).delete('/api/v1/users/00000000-0000-0000-0000-000000000000');
    expect(res.status).toBe(404);
  });
});

// ── Posts ─────────────────────────────────────────────────────────────────────
describe('POST /api/v1/users/:userId/posts', () => {
  it('creates a post under a user', async () => {
    const { body: userBody } = await createUser();
    const res = await request(app)
      .post(`/api/v1/users/${userBody.data.id}/posts`)
      .send({ title: 'Hello World', body: 'My first post.' });
    expect(res.status).toBe(201);
    expect(res.body.data.title).toBe('Hello World');
    expect(res.body.data.user_id).toBe(userBody.data.id);
  });

  it('returns 404 when user does not exist', async () => {
    const res = await request(app)
      .post('/api/v1/users/00000000-0000-0000-0000-000000000000/posts')
      .send({ title: 'Hi', body: 'Body text.' });
    expect(res.status).toBe(404);
  });
});

describe('GET /api/v1/users/:userId/posts', () => {
  it('returns posts for a user', async () => {
    const { body: userBody } = await createUser();
    const userId = userBody.data.id;
    await request(app).post(`/api/v1/users/${userId}/posts`).send({ title: 'Post 1', body: 'Body 1' });
    await request(app).post(`/api/v1/users/${userId}/posts`).send({ title: 'Post 2', body: 'Body 2' });

    const res = await request(app).get(`/api/v1/users/${userId}/posts`);
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBe(2);
    expect(res.body.meta.total).toBe(2);
  });
});

describe('DELETE /api/v1/users/:userId/posts/:id', () => {
  it('deletes a post and returns 204', async () => {
    const { body: userBody } = await createUser();
    const userId = userBody.data.id;
    const { body: postBody } = await request(app)
      .post(`/api/v1/users/${userId}/posts`)
      .send({ title: 'To Delete', body: 'Gone soon.' });

    const res = await request(app).delete(`/api/v1/users/${userId}/posts/${postBody.data.id}`);
    expect(res.status).toBe(204);
  });
});
