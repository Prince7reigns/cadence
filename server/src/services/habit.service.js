import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';
import { daysInMonth, resolveLocalDate } from '../utils/dateUtils.js';
import * as habitRepository from '../repositories/habit.repository.js';
import * as monthTargetRepository from '../repositories/monthTarget.repository.js';

function notFoundError() {
  return new ApiError(404, 'NOT_FOUND', 'Habit not found');
}

function validationError(path, message) {
  return new ApiError(400, 'VALIDATION_ERROR', message, [{ path, message }]);
}

function toHabitDto(habit) {
  return {
    id: habit._id.toString(),
    name: habit.name,
    description: habit.description,
    category: habit.category,
    frequencyType: habit.frequencyType,
    scheduledDays: habit.scheduledDays,
    weeklyTarget: habit.weeklyTarget,
    isUncomfortable: habit.isUncomfortable,
    monthlyFreezeLimit: habit.monthlyFreezeLimit,
    startDate: habit.startDate,
    order: habit.order,
    archivedAt: habit.archivedAt,
    archivedDate: habit.archivedDate,
  };
}

function assertSchedule(habit) {
  const scheduledDays = habit.scheduledDays || [];
  const weeklyTarget = habit.weeklyTarget ?? null;

  if (habit.frequencyType === 'weekdays' && scheduledDays.length === 0) {
    throw validationError('scheduledDays', 'At least one scheduled day is required for weekdays');
  }
  if (habit.frequencyType !== 'weekdays' && scheduledDays.length > 0) {
    throw validationError(
      'scheduledDays',
      'scheduledDays must be empty unless frequencyType is weekdays'
    );
  }
  if (habit.frequencyType === 'weekly_target' && weeklyTarget === null) {
    throw validationError('weeklyTarget', 'weeklyTarget is required for weekly_target');
  }
  if (habit.frequencyType !== 'weekly_target' && weeklyTarget !== null) {
    throw validationError(
      'weeklyTarget',
      'weeklyTarget must be null unless frequencyType is weekly_target'
    );
  }
}

export async function listHabits(userId, includeArchived = false) {
  const habits = await habitRepository.findByUser(userId, { includeArchived });
  return habits.map(toHabitDto);
}

export async function createHabit(userId, habitData) {
  assertSchedule(habitData);
  const startDate = resolveLocalDate(habitData.startDate, env.DEFAULT_TIMEZONE);
  const order = await habitRepository.getNextOrder(userId);
  const habit = await habitRepository.create(userId, {
    ...habitData,
    weeklyTarget: habitData.weeklyTarget ?? null,
    startDate,
    order,
  });
  return toHabitDto(habit);
}

export async function updateHabit(userId, id, updates) {
  const existing = await habitRepository.findByIdForUser(userId, id);
  if (!existing) throw notFoundError();

  const merged = { ...existing.toObject(), ...updates };
  assertSchedule(merged);
  const habit = await habitRepository.updateById(userId, id, updates);
  if (!habit) throw notFoundError();
  return toHabitDto(habit);
}

export async function archiveHabit(userId, id, date) {
  const existing = await habitRepository.findByIdForUser(userId, id, {
    includeArchived: true,
  });
  if (!existing) throw notFoundError();
  if (existing.archivedAt) return toHabitDto(existing);

  const archivedDate = resolveLocalDate(date, env.DEFAULT_TIMEZONE);
  const habit = await habitRepository.archiveById(userId, id, archivedDate);
  if (!habit) throw notFoundError();
  return toHabitDto(habit);
}

export async function deleteHabit(userId, id) {
  const existing = await habitRepository.findByIdForUser(userId, id, {
    includeArchived: true,
  });
  if (!existing) throw notFoundError();

  await monthTargetRepository.deleteForHabit(userId, id);
  const deletedHabit = await habitRepository.deleteById(userId, id);
  if (!deletedHabit) throw notFoundError();
  return deletedHabit._id.toString();
}

export async function upsertMonthlyTarget(userId, { year, month, habitId }, targetCount) {
  const habit = await habitRepository.findByIdForUser(userId, habitId, {
    includeArchived: true,
  });
  if (!habit) throw notFoundError();

  const monthLength = daysInMonth(year, month);
  if (targetCount > monthLength) {
    throw validationError('targetCount', `targetCount must not exceed ${monthLength} for this month`);
  }

  const target = await monthTargetRepository.upsertForHabitMonth(
    userId,
    habitId,
    year,
    month,
    targetCount
  );
  return {
    id: target._id.toString(),
    habitId: target.habitId.toString(),
    year: target.year,
    month: target.month,
    targetCount: target.targetCount,
  };
}

export async function deleteMonthlyTarget(userId, { year, month, habitId }) {
  const habit = await habitRepository.findByIdForUser(userId, habitId, {
    includeArchived: true,
  });
  if (!habit) throw notFoundError();

  await monthTargetRepository.deleteForHabitMonth(
    userId,
    habitId,
    year,
    month
  );
}
