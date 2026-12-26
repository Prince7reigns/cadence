import { UrgeLog } from '../models/UrgeLog.js';

export function create(userId, urgeData) {
  return UrgeLog.create({ ...urgeData, userId });
}

export function findByUserAndDate(userId, date) {
  return UrgeLog.find({ userId, date })
    .select('-__v')
    .sort({ occurredAt: -1 })
    .lean();
}

export function findByUserAndMonth(userId, year, month) {
  return UrgeLog.find({ userId, year, month })
    .select('-__v')
    .sort({ occurredAt: -1 })
    .lean();
}

export function findByUserAndYear(userId, year) {
  return UrgeLog.find({ userId, year })
    .select('date outcome')
    .lean();
}

export function findByIdForUser(userId, id) {
  return UrgeLog.findOne({ userId, _id: id }).select('-__v');
}

export function deleteByIdForUser(userId, id) {
  return UrgeLog.findOneAndDelete({ userId, _id: id }).select('_id');
}
