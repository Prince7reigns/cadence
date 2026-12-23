import { daysInMonth, getEligibleDays } from '../utils/dateUtils.js';
import * as habitRepository from '../repositories/habit.repository.js';
import * as habitLogRepository from '../repositories/habitLog.repository.js';
import * as monthTargetRepository from '../repositories/monthTarget.repository.js';
import * as monthlyGoalRepository from '../repositories/monthlyGoal.repository.js';

function toGoalDto(goal) {
  return {
    id: goal._id.toString(),
    year: goal.year,
    month: goal.month,
    title: goal.title,
    targetValue: goal.targetValue,
    currentValue: goal.currentValue,
    unit: goal.unit,
    status: goal.status,
    order: goal.order,
  };
}

function percentage(completed, planned) {
  if (planned === 0) return null;
  return Math.min(100, Math.round((completed / planned) * 1000) / 10);
}

function isRelevantForMonth(habit, monthStart, monthEnd) {
  if (!habit.archivedAt) return true;
  return Boolean(
    habit.archivedDate &&
      habit.archivedDate > monthStart &&
      habit.startDate <= monthEnd
  );
}

export async function getMonth(userId, year, month) {
  const monthLength = daysInMonth(year, month);
  const monthPrefix = `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}`;
  const monthStart = `${monthPrefix}-01`;
  const monthEnd = `${monthPrefix}-${String(monthLength).padStart(2, '0')}`;

  const allHabits = await habitRepository.findByUser(userId, {
    includeArchived: true,
  });
  const habits = allHabits.filter((habit) =>
    isRelevantForMonth(habit, monthStart, monthEnd)
  );
  const habitIds = habits.map((habit) => habit._id);

  const [targets, logs, goals] = await Promise.all([
    monthTargetRepository.findForMonth(userId, year, month),
    habitLogRepository.findForMonth(userId, habitIds, year, month),
    monthlyGoalRepository.findByUserMonth(userId, year, month),
  ]);

  const targetsByHabit = new Map(
    targets.map((target) => [target.habitId.toString(), target])
  );
  const logsByHabit = new Map();
  for (const log of logs) {
    const habitId = log.habitId.toString();
    const habitLogs = logsByHabit.get(habitId) || [];
    habitLogs.push(log);
    logsByHabit.set(habitId, habitLogs);
  }

  let totalCompleted = 0;
  let totalEffectivePlanned = 0;
  const habitRows = habits.map((habit) => {
    const habitId = habit._id.toString();
    const eligibleDays = getEligibleDays(habit, year, month);
    const target = targetsByHabit.get(habitId);
    const habitLogs = logsByHabit.get(habitId) || [];
    const frozenCount = habitLogs.filter((log) => log.status === 'frozen').length;
    const completedCount = habitLogs.filter((log) => log.status === 'done').length;
    const missedCount = habitLogs.filter((log) => log.status === 'missed').length;
    const basePlanned = target?.targetCount ?? eligibleDays.count;
    const effectivePlanned = Math.max(0, basePlanned - frozenCount);
    const statusByDate = new Map(habitLogs.map((log) => [log.date, log.status]));

    totalCompleted += completedCount;
    totalEffectivePlanned += effectivePlanned;

    return {
      habit: {
        id: habitId,
        name: habit.name,
        category: habit.category,
        frequencyType: habit.frequencyType,
        scheduledDays: habit.scheduledDays,
        weeklyTarget: habit.weeklyTarget,
        isUncomfortable: habit.isUncomfortable,
        monthlyFreezeLimit: habit.monthlyFreezeLimit,
        startDate: habit.startDate,
        order: habit.order,
        archivedDate: habit.archivedDate,
      },
      overrideTargetCount: target?.targetCount ?? null,
      basePlanned,
      frozenCount,
      freezeBudget: {
        used: frozenCount,
        limit: habit.monthlyFreezeLimit,
        remaining: Math.max(0, habit.monthlyFreezeLimit - frozenCount),
      },
      effectivePlanned,
      completedCount,
      missedCount,
      completionPct: percentage(completedCount, effectivePlanned),
      cells: Array.from({ length: monthLength }, (_, index) => {
        const day = index + 1;
        const date = `${monthPrefix}-${String(day).padStart(2, '0')}`;
        return {
          date,
          scheduled: eligibleDays.days.includes(date),
          status: statusByDate.get(date) ?? null,
        };
      }),
    };
  });

  return {
    year,
    month,
    daysInMonth: monthLength,
    habits: habitRows,
    goals: goals.map(toGoalDto),
    summary: {
      totalCompleted,
      totalEffectivePlanned,
      overallCompletionPct: percentage(totalCompleted, totalEffectivePlanned),
    },
  };
}
