'use strict';

const postService = require('../services/postService');
const userService = require('../services/userService');

const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

const listByUser = asyncHandler(async (req, res) => {
  await userService.findById(req.params.userId); // 404 if user not found
  const limit = parseInt(req.query.limit ?? 20, 10);
  const offset = parseInt(req.query.offset ?? 0, 10);
  const result = await postService.findByUser(req.params.userId, { limit, offset });
  res.json({ data: result.posts, meta: { total: result.total, limit, offset } });
});

const create = asyncHandler(async (req, res) => {
  await userService.findById(req.params.userId);
  const post = await postService.create(req.params.userId, req.body);
  res.status(201).json({ data: post });
});

const remove = asyncHandler(async (req, res) => {
  await postService.remove(req.params.id);
  res.status(204).send();
});

module.exports = { listByUser, create, remove };
