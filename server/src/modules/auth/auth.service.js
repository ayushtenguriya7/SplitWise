import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User } from './user.model.js';
import { AppError } from '../../utils/AppError.js';
import { env } from '../../config/env.js';

function makeToken(user) {
  return jwt.sign({ userId: user._id.toString() }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });
}

function publicUser(user) {
  return { id: user._id.toString(), name: user.name, email: user.email };
}

export async function registerUser({ name, email, password }) {
  const passwordHash = await bcrypt.hash(password, 10);

  let user;
  try {
    user = await User.create({ name, email, passwordHash });
  } catch (error) {
    if (error.code === 11000) {
      throw new AppError(409, 'This email is already registered', 'EMAIL_TAKEN');
    }
    throw error;
  }

  return { user: publicUser(user), token: makeToken(user) };
}

// Pre-computed valid bcrypt hash so login takes the same time even when email does not exist
const DUMMY_HASH = bcrypt.hashSync('timing_attack_protection_dummy', 10);

export async function loginUser({ email, password }) {
  const user = await User.findOne({ email });
  const hashToCompare = user ? user.passwordHash : DUMMY_HASH;
  const passwordOk = await bcrypt.compare(password, hashToCompare);

  if (!user || !passwordOk) {
    throw new AppError(401, 'Wrong email or password', 'INVALID_CREDENTIALS');
  }

  return { user: publicUser(user), token: makeToken(user) };
}