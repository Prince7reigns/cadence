import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Plus, Trash2 } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useOutletContext } from 'react-router-dom';
import {
  createMonthlyGoal,
  deleteMonthlyGoal,
  getGoalErrorMessage,
  updateMonthlyGoal,
} from '../api/goal.api';
import { setMonthTarget } from '../api/habit.api';
import {
  deleteHabitLog,
  getLogErrorMessage,
  upsertHabitLog,
} from '../api/log.api';
import { getMonthErrorMessage, getMonthLedger } from '../api/month.api';
import { MonthlyHabitCard } from '../components/habits/MonthlyHabitCard';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { Input } from '../components/ui/Input';
import { Panel } from '../components/ui/Panel';
import { getLocalDateString } from '../utils/localDate';

const LOG_STATUSES = ['done', 'missed', 'frozen', null];
const STATUS_LEGEND = [
  { label: 'Full', state: 'full', perch: 'success' },
  { label: 'Freeze', state: 'freeze', perch: 'freeze' },
  { label: 'Miss', state: 'missed', perch: 'alert' },
  { label: 'Off', state: 'off', perch: 'focus' },
];

function percentage(completed, planned) {
  if (planned === 0) return null;
  return Math.min(100, Math.round((completed / planned) * 1000) / 10);
}

function buildSummary(rows) {
  const totalCompleted = rows.reduce(
    (total, row) => total + row.completedCount,
    0
  );
  const totalEffectivePlanned = rows.reduce(
    (total, row) => total + row.effectivePlanned,
    0
  );
  return {
    totalCompleted,
    totalEffectivePlanned,
    overallCompletionPct: percentage(totalCompleted, totalEffectivePlanned),
  };
}

function updateLedgerStatus(ledger, habitId, date, status) {
  if (!ledger) return ledger;

  const habits = ledger.habits.map((row) => {
    if (row.habit.id !== habitId) return row;
    const cellIndex = row.cells.findIndex((cell) => cell.date === date);
    if (cellIndex < 0) return row;

    const previousStatus = row.cells[cellIndex].status;
    const cells = row.cells.map((cell, index) =>
      index === cellIndex ? { ...cell, status } : cell
    );
    const completedCount =
      row.completedCount +
      Number(status === 'done') -
      Number(previousStatus === 'done');
    const missedCount =
      row.missedCount +
      Number(status === 'missed') -
      Number(previousStatus === 'missed');
    const frozenCount =
      row.frozenCount +
      Number(status === 'frozen') -
      Number(previousStatus === 'frozen');
    const effectivePlanned = Math.max(0, row.basePlanned - frozenCount);

    return {
      ...row,
      cells,
      completedCount,
      missedCount,
      frozenCount,
      freezeBudget: {
        ...row.freezeBudget,
        used: frozenCount,
        remaining: Math.max(0, row.freezeBudget.limit - frozenCount),
      },
      effectivePlanned,
      completionPct: percentage(completedCount, effectivePlanned),
    };
  });

  return { ...ledger, habits, summary: buildSummary(habits) };
}

function updateLedgerTarget(ledger, habitId, targetCount) {
  if (!ledger) return ledger;
  const habits = ledger.habits.map((row) => {
    if (row.habit.id !== habitId) return row;
    const effectivePlanned = Math.max(0, targetCount - row.frozenCount);
    return {
      ...row,
      overrideTargetCount: targetCount,
      basePlanned: targetCount,
      effectivePlanned,
      completionPct: percentage(row.completedCount, effectivePlanned),
    };
  });
  return { ...ledger, habits, summary: buildSummary(habits) };
}

function buildDailyScores(ledger) {
  if (!ledger) return [];
  return Array.from({ length: ledger.daysInMonth }, (_, index) => {
    const scheduled = ledger.habits
      .map((row) => row.cells[index])
      .filter((cell) => cell?.scheduled);
    const planned = scheduled.filter((cell) => cell.status !== 'frozen');
    const completed = planned.filter((cell) => cell.status === 'done').length;
    return {
      day: index + 1,
      completed,
      planned: planned.length,
      score: percentage(completed, planned.length),
    };
  });
}

function MonthSkeleton() {
  return (
    <div className="space-y-3" role="status" aria-label="Loading monthly ledger">
      {[0, 1, 2].map((item) => (
        <div
          key={item}
          className="h-28 animate-pulse rounded-lg border border-[var(--border)] bg-[var(--bg-surface)]"
        />
      ))}
      <span className="sr-only">Loading monthly ledger...</span>
    </div>
  );
}

