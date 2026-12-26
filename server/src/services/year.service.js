import { env } from '../config/env.js';
import * as habitRepository from '../repositories/habit.repository.js';
import * as habitLogRepository from '../repositories/habitLog.repository.js';
import * as monthTargetRepository from '../repositories/monthTarget.repository.js';
import * as urgeRepository from '../repositories/urgeLog.repository.js';
import {
  addCalendarDays,
  daysInMonth,
  getEligibleDays,
  resolveLocalDate,
} from '../utils/dateUtils.js';

function formatDate(year, month, day) {
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function percentage(completed, planned) {
  if (planned === 0) return null;
  return Math.min(100, Math.round((completed / planned) * 1000) / 10);
}

function weekdayForDate(date) {
  const [year, month, day] = date.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay();
}

function isoWeekStart(date) {
  const weekday = weekdayForDate(date);
  return addCalendarDays(date, -((weekday + 6) % 7));
}

function getHeatLevel(completed, planned) {
  if (planned === 0 || completed === 0) return 0;
  const score = (completed / planned) * 100;
  if (score <= 25) return 1;
  if (score <= 50) return 2;
  if (score <= 80) return 3;
  return 4;
}

function isRelevantForYear(habit, yearStart, yearEnd) {
  return (
    habit.startDate <= yearEnd &&
    (!habit.archivedDate || habit.archivedDate > yearStart)
  );
}

function longestStreak(scheduledDates, statusByDate, yearStart, streakEndDate) {
  if (!streakEndDate || streakEndDate < yearStart) return 0;

  const scheduled = new Set(scheduledDates);
  let longest = 0;
  let current = 0;
  let date = yearStart;

  while (date <= streakEndDate) {
    if (scheduled.has(date)) {
      const status = statusByDate.get(date);
      if (status === 'frozen') {
        date = addCalendarDays(date, 1);
        continue;
      }
      if (status === 'done') {
        current += 1;
        longest = Math.max(longest, current);
      } else {
        current = 0;
      }
    }
    date = addCalendarDays(date, 1);
  }

  return longest;
}

function buildWeeklyAudit(heatmap, urges, yearStart, yearEnd) {
  const weeks = new Map();
  for (const day of heatmap) {
    const weekStart = isoWeekStart(day.date);
    const week = weeks.get(weekStart) || {
      weekStart,
      weekEnd: addCalendarDays(weekStart, 6),
      completedCount: 0,
      effectivePlanned: 0,
      urgesLogged: 0,
      urgesResisted: 0,
    };
    week.completedCount += day.completedCount;
    week.effectivePlanned += day.effectivePlanned;
    weeks.set(weekStart, week);
  }

  for (const urge of urges) {
    const week = weeks.get(isoWeekStart(urge.date));
    if (!week) continue;
    week.urgesLogged += 1;
    if (urge.outcome === 'resisted') week.urgesResisted += 1;
  }

  return [...weeks.values()]
    .filter((week) => week.weekEnd >= yearStart && week.weekStart <= yearEnd)
    .sort((left, right) => left.weekStart.localeCompare(right.weekStart))
    .map((week) => ({
      ...week,
      completionPct: percentage(
        week.completedCount,
        week.effectivePlanned
      ),
    }));
}

export async function getYear(userId, year, requestedDate) {
  const yearStart = `${year}-01-01`;
  const yearEnd = `${year}-12-31`;
  const referenceDate = resolveLocalDate(requestedDate, env.DEFAULT_TIMEZONE);
  const streakEndDate =
    referenceDate < yearEnd ? referenceDate : yearEnd;

  const allHabits = await habitRepository.findByUser(userId, {
    includeArchived: true,
  });
  const habits = allHabits.filter((habit) =>
    isRelevantForYear(habit, yearStart, yearEnd)
  );
  const habitIds = habits.map((habit) => habit._id);
  const [logs, targets, urges] = await Promise.all([
    habitLogRepository.findForHabitsInYear(userId, habitIds, year),
    monthTargetRepository.findForYear(userId, year),
    urgeRepository.findByUserAndYear(userId, year),
  ]);

  const logsByHabit = new Map();
  const monthTargetsByHabit = new Map();
  for (const log of logs) {
    const habitId = log.habitId.toString();
    const habitLogs = logsByHabit.get(habitId) || [];
    habitLogs.push(log);
    logsByHabit.set(habitId, habitLogs);
  }
  for (const target of targets) {
    const key = `${target.habitId.toString()}:${target.month}`;
    monthTargetsByHabit.set(key, target.targetCount);
  }

  const totalDays = daysInMonth(year, 2) === 29 ? 366 : 365;
  const dailyStats = new Map();
  for (let month = 1; month <= 12; month += 1) {
    const monthLength = daysInMonth(year, month);
    for (let day = 1; day <= monthLength; day += 1) {
      const date = formatDate(year, month, day);
      dailyStats.set(date, {
        date,
        completedCount: 0,
        effectivePlanned: 0,
        frozenCount: 0,
      });
    }
  }

  const monthlyTotals = Array.from({ length: 12 }, (_, index) => ({
    month: index + 1,
    completedCount: 0,
    effectivePlanned: 0,
    frozenCount: 0,
  }));
  const habitBreakdown = [];
  let bestStreakDays = 0;

  for (const habit of habits) {
    const habitId = habit._id.toString();
    const habitLogs = logsByHabit.get(habitId) || [];
    const statusByDate = new Map(
      habitLogs.map((log) => [log.date, log.status])
    );
    const scheduledDates = [];
    let completedCount = 0;
    let effectivePlanned = 0;

    for (let month = 1; month <= 12; month += 1) {
      const eligible = getEligibleDays(habit, year, month);
      scheduledDates.push(...eligible.days);
      const monthLogs = habitLogs.filter(
        (log) => Number(log.date.slice(5, 7)) === month
      );
      const monthCompleted = monthLogs.filter(
        (log) => log.status === 'done'
      ).length;
      const monthFrozen = monthLogs.filter(
        (log) => log.status === 'frozen'
      ).length;
      const target =
        monthTargetsByHabit.get(`${habitId}:${month}`) ?? eligible.count;
      const monthPlanned = Math.max(0, target - monthFrozen);
      const monthly = monthlyTotals[month - 1];

      monthly.completedCount += monthCompleted;
      monthly.effectivePlanned += monthPlanned;
      monthly.frozenCount += monthFrozen;
      completedCount += monthCompleted;
      effectivePlanned += monthPlanned;
    }

    for (const date of scheduledDates) {
      const day = dailyStats.get(date);
      if (!day) continue;
      if (statusByDate.get(date) !== 'frozen') {
        day.effectivePlanned += 1;
      }
    }
    for (const log of habitLogs) {
      const day = dailyStats.get(log.date);
      if (!day) continue;
      if (log.status === 'done') day.completedCount += 1;
      if (log.status === 'frozen') day.frozenCount += 1;
    }

    const longest = longestStreak(
      scheduledDates,
      statusByDate,
      yearStart,
      streakEndDate
    );
    bestStreakDays = Math.max(bestStreakDays, longest);
    habitBreakdown.push({
      habitId,
      name: habit.name,
      completedCount,
      effectivePlanned,
      completionPct: percentage(completedCount, effectivePlanned),
      longestStreak: longest,
    });
  }

  const heatmap = [...dailyStats.values()].map((day) => ({
    date: day.date,
    completedCount: day.completedCount,
    effectivePlanned: day.effectivePlanned,
    frozenCount: day.frozenCount,
    completionPct: percentage(day.completedCount, day.effectivePlanned),
    level: getHeatLevel(day.completedCount, day.effectivePlanned),
  }));

  const weekdayTotals = Array.from({ length: 7 }, () => ({
    completedCount: 0,
    effectivePlanned: 0,
  }));
  for (const day of heatmap) {
    const totals = weekdayTotals[weekdayForDate(day.date)];
    totals.completedCount += day.completedCount;
    totals.effectivePlanned += day.effectivePlanned;
  }
  const weekdaysWithPlans = weekdayTotals
    .map((totals, weekday) => ({ ...totals, weekday }))
    .filter((totals) => totals.effectivePlanned > 0)
    .sort(
      (left, right) =>
        left.completedCount / left.effectivePlanned -
        right.completedCount / right.effectivePlanned ||
        left.weekday - right.weekday
    );

  const totalCompleted = monthlyTotals.reduce(
    (total, month) => total + month.completedCount,
    0
  );
  const totalEffectivePlanned = monthlyTotals.reduce(
    (total, month) => total + month.effectivePlanned,
    0
  );
  const totalUrges = urges.length;
  const urgesResisted = urges.filter(
    (urge) => urge.outcome === 'resisted'
  ).length;

  return {
    year,
    isLeapYear: totalDays === 366,
    totalDays,
    heatmap,
    monthlyBreakdown: monthlyTotals.map((month) => ({
      ...month,
      completionPct: percentage(
        month.completedCount,
        month.effectivePlanned
      ),
    })),
    weeklyAudit: buildWeeklyAudit(heatmap, urges, yearStart, yearEnd),
    insights: {
      overallCompletionPct: percentage(
        totalCompleted,
        totalEffectivePlanned
      ),
      bestStreakDays,
      weakestWeekday: weekdaysWithPlans[0]?.weekday ?? null,
      totalUrges,
      urgeResistancePct:
        totalUrges === 0
          ? 0
          : Math.round((urgesResisted / totalUrges) * 1000) / 10,
    },
    habitBreakdown,
  };
}
