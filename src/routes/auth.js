'use strict';

const { Router } = require('express');
const Joi = require('joi');
const authController = require('../controllers/authController');
const { validate } = require('../middleware/validate');

const router = Router();

const registerSchema = Joi.object({
  name:     Joi.string().min(2).max(100).required(),
  email:    Joi.string().email().required(),
  password: Joi.string().min(8).required(),
  role:     Joi.string().valid('user', 'admin').default('user'),
});

const loginSchema = Joi.object({
  email:    Joi.string().email().required(),
  password: Joi.string().required(),
});

const tokenSchema = Joi.object({ refreshToken: Joi.string().required() });

router.post('/register', validate(registerSchema),  authController.register);
router.post('/login',    validate(loginSchema),     authController.login);
router.post('/refresh',  validate(tokenSchema),     authController.refreshTokens);
router.post('/logout',   validate(tokenSchema),     authController.logout);

module.exports = router;