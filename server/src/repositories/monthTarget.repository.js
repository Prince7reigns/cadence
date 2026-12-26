import { MonthHabitTarget } from '../models/MonthHabitTarget.js';

export function findForMonth(userId, year, month) {
  return MonthHabitTarget.find({ userId, year, month }).select('-__v');
}

export function findForYear(userId, year) {
  return MonthHabitTarget.find({ userId, year })
    .select('habitId month targetCount')
    .lean();
}

export function findForHabitMonth(userId, habitId, year, month) {
  return MonthHabitTarget.findOne({ userId, habitId, year, month }).select('-__v');
}

export function upsertForHabitMonth(userId, habitId, year, month, targetCount) {
  return MonthHabitTarget.findOneAndUpdate(
    { userId, habitId, year, month },
    {
      $set: { targetCount },
      $setOnInsert: { userId, habitId, year, month },
    },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
  ).select('-__v');
}

export function deleteForHabitMonth(userId, habitId, year, month) {
  return MonthHabitTarget.deleteOne({ userId, habitId, year, month });
}

export function deleteForHabit(userId, habitId) {
  return MonthHabitTarget.deleteMany({ userId, habitId });
}