function ErrorBanner({ message, onRetry }) {
  if (!message) return null;
  return (
    <div
      className="flex flex-col items-start gap-3 rounded-lg border border-[var(--color-alert)] bg-[var(--color-alert-wash)] p-3 sm:flex-row sm:items-center sm:justify-between"
      role="alert"
    >
      <p className="text-xs text-[var(--text-primary)]">{message}</p>
      <Button
        type="button"
        variant="secondary"
        size="sm"
        data-perch="focus"
        onClick={onRetry}
      >
        Retry
      </Button>
    </div>
  );
}

function DailyScoreTooltip({ active, payload, month }) {
  if (!active || !payload?.length) return null;
  const point = payload[0].payload;
  return (
    <div className="rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 py-2 shadow-[var(--shadow-panel)]">
      <p className="mono-num text-[10px] text-[var(--text-secondary)]">
        {new Intl.DateTimeFormat('en', { month: 'short' }).format(
          new Date(Date.UTC(2000, month - 1, 1))
        )}{' '}
        {point.day}
      </p>
      <p className="mono-num mt-1 text-xs text-[var(--text-primary)]">
        {point.score === null
          ? 'No planned checks'
          : `${point.completed}/${point.planned} · ${point.score.toFixed(1)}%`}
      </p>
    </div>
  );
}

