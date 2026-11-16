import * as authService from './auth.service.js';
import { env } from '../../config/env.js';

const baseCookie = {
  httpOnly: true,
  sameSite: 'lax',
  secure: env.nodeEnv === 'production',
};

const ONE_DAY = 24 * 60 * 60 * 1000;

export async function register(req, res) {
  const { user, token } = await authService.registerUser(req.body);
  res.cookie('token', token, { ...baseCookie, maxAge: ONE_DAY });
  res.status(201).json({ user });
}

export async function login(req, res) {
  const { user, token } = await authService.loginUser(req.body);
  res.cookie('token', token, { ...baseCookie, maxAge: ONE_DAY });
  res.json({ user });
}

export function logout(req, res) {
  res.clearCookie('token', baseCookie);
  res.json({ message: 'Logged out' });
}

export async function me(req, res) {
  res.json({ user: req.user });
}