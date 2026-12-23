import { useEffect, useMemo, useRef, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { getLocalDateString } from '../utils/localDate';
import { useToday } from '../hooks/useToday';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { Panel } from '../components/ui/Panel';
import { TodayHabitRow } from '../components/habits/TodayHabitRow';
import { UrgePausePanel } from '../components/urges/UrgePausePanel';

function TodaySkeleton() {
  return (
    <div className="space-y-3" role="status" aria-label="Loading today">
      {[0, 1, 2].map((item) => (
        <div
          key={item}
          className="h-28 rounded-lg border border-[var(--border)] bg-[var(--bg-surface)]"
        />
      ))}
      <span className="sr-only">Loading today...</span>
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

export function TodayPage() {
  const {
    habits,
    loading: habitsLoading,
    error: habitsError,
    refresh: refreshHabits,
    archiveHabit,
    openNewHabitModal,
    openEditHabitModal,
  } = useOutletContext();
  const [date, setDate] = useState(() => getLocalDateString());
  const todayState = useToday(date);
  const refreshToday = todayState.refresh;
  const previousHabits = useRef(null);

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      const currentDate = getLocalDateString();
      setDate((previous) => previous === currentDate ? previous : currentDate);
    }, 30_000);
    return () => window.clearInterval(intervalId);
  }, []);

  useEffect(() => {
    if (habitsLoading) return;
    const snapshot = JSON.stringify(
      habits.map((habit) => [
        habit.id,
        habit.name,
        habit.category,
        habit.frequencyType,
        habit.scheduledDays,
        habit.weeklyTarget,
        habit.isUncomfortable,
        habit.monthlyFreezeLimit,
        habit.startDate,
        habit.order,
      ])
    );
    if (previousHabits.current === null) {
      previousHabits.current = snapshot;
      return;
    }
    if (previousHabits.current !== snapshot) {
      previousHabits.current = snapshot;
      const timeoutId = window.setTimeout(refreshToday, 0);
      return () => window.clearTimeout(timeoutId);
    }
  }, [habits, habitsLoading, refreshToday]);

  const allItems = useMemo(() => {
    if (!todayState.today) return [];
    return [
      ...todayState.today.doFirst,
      ...todayState.today.scheduled,
      ...todayState.today.unscheduled,
    ];
  }, [todayState.today]);
  const missedYesterday = allItems
    .filter((item) => item.missedYesterday)
    .map((item) => item.habit.name);
  const scheduledItems = todayState.today
    ? [...todayState.today.doFirst, ...todayState.today.scheduled]
    : [];
  const completedCount = scheduledItems.filter(
    (item) => item.log?.status === 'done'
  ).length;
  const scheduledCount = scheduledItems.length;
  const progress = scheduledCount
    ? Math.min(100, (completedCount / scheduledCount) * 100)
    : 0;
  const habitById = new Map(habits.map((habit) => [habit.id, habit]));
  const addHabitDetails = (item) => ({
    ...item,
    habit: {
      ...item.habit,
      description: habitById.get(item.habit.id)?.description || '',
    },
  });
  const loading = todayState.loading || habitsLoading;
  const error = todayState.error || habitsError;

  async function retry() {
    await Promise.all([refreshToday(), refreshHabits()]);
  }

  async function archiveTodayHabit(id) {
    await archiveHabit(id);
    todayState.removeHabit(id);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--text-muted)]">
            Local date | Asia/Kolkata
          </p>
          <p className="mono-num mt-1 text-sm text-[var(--text-primary)]">{date}</p>
        </div>
        {loading && todayState.today && (
          <span
            className="h-1 w-20 overflow-hidden rounded-sm bg-[var(--border)]"
            role="status"
            aria-label="Refreshing today"
          >
            <span className="block h-full w-1/2 animate-pulse bg-[var(--color-focus)]" />
          </span>
        )}
      </div>

      <ErrorBanner message={error} onRetry={retry} />

      {missedYesterday.length > 0 && (
        <div
          className="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-1 border-l-2 border-[var(--color-alert)] bg-[var(--color-alert-wash)] px-3 py-2 text-xs text-[var(--text-primary)]"
          data-perch="alert"
          role="status"
        >
          <span className="font-medium">Missed yesterday:</span>
          <span className="min-w-0 break-words">
            {missedYesterday.join(', ')}. Avoid missing twice.
          </span>
        </div>
      )}

      {loading && !todayState.today ? (
        <TodaySkeleton />
      ) : (
        <div className="grid min-w-0 grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
          <div className="min-w-0 space-y-4">
            {todayState.today && allItems.length === 0 && !error ? (
              <EmptyState
                title="No habits yet"
                description="Create a habit to add it to your daily list."
                action={
                  <Button
                    variant="primary"
                    data-perch="focus"
                    onClick={openNewHabitModal}
                  >
                    Create first habit
                  </Button>
                }
              />
            ) : (
              <>
                {todayState.today?.doFirst.length > 0 && (
                  <section className="space-y-2" aria-label="Do First habits">
                    <h2 className="px-0.5 text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--text-muted)]">
                      Do First
                    </h2>
                    <div className="space-y-2">
                      {todayState.today.doFirst.map((item) => (
                        <TodayHabitRow
                          key={item.habit.id}
                          item={addHabitDetails(item)}
                          doFirst
                          onEdit={openEditHabitModal}
                          onArchive={archiveTodayHabit}
                          onSaveStatus={todayState.saveStatus}
                          onClearStatus={todayState.clearStatus}
                        />
                      ))}
                    </div>
                  </section>
                )}

                {todayState.today?.scheduled.length > 0 && (
                  <section className="space-y-2" aria-label="Scheduled habits">
                    <h2 className="px-0.5 text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--text-muted)]">
                      Scheduled
                    </h2>
                    <div className="space-y-2">
                      {todayState.today.scheduled.map((item) => (
                        <TodayHabitRow
                          key={item.habit.id}
                          item={addHabitDetails(item)}
                          onEdit={openEditHabitModal}
                          onArchive={archiveTodayHabit}
                          onSaveStatus={todayState.saveStatus}
                          onClearStatus={todayState.clearStatus}
                        />
                      ))}
                    </div>
                  </section>
                )}

                {todayState.today?.unscheduled.length > 0 && (
                  <details className="min-w-0">
                    <summary className="cursor-pointer rounded-md px-1 py-2 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
                      Not scheduled today
                      <span className="mono-num ml-2 text-[var(--text-muted)]">
                        {todayState.today.unscheduled.length}
                      </span>
                    </summary>
                    <div className="mt-2 space-y-2">
                      {todayState.today.unscheduled.map((item) => (
                        <TodayHabitRow
                          key={item.habit.id}
                          item={addHabitDetails(item)}
                          onEdit={openEditHabitModal}
                          onArchive={archiveTodayHabit}
                          onSaveStatus={todayState.saveStatus}
                          onClearStatus={todayState.clearStatus}
                        />
                      ))}
                    </div>
                  </details>
                )}
              </>
            )}
          </div>

          <aside className="min-w-0 space-y-4" aria-label="Daily summary">
            {todayState.today && (
              <Panel accent="success" className="overflow-hidden">
                <div className="border-b border-[var(--border)] px-4 py-2.5">
                  <h2 className="text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--text-muted)]">
                    Daily progress
                  </h2>
                </div>
                <div className="space-y-3 p-4">
                  <div className="flex items-end justify-between gap-2">
                    <span className="text-xs text-[var(--text-secondary)]">
                      Done / scheduled
                    </span>
                    <span className="mono-num text-lg text-[var(--text-primary)]">
                      {completedCount}/{scheduledCount}
                    </span>
                  </div>
                  <div
                    className="h-1.5 overflow-hidden rounded-sm bg-[var(--border)]"
                    role="progressbar"
                    aria-label="Daily completion"
                    aria-valuemin={0}
                    aria-valuemax={scheduledCount}
                    aria-valuenow={completedCount}
                  >
                    <div
                      className="h-full bg-[var(--color-success)] transition-[width] duration-150"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between border-t border-[var(--border)] pt-3 text-[11px]">
                    <span className="text-[var(--text-muted)]">Due recall</span>
                    <span className="mono-num text-[var(--text-primary)]">
                      {todayState.today.dueRevisionCount}
                    </span>
                  </div>
                </div>
              </Panel>
            )}

            <UrgePausePanel date={date} />
          </aside>
        </div>
      )}
    </div>
  );
}
