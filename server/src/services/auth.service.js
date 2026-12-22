import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';
import * as userRepository from '../repositories/user.repository.js';

function toPublicUser(user) {
  return {
    id: user._id.toString(),
    email: user.email,
    displayName: user.displayName,
    timezone: user.timezone,
    theme: user.theme,
  };
}

function createToken(user) {
  return jwt.sign({ sub: user._id.toString() }, env.JWT_SECRET, {
    algorithm: 'HS256',
    expiresIn: '7d',
  });
}

function conflictError() {
  return new ApiError(409, 'CONFLICT', 'Email already registered');
}

export async function register({ displayName, email, password, timezone }) {
  const normalizedEmail = email.trim().toLowerCase();
  const existingUser = await userRepository.findByEmail(normalizedEmail);
  if (existingUser) {
    throw conflictError();
  }

  const passwordHash = await bcrypt.hash(password, 10);
  let user;
  try {
    user = await userRepository.createUser({
      displayName: displayName.trim(),
      email: normalizedEmail,
      passwordHash,
      timezone,
    });
  } catch (error) {
    if (error?.code === 11000) {
      throw conflictError();
    }
    throw error;
  }

  return {
    token: createToken(user),
    user: toPublicUser(user),
  };
}

export async function login({ email, password }) {
  const user = await userRepository.findByEmail(email.trim().toLowerCase());
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    throw new ApiError(401, 'UNAUTHORIZED', 'Invalid email or password');
  }

  return {
    token: createToken(user),
    user: toPublicUser(user),
  };
}

export async function getMe(userId) {
  const user = await userRepository.findByIdPublic(userId);
  if (!user) {
    throw new ApiError(404, 'NOT_FOUND', 'User not found');
  }
  return toPublicUser(user);
}
