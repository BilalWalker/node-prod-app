'use strict';

const authService = require('../services/authService');

const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

const register      = asyncHandler(async (req, res) => res.status(201).json({ data: await authService.register(req.body) }));
const login         = asyncHandler(async (req, res) => res.json({ data: await authService.login(req.body) }));
const refreshTokens = asyncHandler(async (req, res) => res.json({ data: await authService.refresh(req.body.refreshToken) }));
const logout        = asyncHandler(async (req, res) => { await authService.logout(req.body.refreshToken); res.status(204).end(); });

module.exports = { register, login, refreshTokens, logout };