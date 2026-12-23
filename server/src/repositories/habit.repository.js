import { Habit } from '../models/Habit.js';

export function findByUser(userId, { includeArchived = false } = {}) {
  const filter = { userId };
  if (!includeArchived) filter.archivedAt = null;
  return Habit.find(filter).select('-__v').sort({ order: 1, createdAt: 1 });
}

export function findByIdForUser(userId, id, { includeArchived = false } = {}) {
  const filter = { userId, _id: id };
  if (!includeArchived) filter.archivedAt = null;
  return Habit.findOne(filter).select('-__v');
}

export async function getNextOrder(userId) {
  const lastHabit = await Habit.findOne({ userId, archivedAt: null })
    .sort({ order: -1, createdAt: -1 })
    .select('order');
  return lastHabit ? lastHabit.order + 1 : 0;
}

export function create(userId, habitData) {
  return Habit.create({ ...habitData, userId });
}

export function updateById(userId, id, updates) {
  return Habit.findOneAndUpdate(
    { userId, _id: id, archivedAt: null },
    { $set: updates },
    { new: true, runValidators: true }
  ).select('-__v');
}

export function archiveById(userId, id, archivedDate) {
  return Habit.findOneAndUpdate(
    { userId, _id: id },
    { $set: { archivedAt: new Date(), archivedDate } },
    { new: true, runValidators: true }
  ).select('-__v');
}

export function deleteById(userId, id) {
  return Habit.findOneAndDelete({ userId, _id: id }).select('_id');
}
