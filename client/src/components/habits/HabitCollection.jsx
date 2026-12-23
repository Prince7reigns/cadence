import { EmptyState } from '../ui/EmptyState';
import { Button } from '../ui/Button';
import { HabitMetaRow } from './HabitMetaRow';

function HabitSkeleton() {
  return (
    <div className="space-y-2" aria-label="Loading habits" role="status">
      {[0, 1, 2].map((item) => (
        <div
          key={item}
          className="h-24 animate-pulse rounded-lg border border-[var(--border)] bg-[var(--bg-surface)]"
        />
      ))}
      <span className="sr-only">Loading habits...</span>
    </div>
  );
}

export function HabitCollection({
  title,
  habits,
  loading,
  error,
  refresh,
  onCreate,
  onEdit,
  onArchive,
  emptyTitle = 'No habits yet',
  emptyDescription = 'Create a habit to add it to your list.',
  showEmptyState = true,
}) {
  return (
    <section aria-label={title} className="min-w-0 space-y-2">
      <div className="flex items-center justify-between px-0.5">
        <h2 className="text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--text-muted)]">
          {title}
        </h2>
        {!loading && (
          <span className="mono-num text-xs text-[var(--text-muted)]">
            {habits.length}
          </span>
        )}
      </div>

      {error && (
        <div
          className="flex flex-col items-start gap-3 rounded-lg border border-[var(--color-alert)] bg-[var(--color-alert-wash)] p-4 sm:flex-row sm:items-center sm:justify-between"
          role="alert"
        >
          <p className="text-xs text-[var(--text-primary)]">{error}</p>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            data-perch="focus"
            onClick={refresh}
          >
            Retry
          </Button>
        </div>
      )}

      {loading ? (
        <HabitSkeleton />
      ) : habits.length > 0 ? (
        <div className="space-y-2">
          {habits.map((habit) => (
            <HabitMetaRow
              key={habit.id}
              habit={habit}
              onEdit={onEdit}
              onArchive={onArchive}
            />
          ))}
        </div>
      ) : (
        showEmptyState &&
        !error && (
          <EmptyState
            title={emptyTitle}
            description={emptyDescription}
            action={
              onCreate && (
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  data-perch="focus"
                  onClick={onCreate}
                >
                  Create first habit
                </Button>
              )
            }
          />
        )
      )}
    </section>
  );
}
