import jwt from 'jsonwebtoken';
import { User } from '../modules/auth/user.model.js';
import { AppError } from '../utils/AppError.js';
import { env } from '../config/env.js';

export async function requireAuth(req, res, next) {
  const token = req.cookies.token;

  if (!token) {
    throw new AppError(401, 'Please log in first', 'NO_TOKEN');
  }

  

  let payload;
  try {
    payload = jwt.verify(token, env.jwtSecret);
  } catch {
    throw new AppError(401, 'Session expired or invalid, please log in again', 'BAD_TOKEN');
  }

  const user = await User.findById(payload.userId);
  if (!user) {
    throw new AppError(401, 'Session expired or invalid, please log in again', 'BAD_TOKEN');
  }

  req.user = { id: user._id.toString(), name: user.name, email: user.email };
  next();
}