import { Habit } from '../models/Habit.js';
import { HabitLog } from '../models/HabitLog.js';

export function findHabitForUser(userId, habitId, session = null) {
  let query = Habit.findOne({ userId, _id: habitId }).select('-__v');
  if (session) query = query.session(session);
  return query;
}

export function findByUserHabitDate(userId, habitId, date, session = null) {
  let query = HabitLog.findOne({ userId, habitId, date }).select('-__v');
  if (session) query = query.session(session);
  return query;
}

export function countFrozenForHabitMonth(
  userId,
  habitId,
  year,
  month,
  session = null
) {
  let query = HabitLog.countDocuments({
    userId,
    habitId,
    year,
    month,
    status: 'frozen',
  });
  if (session) query = query.session(session);
  return query;
}

export function serializeHabitLogWrites(userId, habitId, session) {
  // Serialize writes per habit so concurrent freeze checks cannot exceed the limit.
  return Habit.updateOne(
    { userId, _id: habitId },
    { $inc: { __v: 1 } },
    { session, timestamps: false }
  );
}

export function upsertByUserHabitDate(
  userId,
  habitId,
  date,
  year,
  month,
  status,
  note,
  session
) {
  const update = {
    $set: { year, month, status },
    $setOnInsert: { userId, habitId, date },
  };
  if (note !== undefined) {
    update.$set.note = note;
  } else {
    update.$setOnInsert.note = '';
  }

  return HabitLog.findOneAndUpdate(
    { userId, habitId, date },
    update,
    { new: true, upsert: true, runValidators: true, session }
  ).select('-__v');
}

export function findForToday(userId, date) {
  return HabitLog.find({ userId, date })
    .select('-__v')
    .lean();
}

export function findForMonth(userId, habitIds, year, month) {
  if (habitIds.length === 0) return Promise.resolve([]);
  return HabitLog.find({
    userId,
    habitId: { $in: habitIds },
    year,
    month,
  })
    .select('habitId date status')
    .lean();
}

export function findForHabitsInYear(userId, habitIds, year) {
  if (habitIds.length === 0) return Promise.resolve([]);
  return HabitLog.find({
    userId,
    habitId: { $in: habitIds },
    year,
  })
    .select('habitId date status')
    .lean();
}

export function findForHabitsThroughDate(userId, habitIds, date) {
  if (habitIds.length === 0) return Promise.resolve([]);
  return HabitLog.find({
    userId,
    habitId: { $in: habitIds },
    date: { $lte: date },
  })
    .select('habitId date status note')
    .sort({ date: -1 })
    .lean();
}

export function findFrozenForHabitsInMonth(userId, habitIds, year, month) {
  if (habitIds.length === 0) return Promise.resolve([]);
  return HabitLog.find({
    userId,
    habitId: { $in: habitIds },
    year,
    month,
    status: 'frozen',
  })
    .select('habitId')
    .lean();
}

export function deleteByUserHabitDate(userId, habitId, date, session) {
  return HabitLog.findOneAndDelete({ userId, habitId, date }, { session }).select(
    '-__v'
  );
}
