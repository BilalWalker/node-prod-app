'use strict';

const { Router } = require('express');
const Joi = require('joi');
const userController = require('../controllers/userController');
const postController = require('../controllers/postController');
const { validate } = require('../middleware/validate');

const { authenticate } = require('../middleware/authenticate');
const { authorize }    = require('../middleware/authorize');

const router = Router();

const uuidParam = Joi.object({ id: Joi.string().uuid().required() });
const userIdParam = Joi.object({ userId: Joi.string().uuid().required() });
const postIdParam = Joi.object({ id: Joi.string().uuid().required() });

const createUserSchema = Joi.object({
  name: Joi.string().min(2).max(100).required(),
  email: Joi.string().email().required(),
});

const updateUserSchema = Joi.object({
  name:  Joi.string().min(2).max(100),
  email: Joi.string().email(),
  role:  Joi.string().valid('user', 'admin'),
}).min(1);

const createPostSchema = Joi.object({
  title: Joi.string().min(3).max(255).required(),
  body: Joi.string().min(1).required(),
});

const paginationSchema = Joi.object({
  limit: Joi.number().integer().min(1).max(100).default(20),
  offset: Joi.number().integer().min(0).default(0),
});

// Users CRUD
router.get('/',    authenticate, authorize('admin'), validate(paginationSchema, 'query'), userController.list);
router.post('/',   authenticate, authorize('admin'), validate(createUserSchema),          userController.create);
router.get('/:id', authenticate, validate(uuidParam, 'params'),                           userController.get);
router.patch('/:id', authenticate, validate(uuidParam, 'params'), validate(updateUserSchema), userController.update);
router.delete('/:id', authenticate, authorize('admin'), validate(uuidParam, 'params'),    userController.remove);

// Nested posts
router.get('/:userId/posts',       authenticate, validate(userIdParam, 'params'), validate(paginationSchema, 'query'), postController.listByUser);
router.post('/:userId/posts',      authenticate, validate(userIdParam, 'params'), validate(createPostSchema),          postController.create);
router.delete('/:userId/posts/:id', authenticate, authorize('admin'), validate(postIdParam, 'params'),                 postController.remove);

module.exports = router;
