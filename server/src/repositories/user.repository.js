import { User } from '../models/User.js';

export function findByEmail(email) {
  return User.findOne({ email }).select('+passwordHash');
}

export function findByIdPublic(id) {
  return User.findById(id).select('-passwordHash -__v');
}

export function createUser(userData) {
  return User.create(userData);
}
