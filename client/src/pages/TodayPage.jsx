import { useOutletContext } from 'react-router-dom';
import { Panel } from '../components/ui/Panel';
import { Badge } from '../components/ui/Badge';
import { HabitMetaRow } from '../components/habits/HabitMetaRow';
import { HabitCollection } from '../components/habits/HabitCollection';

export function TodayPage() {
  const {
    habits,
    loading,
    error,
    refresh,
    archiveHabit,
    openNewHabitModal,
    openEditHabitModal,
  } = useOutletContext();
  const doFirstHabits = habits.filter((habit) => habit.isUncomfortable);
  const otherHabits = habits.filter((habit) => !habit.isUncomfortable);

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
      {/* Main Execution Column */}
      <div className="space-y-4 min-w-0">
        {doFirstHabits.length > 0 && (
          <Panel accent="warning" className="overflow-hidden">
            <div className="flex items-center justify-between border-b border-[var(--border)] px-4 py-2.5">
              <span className="text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--text-muted)]">
                Do First
              </span>
              <Badge variant="neutral">Pinned</Badge>
            </div>
            <div className="space-y-2 p-3">
              {doFirstHabits.map((habit) => (
                <HabitMetaRow
                  key={habit.id}
                  habit={habit}
                  onEdit={openEditHabitModal}
                  onArchive={archiveHabit}
                />
              ))}
            </div>
          </Panel>
        )}

        {(habits.length === 0 ||
          otherHabits.length > 0 ||
          loading ||
          error) && (
          <HabitCollection
            title="Habits"
            habits={otherHabits}
            loading={loading}
            error={error}
            refresh={refresh}
            onCreate={openNewHabitModal}
            onEdit={openEditHabitModal}
            onArchive={archiveHabit}
            emptyTitle="No habits yet"
            emptyDescription="Create a habit to add it to your list."
            showEmptyState={habits.length === 0}
          />
        )}

        <Panel className="px-4 py-3 flex items-center justify-between">
          <span className="text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--text-muted)]">
            Check-ins
          </span>
          <span className="text-xs text-[var(--text-muted)]">
            Available in a later slice
          </span>
        </Panel>
      </div>

      {/* Right Rail: Daily Score & Urge Pause */}
      <aside className="space-y-4 min-w-0">
        <Panel accent="success" interactive className="overflow-hidden">
          <div className="border-b border-[var(--border)] px-4 py-2.5">
            <h2 className="text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--text-muted)]">
              Daily Score
            </h2>
          </div>
          <div className="grid grid-cols-2 divide-x divide-[var(--border)]">
            <div className="px-4 py-3.5">
              <p className="text-[10px] uppercase tracking-[0.06em] text-[var(--text-muted)]">
                Completed
              </p>
              <p className="mono-num mt-1 text-lg font-medium text-[var(--text-primary)]">
                —
              </p>
            </div>
            <div className="px-4 py-3.5">
              <p className="text-[10px] uppercase tracking-[0.06em] text-[var(--text-muted)]">
                Due Recall
              </p>
              <p className="mono-num mt-1 text-lg font-medium text-[var(--text-primary)]">
                —
              </p>
            </div>
          </div>
          <div className="border-t border-[var(--border)] px-4 py-2.5 flex items-center justify-between">
            <span className="text-[11px] text-[var(--text-muted)]">Reference Date</span>
            <span className="mono-num text-[11px] text-[var(--text-secondary)]">
              Asia/Kolkata
            </span>
          </div>
        </Panel>

        <Panel accent="warning" interactive className="overflow-hidden">
          <div className="flex items-center justify-between border-b border-[var(--border)] px-4 py-2.5">
            <h2 className="text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--text-muted)]">
              Urge Pause
            </h2>
            <Badge variant="neutral">Slice D</Badge>
          </div>
          <div className="p-4 space-y-2">
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              Quick distraction capture and daily resistance count attach here in Slice D.
            </p>
            <div className="border-t border-[var(--border)] pt-2.5 flex items-center justify-between">
              <span className="text-xs text-[var(--text-muted)]">Logged today</span>
              <span className="mono-num text-xs text-[var(--text-primary)]">—</span>
            </div>
          </div>
        </Panel>
      </aside>
    </div>
  );
}
