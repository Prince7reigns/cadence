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

export function findPaginatedByFilter(filter, { skip, limit }) {
  return Promise.all([
    UrgeLog.find(filter)
      .select('-__v')
      .sort({ occurredAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    UrgeLog.countDocuments(filter),
    UrgeLog.aggregate([
      { $match: filter },
      { $group: { _id: '$outcome', count: { $sum: 1 } } },
    ]),
  ]);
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