function GoalList({
  goals,
  year,
  month,
  onCreate,
  onToggle,
  onDelete,
  pending,
  error,
}) {
  const [title, setTitle] = useState('');

  async function submitGoal(event) {
    event.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle) return;
    const created = await onCreate({ year, month, title: trimmedTitle });
    if (created) setTitle('');
  }

  return (
    <Panel accent="warning" className="space-y-3 p-3">
      <form className="flex items-end gap-2" onSubmit={submitGoal}>
        <Input
          id="monthly-goal-title"
          label="New goal"
          value={title}
          maxLength={120}
          placeholder="Add a monthly goal"
          disabled={Boolean(pending)}
          wrapperClassName="min-w-0 flex-1"
          className="h-11"
          onChange={(event) => setTitle(event.target.value)}
        />
        <Button
          type="submit"
          variant="primary"
          size="sm"
          data-perch="focus"
          disabled={!title.trim() || Boolean(pending)}
          aria-label="Add goal"
          className="h-11"
        >
          <Plus size={14} />
          {pending === 'create' ? 'Adding...' : 'Add'}
        </Button>
      </form>

      {error && (
        <p className="text-xs text-[var(--color-alert)]" role="alert">
          {error}
        </p>
      )}

      {goals.length === 0 ? (
        <p className="py-2 text-xs text-[var(--text-muted)]">
          No goals for this month yet.
        </p>
      ) : (
        <ul className="space-y-1.5">
          {goals.map((goal) => (
            <li
              key={goal.id}
              className="flex min-w-0 items-center gap-2 border-t border-[var(--border)] pt-2 first:border-0 first:pt-0"
            >
              <button
                type="button"
                aria-label={`${goal.status === 'done' ? 'Uncheck' : 'Complete'} ${goal.title}`}
                aria-pressed={goal.status === 'done'}
                data-perch={goal.status === 'done' ? 'success' : 'focus'}
                disabled={Boolean(pending)}
                onClick={() => onToggle(goal)}
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-[var(--border-strong)] text-[var(--color-success)] disabled:opacity-50"
              >
                {goal.status === 'done' && <Check size={13} />}
              </button>
              <div className="min-w-0 flex-1">
                <p
                  className={`break-words text-xs ${
                    goal.status === 'done'
                      ? 'text-[var(--text-muted)] line-through'
                      : 'text-[var(--text-primary)]'
                  }`}
                >
                  {goal.title}
                </p>
                {goal.targetValue !== null && (
                  <p className="mono-num mt-0.5 text-[9px] text-[var(--text-muted)]">
                    {goal.currentValue}/{goal.targetValue}
                    {goal.unit ? ` ${goal.unit}` : ''}
                  </p>
                )}
              </div>
              <button
                type="button"
                aria-label={`Delete ${goal.title}`}
                title="Delete goal"
                data-perch="alert"
                disabled={Boolean(pending)}
                onClick={() => onDelete(goal)}
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--color-alert)] disabled:opacity-50"
              >
                <Trash2 size={13} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

export function MonthsPage() {
  const {
    period,
    habits,
    error: habitsError,
    refresh: refreshHabits,
    archiveHabit,
    openNewHabitModal,
    openEditHabitModal,
  } = useOutletContext();
  const year = period.year;
  const month = period.month + 1;
  const periodKey = `${year}-${month}`;
  const [ledgerState, setLedgerState] = useState({
    periodKey: '',
    ledger: null,
    error: '',
  });
  const [refreshVersion, setRefreshVersion] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [pendingCell, setPendingCell] = useState('');
  const [logErrors, setLogErrors] = useState({});
  const [goalPending, setGoalPending] = useState('');
  const [goalErrorState, setGoalErrorState] = useState({
    periodKey: '',
    message: '',
  });
  const requestId = useRef(0);

  useEffect(() => {
    let active = true;
    const currentRequestId = ++requestId.current;

    getMonthLedger(year, month)
      .then((response) => {
        if (active && requestId.current === currentRequestId) {
          setLedgerState({ periodKey, ledger: response, error: '' });
        }
      })
      .catch((requestError) => {
        if (active && requestId.current === currentRequestId) {
          setLedgerState((current) => ({
            periodKey,
            ledger: current.periodKey === periodKey ? current.ledger : null,
            error: getMonthErrorMessage(requestError),
          }));
        }
      })
      .finally(() => {
        if (active && requestId.current === currentRequestId) {
          setRefreshing(false);
        }
      });

    return () => {
      active = false;
      requestId.current += 1;
    };
  }, [year, month, periodKey, habits, refreshVersion]);

  const currentLedger =
    ledgerState.periodKey === periodKey ? ledgerState.ledger : null;
  const error =
    ledgerState.periodKey === periodKey ? ledgerState.error : '';
  const loading = (!currentLedger && !error) || refreshing;
  const goalError =
    goalErrorState.periodKey === periodKey ? goalErrorState.message : '';
  const monthFirstDay = new Date(year, month - 1, 1).getDay();
  const latestLogDate = getLocalDateString();
  const dailyScores = useMemo(
    () => buildDailyScores(currentLedger),
    [currentLedger]
  );
  const activeHabitsById = useMemo(
    () => new Map(habits.map((habit) => [habit.id, habit])),
    [habits]
  );
  const summary = currentLedger?.summary;
  const freezeUsed =
    currentLedger?.habits.reduce((total, row) => total + row.frozenCount, 0) ||
    0;
  const missedDays =
    currentLedger?.habits.reduce((total, row) => total + row.missedCount, 0) ||
    0;

  function refreshLedger(quiet = false) {
    requestId.current += 1;
    if (!quiet) setRefreshing(true);
    setLedgerState((current) =>
      current.periodKey === periodKey ? { ...current, error: '' } : current
    );
    setRefreshVersion((version) => version + 1);
  }

  async function retry() {
    refreshLedger();
    await refreshHabits();
  }

  async function saveTarget(habitId, targetCount) {
    if (pendingCell || goalPending) {
      throw new Error('Wait for the current monthly update to finish.');
    }

    const previousLedger = currentLedger;
    setPendingCell('target');
    setLedgerState((current) =>
      current.periodKey === periodKey
        ? {
            ...current,
            ledger: updateLedgerTarget(
              current.ledger,
              habitId,
              targetCount
            ),
          }
        : current
    );
    try {
      await setMonthTarget(habitId, { year, month, targetCount });
      refreshLedger(true);
    } catch (requestError) {
      setLedgerState((current) =>
        current.periodKey === periodKey
          ? { ...current, ledger: previousLedger }
          : current
      );
      throw requestError;
    } finally {
      setPendingCell('');
    }
  }

  async function cycleDayStatus(row, cell) {
    const habitId = row.habit.id;
    if (
      pendingCell ||
      goalPending ||
      (!cell.scheduled && !cell.status) ||
      cell.date > latestLogDate
    ) {
      return;
    }

    const previousLedger = currentLedger;
    const currentStatus = cell.status || null;
    const nextStatus =
      LOG_STATUSES[(LOG_STATUSES.indexOf(currentStatus) + 1) % LOG_STATUSES.length];
    setPendingCell(`${habitId}:${cell.date}`);
    setLogErrors((current) => {
      const next = { ...current };
      delete next[habitId];
      return next;
    });
    setLedgerState((current) =>
      current.periodKey === periodKey
        ? {
            ...current,
            ledger: updateLedgerStatus(
              current.ledger,
              habitId,
              cell.date,
              nextStatus
            ),
          }
        : current
    );

    try {
      if (nextStatus === null) {
        await deleteHabitLog(habitId, cell.date);
      } else {
        await upsertHabitLog({ habitId, date: cell.date, status: nextStatus });
      }
      refreshLedger(true);
    } catch (requestError) {
      setLedgerState((current) =>
        current.periodKey === periodKey
          ? { ...current, ledger: previousLedger }
          : current
      );
      setLogErrors((current) => ({
        ...current,
        [habitId]: getLogErrorMessage(requestError),
      }));
    } finally {
      setPendingCell('');
    }
  }

  function updateGoalsInState(update) {
    setLedgerState((current) =>
      current.periodKey === periodKey && current.ledger
        ? {
            ...current,
            ledger: {
              ...current.ledger,
              goals: update(current.ledger.goals),
            },
          }
        : current
    );
  }

  async function addGoal(payload) {
    if (pendingCell || goalPending) return false;
    setGoalPending('create');
    setGoalErrorState({ periodKey, message: '' });
    try {
      const response = await createMonthlyGoal(payload);
      updateGoalsInState((goals) =>
        [...goals, response.goal].sort((a, b) => a.order - b.order)
      );
      return true;
    } catch (requestError) {
      setGoalErrorState({
        periodKey,
        message: getGoalErrorMessage(requestError),
      });
      return false;
    } finally {
      setGoalPending('');
    }
  }

  async function toggleGoal(goal) {
    if (pendingCell || goalPending) return;
    const status = goal.status === 'done' ? 'active' : 'done';
    const previousGoals = currentLedger.goals;
    setGoalPending(goal.id);
    setGoalErrorState({ periodKey, message: '' });
    updateGoalsInState((goals) =>
      goals.map((item) => (item.id === goal.id ? { ...item, status } : item))
    );
    try {
      const response = await updateMonthlyGoal(goal.id, { status });
      updateGoalsInState((goals) =>
        goals.map((item) =>
          item.id === goal.id ? response.goal : item
        )
      );
    } catch (requestError) {
      updateGoalsInState(() => previousGoals);
      setGoalErrorState({
        periodKey,
        message: getGoalErrorMessage(requestError),
      });
    } finally {
      setGoalPending('');
    }
  }

  async function removeGoal(goal) {
    if (pendingCell || goalPending) return;
    const previousGoals = currentLedger.goals;
    setGoalPending(goal.id);
    setGoalErrorState({ periodKey, message: '' });
    updateGoalsInState((goals) => goals.filter((item) => item.id !== goal.id));
    try {
      await deleteMonthlyGoal(goal.id);
    } catch (requestError) {
      updateGoalsInState(() => previousGoals);
      setGoalErrorState({
        periodKey,
        message: getGoalErrorMessage(requestError),
      });
    } finally {
      setGoalPending('');
    }
  }

  const pageError = error || habitsError;
  const completionPct = summary?.overallCompletionPct;

  return (
    <div className="space-y-5">
      <Panel
        accent="success"
        className="grid grid-cols-2 divide-y divide-[var(--border)] overflow-hidden sm:grid-cols-4 sm:divide-y-0 sm:divide-x"
      >
        {[
          {
            label: 'Completion',
            value:
              completionPct === null || completionPct === undefined
                ? '—'
                : `${completionPct.toFixed(1)}%`,
          },
          {
            label: 'Completed / Planned',
            value: summary
              ? `${summary.totalCompleted} / ${summary.totalEffectivePlanned}`
              : '—',
          },
          { label: 'Freeze Used', value: currentLedger ? freezeUsed : '—' },
          { label: 'Missed Days', value: currentLedger ? missedDays : '—' },
        ].map((cell, index) => (
          <div
            key={cell.label}
            className={`${index % 2 === 1 ? 'border-l sm:border-l-0' : ''} border-[var(--border)] px-4 py-3.5`}
          >
            <p className="text-[10px] font-medium uppercase tracking-[0.06em] text-[var(--text-muted)]">
              {cell.label}
            </p>
            <p className="mono-num mt-1 text-xl font-medium text-[var(--text-primary)]">
              {cell.value}
            </p>
          </div>
        ))}
      </Panel>

      {refreshing && currentLedger && (
        <div
          className="h-1 w-full overflow-hidden rounded-sm bg-[var(--border)]"
          role="status"
          aria-label="Refreshing month"
        >
          <div className="h-full w-1/3 animate-pulse bg-[var(--color-focus)]" />
        </div>
      )}
      <ErrorBanner message={pageError} onRetry={retry} />

      {!currentLedger && loading ? (
        <MonthSkeleton />
      ) : currentLedger ? (
        <>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_280px]">
            <main className="min-w-0 space-y-3" aria-label="Monthly habits">
              <div className="flex items-center justify-between px-0.5">
                <h2 className="text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--text-muted)]">
                  Habits
                </h2>
                <span className="mono-num text-xs text-[var(--text-muted)]">
                  {currentLedger.habits.length}
                </span>
              </div>

              <div
                className="flex flex-wrap items-center gap-x-3 gap-y-1.5"
                aria-label="Calendar status legend"
              >
                {STATUS_LEGEND.map((item) => (
                  <span
                    key={item.label}
                    className="inline-flex items-center gap-1.5"
                  >
                    <span
                      data-perch={item.perch}
                      className={`h-2.5 w-2.5 rounded-[2px] border ${
                        item.state === 'full'
                          ? 'border-[var(--color-success)] bg-[var(--color-success)]'
                          : item.state === 'freeze'
                            ? 'border-[var(--color-freeze)] bg-[var(--color-freeze)]'
                            : item.state === 'missed'
                              ? 'border-[var(--color-alert)] bg-[var(--bg-rail)]'
                              : 'border-[var(--border)] bg-[var(--tile-off)]'
                      }`}
                    />
                    <span className="text-[10px] text-[var(--text-muted)]">
                      {item.label}
                    </span>
                  </span>
                ))}
              </div>

              {currentLedger.habits.length > 0 ? (
                <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-2">
                  {currentLedger.habits.map((row) => {
                    const activeHabit = activeHabitsById.get(row.habit.id);
                    const habit = { ...row.habit, ...activeHabit };
                    return (
                      <MonthlyHabitCard
                        key={row.habit.id}
                        row={row}
                        habit={habit}
                        monthFirstDay={monthFirstDay}
                        latestLogDate={latestLogDate}
                        logError={logErrors[row.habit.id]}
                        logPending={Boolean(pendingCell || goalPending)}
                        onEdit={activeHabit ? openEditHabitModal : undefined}
                        onArchive={activeHabit ? archiveHabit : undefined}
                        onTargetSave={saveTarget}
                        onCycleDay={cycleDayStatus}
                      />
                    );
                  })}
                </div>
              ) : (
                <EmptyState
                  title="No habits for this month"
                  description="Create a habit to add it to your monthly ledger."
                  action={
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      data-perch="focus"
                      onClick={openNewHabitModal}
                    >
                      Create first habit
                    </Button>
                  }
                />
              )}
            </main>

            <aside aria-label="Monthly goals" className="min-w-0 space-y-2">
              <div className="flex items-center justify-between px-0.5">
                <h2 className="text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--text-muted)]">
                  Monthly Goals
                </h2>
                <span className="mono-num text-xs text-[var(--text-muted)]">
                  {currentLedger.goals.length}
                </span>
              </div>
              <GoalList
                goals={currentLedger.goals}
                year={year}
                month={month}
                onCreate={addGoal}
                onToggle={toggleGoal}
                onDelete={removeGoal}
                pending={goalPending || pendingCell}
                error={goalError}
              />
            </aside>
          </div>

          <Panel accent="focus" className="overflow-hidden">
            <div className="border-b border-[var(--border)] px-4 py-2.5">
              <h2 className="text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--text-muted)]">
                Daily Score
              </h2>
            </div>
            <div className="h-[240px] px-2 py-3 sm:px-4">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={dailyScores}
                  margin={{ top: 8, right: 8, bottom: 0, left: -16 }}
                >
                  <CartesianGrid
                    vertical={false}
                    stroke="var(--border)"
                    strokeDasharray="2 4"
                  />
                  <XAxis
                    dataKey="day"
                    tickLine={false}
                    axisLine={{ stroke: 'var(--border)' }}
                    tick={{ fill: 'var(--text-muted)', fontSize: 10 }}
                    tickMargin={6}
                    interval="preserveStartEnd"
                  />
                  <YAxis
                    domain={[0, 100]}
                    ticks={[0, 50, 100]}
                    tickFormatter={(value) => `${value}%`}
                    tickLine={false}
                    axisLine={false}
                    tick={{ fill: 'var(--text-muted)', fontSize: 10 }}
                    width={40}
                  />
                  <Tooltip
                    cursor={{ fill: 'var(--bg-hover)', fillOpacity: 0.55 }}
                    content={<DailyScoreTooltip month={month} />}
                  />
                  <Bar
                    dataKey="score"
                    fill="var(--color-success)"
                    maxBarSize={18}
                    radius={[2, 2, 0, 0]}
                    isAnimationActive={false}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Panel>
        </>
      ) : (
        <EmptyState
          title="Monthly ledger unavailable"
          description="Retry the request to load this month."
          action={
            <Button
              type="button"
              variant="secondary"
              size="sm"
              data-perch="focus"
              onClick={() => refreshLedger()}
            >
              Retry
            </Button>
          }
        />
      )}
    </div>
  );
}
