import { MonthlyGoal } from '../models/MonthlyGoal.js';

export function create(userId, goalData) {
  return MonthlyGoal.create({ ...goalData, userId });
}

export function findByUserMonth(userId, year, month) {
  return MonthlyGoal.find({ userId, year, month })
    .select('-__v')
    .sort({ order: 1, createdAt: 1 });
}

export function findByIdForUser(userId, id) {
  return MonthlyGoal.findOne({ userId, _id: id }).select('-__v');
}

export function updateById(userId, id, updates) {
  return MonthlyGoal.findOneAndUpdate(
    { userId, _id: id },
    { $set: updates },
    { new: true, runValidators: true }
  ).select('-__v');
}

export function deleteById(userId, id) {
  return MonthlyGoal.findOneAndDelete({ userId, _id: id }).select('_id');
}
