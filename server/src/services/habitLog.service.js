import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';
import { addCalendarDays, resolveLocalDate } from '../utils/dateUtils.js';
import * as habitLogRepository from '../repositories/habitLog.repository.js';

function notFoundError() {
  return new ApiError(404, 'NOT_FOUND', 'Habit or habit log not found');
}

function validationError(path, message) {
  return new ApiError(400, 'VALIDATION_ERROR', message, [{ path, message }]);
}

function freezeLimitError() {
  return new ApiError(
    409,
    'FREEZE_LIMIT_EXCEEDED',
    'Monthly freeze limit exceeded'
  );
}

function toLogDto(log) {
  return {
    id: log._id.toString(),
    habitId: log.habitId.toString(),
    date: log.date,
    status: log.status,
    note: log.note || '',
  };
}

function getYearMonth(date) {
  return {
    year: Number(date.slice(0, 4)),
    month: Number(date.slice(5, 7)),
  };
}

async function writeLog({ userId, habitId, date, status, note, deleting = false }) {
  const { year, month } = getYearMonth(date);
  const session = await mongoose.startSession();
  let result;

  try {
    await session.withTransaction(async () => {
      const habit = await habitLogRepository.findHabitForUser(
        userId,
        habitId,
        session
      );
      if (!habit) throw notFoundError();
      if (date < habit.startDate) {
        throw validationError('date', 'date cannot be before the habit startDate');
      }

      const lockResult = await habitLogRepository.serializeHabitLogWrites(
        userId,
        habitId,
        session
      );
      if (lockResult.matchedCount === 0) throw notFoundError();

      const existing = await habitLogRepository.findByUserHabitDate(
        userId,
        habitId,
        date,
        session
      );

      if (deleting) {
        if (!existing) throw notFoundError();
        result = await habitLogRepository.deleteByUserHabitDate(
          userId,
          habitId,
          date,
          session
        );
      } else {
        if (
          status === 'frozen' &&
          existing?.status !== 'frozen'
        ) {
          const used = await habitLogRepository.countFrozenForHabitMonth(
            userId,
            habitId,
            year,
            month,
            session
          );
          if (used >= habit.monthlyFreezeLimit) throw freezeLimitError();
        }

        result = await habitLogRepository.upsertByUserHabitDate(
          userId,
          habitId,
          date,
          year,
          month,
          status,
          note,
          session
        );
      }

      const used = await habitLogRepository.countFrozenForHabitMonth(
        userId,
        habitId,
        year,
        month,
        session
      );
      result = {
        log: result,
        freezeBudget: {
          year,
          month,
          used,
          limit: habit.monthlyFreezeLimit,
          remaining: Math.max(0, habit.monthlyFreezeLimit - used),
        },
      };
    });
  } finally {
    await session.endSession();
  }

  return result;
}

export async function upsertHabitLog(userId, input) {
  const referenceToday = resolveLocalDate(undefined, env.DEFAULT_TIMEZONE);
  const latestAllowedDate = addCalendarDays(referenceToday, 1);
  if (input.date > latestAllowedDate) {
    throw validationError('date', 'date cannot be more than one day in the future');
  }

  const result = await writeLog({ userId, ...input });
  return {
    log: toLogDto(result.log),
    freezeBudget: result.freezeBudget,
  };
}

export async function deleteHabitLog(userId, { habitId, date }) {
  const result = await writeLog({
    userId,
    habitId,
    date,
    deleting: true,
  });
  return {
    deleted: true,
    habitId,
    date,
    freezeBudget: result.freezeBudget,
  };
}
