import { env } from '../config/env.js';
import { resolveLocalDate, addCalendarDays, getWeekStartDate } from '../utils/dateUtils.js';
import * as habitRepository from '../repositories/habit.repository.js';
import * as habitLogRepository from '../repositories/habitLog.repository.js';
import * as revisionRepository from '../repositories/revision.repository.js';
import * as urgeRepository from '../repositories/urgeLog.repository.js';

function weekdayForDate(date) {
  const [year, month, day] = date.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay();
}

function completedInWeekThrough(habitLogs, date) {
  const weekStart = getWeekStartDate(date);
  return habitLogs.filter(
    (log) =>
      log.date >= weekStart &&
      log.date <= date &&
      log.status === 'done'
  ).length;
}

function scheduledOnDate(habit, date, habitLogs) {
  if (date < habit.startDate) return false;
  if (habit.frequencyType === 'daily') return true;
  if (habit.frequencyType === 'weekdays') {
    return (habit.scheduledDays || []).includes(weekdayForDate(date));
  }
  if (habit.frequencyType === 'weekly_target') {
    return completedInWeekThrough(habitLogs, date) < habit.weeklyTarget;
  }
  return false;
}

function toHabitDto(habit) {
  return {
    id: habit._id.toString(),
    name: habit.name,
    category: habit.category,
    frequencyType: habit.frequencyType,
    scheduledDays: habit.scheduledDays,
    weeklyTarget: habit.weeklyTarget,
    isUncomfortable: habit.isUncomfortable,
    monthlyFreezeLimit: habit.monthlyFreezeLimit,
    startDate: habit.startDate,
    order: habit.order,
  };
}

function toLogDto(log) {
  if (!log) return null;
  return {
    id: log._id.toString(),
    habitId: log.habitId.toString(),
    date: log.date,
    status: log.status,
    note: log.note || '',
  };
}

function toUrgeDto(urge) {
  return {
    id: urge._id.toString(),
    date: urge.date,
    category: urge.category,
    intensity: urge.intensity,
    outcome: urge.outcome,
    trigger: urge.trigger,
    note: urge.note,
    occurredAt: urge.occurredAt.toISOString(),
  };
}

function getCurrentStreak(habit, habitLogs, requestedDate, requestedLog) {
  const byDate = new Map(habitLogs.map((log) => [log.date, log.status]));
  let cursor =
    requestedLog?.status === 'done'
      ? requestedDate
      : addCalendarDays(requestedDate, -1);
  let streak = 0;
  let iterations = 0;

  while (cursor >= habit.startDate && iterations < 40000) {
    iterations += 1;
    if (!scheduledOnDate(habit, cursor, habitLogs)) {
      cursor = addCalendarDays(cursor, -1);
      continue;
    }

    const status = byDate.get(cursor);
    if (status === 'frozen') {
      cursor = addCalendarDays(cursor, -1);
      continue;
    }
    if (status !== 'done') break;

    streak += 1;
    cursor = addCalendarDays(cursor, -1);
  }

  return streak;
}

export async function getToday(userId, requestedDate) {
  const date = resolveLocalDate(requestedDate, env.DEFAULT_TIMEZONE);
  const yesterday = addCalendarDays(date, -1);
  const { year, month } = {
    year: Number(date.slice(0, 4)),
    month: Number(date.slice(5, 7)),
  };
  const habits = await habitRepository.findByUser(userId);
  const habitIds = habits.map((habit) => habit._id);
  const [habitLogs, todayLogs, freezeLogs, urges, dueRevisionCount] = await Promise.all([
    habitLogRepository.findForHabitsThroughDate(userId, habitIds, date),
    habitLogRepository.findForToday(userId, date),
    habitLogRepository.findFrozenForHabitsInMonth(
      userId,
      habitIds,
      year,
      month
    ),
    urgeRepository.findByUserAndDate(userId, date),
    revisionRepository.countDueForUser(userId, date),
  ]);
  const historyByHabit = new Map();
  for (const log of habitLogs) {
    const habitId = log.habitId.toString();
    const history = historyByHabit.get(habitId) || [];
    history.push(log);
    historyByHabit.set(habitId, history);
  }
  const todayLogByHabit = new Map(
    todayLogs.map((log) => [log.habitId.toString(), log])
  );
  const freezeUsageByHabit = new Map();
  for (const log of freezeLogs) {
    const habitId = log.habitId.toString();
    freezeUsageByHabit.set(
      habitId,
      (freezeUsageByHabit.get(habitId) || 0) + 1
    );
  }

  const doFirst = [];
  const scheduled = [];
  const unscheduled = [];

  for (const habit of habits) {
    const habitId = habit._id.toString();
    const history = historyByHabit.get(habitId) || [];
    const log = todayLogByHabit.get(habitId) || null;
    const weeklyCompleted = completedInWeekThrough(history, date);
    const isDue = scheduledOnDate(habit, date, history);
    const yesterdayApplicable = scheduledOnDate(habit, yesterday, history);
    const yesterdayLog = history.find((item) => item.date === yesterday);
    const missedYesterday =
      yesterdayApplicable &&
      yesterdayLog?.status !== 'done' &&
      yesterdayLog?.status !== 'frozen';
    const used = freezeUsageByHabit.get(habitId) || 0;
    const item = {
      habit: toHabitDto(habit),
      log: toLogDto(log),
      isDue,
      missedYesterday,
      currentStreak: getCurrentStreak(habit, history, date, log),
      weeklyCompleted,
      weeklyTarget: habit.weeklyTarget,
      freezeBudget: {
        year,
        month,
        used,
        limit: habit.monthlyFreezeLimit,
        remaining: Math.max(0, habit.monthlyFreezeLimit - used),
      },
    };

    if (!isDue) {
      unscheduled.push(item);
    } else if (habit.isUncomfortable) {
      doFirst.push(item);
    } else {
      scheduled.push(item);
    }
  }

  return {
    date,
    dueRevisionCount,
    doFirst,
    scheduled,
    unscheduled,
    urgesToday: urges.map(toUrgeDto),
  };
}
