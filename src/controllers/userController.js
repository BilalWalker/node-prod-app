'use strict';

const userService = require('../services/userService');

const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

const list = asyncHandler(async (req, res) => {
  const limit = parseInt(req.query.limit ?? 20, 10);
  const offset = parseInt(req.query.offset ?? 0, 10);
  const result = await userService.findAll({ limit, offset });
  res.json({ data: result.users, meta: { total: result.total, limit, offset } });
});

const get = asyncHandler(async (req, res) => {
  const user = await userService.findById(req.params.id);
  res.json({ data: user });
});

const create = asyncHandler(async (req, res) => {
  const user = await userService.create(req.body);
  res.status(201).json({ data: user });
});

const update = asyncHandler(async (req, res) => {
  const user = await userService.update(req.params.id, req.body);
  res.json({ data: user });
});

const remove = asyncHandler(async (req, res) => {
  await userService.remove(req.params.id);
  res.status(204).send();
});

module.exports = { list, get, create, update, remove };
