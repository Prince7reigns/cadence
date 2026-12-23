import { Panel } from '../components/ui/Panel';
import { useOutletContext } from 'react-router-dom';
import { HabitCollection } from '../components/habits/HabitCollection';

const KPI_CELLS = [
  { label: 'Completion', value: '—' },
  { label: 'Completed / Planned', value: '—' },
  { label: 'Freeze Used', value: '—' },
  { label: 'Missed Days', value: '—' },
];

export function MonthsPage() {
  const {
    habits,
    loading,
    error,
    refresh,
    archiveHabit,
    openNewHabitModal,
    openEditHabitModal,
  } = useOutletContext();

  return (
    <div className="space-y-5">
      {/* Unified Single-Strip 4-Cell KPI Ledger Bar */}
      <Panel accent="success" interactive className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[var(--border)] overflow-hidden">
        {KPI_CELLS.map((cell, idx) => (
          <div
            key={cell.label}
            className={
              idx % 2 === 1
                ? 'border-l border-[var(--border)] sm:border-l-0 px-4 py-3.5'
                : 'px-4 py-3.5'
            }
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

      {/* Main Heat-Grid Area + Monthly Goals Side Rail */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_280px]">
        <section aria-label="Monthly habits" className="min-w-0">
          <HabitCollection
            title="Habits"
            habits={habits}
            loading={loading}
            error={error}
            refresh={refresh}
            onCreate={openNewHabitModal}
            onEdit={openEditHabitModal}
            onArchive={archiveHabit}
            emptyTitle="No habits yet"
            emptyDescription="Create a habit to add it to your list."
          />
        </section>

        <aside aria-label="Monthly goals" className="space-y-2 min-w-0">
          <div className="flex items-center justify-between px-0.5">
            <h2 className="text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--text-muted)]">
              Monthly Goals
            </h2>
            <span className="mono-num text-xs text-[var(--text-muted)]">—</span>
          </div>

          <Panel accent="warning" className="p-4">
            <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
              Monthly outcome targets and progress tracks wire in Slice C.
            </p>
          </Panel>
        </aside>
      </div>
    </div>
  );
}
