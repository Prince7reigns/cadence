import { Habit } from '../models/Habit.js';
import { HabitLog } from '../models/HabitLog.js';
import { MonthHabitTarget } from '../models/MonthHabitTarget.js';
import { MonthlyGoal } from '../models/MonthlyGoal.js';
import { RevisionTopic } from '../models/RevisionTopic.js';
import { UrgeLog } from '../models/UrgeLog.js';
import { User } from '../models/User.js';

export async function findAllUserData(userId) {
  const [
    user,
    habits,
    habitLogs,
    monthTargets,
    monthlyGoals,
    urgeLogs,
    revisionTopics,
  ] = await Promise.all([
    User.findById(userId).select('-passwordHash -__v').lean(),
    Habit.find({ userId }).select('-__v').sort({ order: 1, createdAt: 1 }).lean(),
    HabitLog.find({ userId }).select('-__v').sort({ date: 1, createdAt: 1 }).lean(),
    MonthHabitTarget.find({ userId })
      .select('-__v')
      .sort({ year: 1, month: 1 })
      .lean(),
    MonthlyGoal.find({ userId })
      .select('-__v')
      .sort({ year: 1, month: 1, order: 1 })
      .lean(),
    UrgeLog.find({ userId })
      .select('-__v')
      .sort({ date: 1, occurredAt: 1 })
      .lean(),
    RevisionTopic.find({ userId })
      .select('-__v')
      .sort({ createdAt: 1 })
      .lean(),
  ]);

  return {
    user,
    habits,
    habitLogs,
    monthTargets,
    monthlyGoals,
    urgeLogs,
    revisionTopics,
  };
}
