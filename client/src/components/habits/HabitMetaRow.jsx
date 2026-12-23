import { useState } from 'react';
import { getHabitErrorMessage } from '../../api/habit.api';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { Panel } from '../ui/Panel';
import { cn } from '../../lib/utils';

const CATEGORY_LABELS = {
  health: 'Health',
  focus: 'Focus',
  learning: 'Learning',
  build: 'Build',
  mind: 'Mind',
  general: 'General',
};

function getFrequencyLabel(habit) {
  if (habit.frequencyType === 'daily') return 'Daily';
  if (habit.frequencyType === 'weekly_target') {
    return `${habit.weeklyTarget} per week`;
  }
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  return (habit.scheduledDays || []).map((day) => days[day]).join(', ');
}

export function HabitMetaRow({
  habit,
  onEdit,
  onArchive,
  children,
  className,
}) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  async function handleArchive() {
    setPending(true);
    setError('');
    try {
      await onArchive(habit.id);
      setConfirmOpen(false);
    } catch (requestError) {
      setError(getHabitErrorMessage(requestError));
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <Panel
        accent={habit.isUncomfortable ? 'warning' : 'focus'}
        className={cn(
          'flex flex-wrap flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between',
          className
        )}
      >
        <div className="min-w-0 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="truncate text-sm font-medium text-[var(--text-primary)]">
              {habit.name}
            </h3>
            <Badge variant="neutral">{CATEGORY_LABELS[habit.category] || habit.category}</Badge>
            {habit.isUncomfortable && (
              <Badge variant="accent" data-perch="warning">
                Do First
              </Badge>
            )}
          </div>
          <p className="text-xs text-[var(--text-secondary)]">
            {getFrequencyLabel(habit)}
          </p>
          {habit.description && (
            <p className="whitespace-pre-wrap text-xs leading-relaxed text-[var(--text-muted)]">
              {habit.description}
            </p>
          )}
          <p className="mono-num text-[10px] text-[var(--text-muted)]">
            Starts {habit.startDate}
          </p>
        </div>

        {(onEdit || onArchive) && (
          <div className="flex shrink-0 items-center gap-2">
            {onEdit && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                data-perch="focus"
                onClick={() => onEdit(habit)}
              >
                Edit
              </Button>
            )}
            {onArchive && (
              <Button
                type="button"
                variant="danger"
                size="sm"
                data-perch="alert"
                onClick={() => {
                  setError('');
                  setConfirmOpen(true);
                }}
              >
                Archive
              </Button>
            )}
          </div>
        )}
        {children && (
          <div className="w-full basis-full border-t border-[var(--border)] pt-3">
            {children}
          </div>
        )}
        {error && (
          <p className="basis-full text-xs text-[var(--status-missed)]" role="alert">
            {error}
          </p>
        )}
      </Panel>

      <Modal
        open={confirmOpen}
        onClose={pending ? undefined : () => setConfirmOpen(false)}
        title="Archive habit?"
        description={`“${habit.name}” will be removed from your active habit list.`}
      >
        {error && (
          <p
            className="mb-4 rounded-md border border-[var(--color-alert)] bg-[var(--color-alert-wash)] px-3 py-2 text-xs text-[var(--text-primary)]"
            role="alert"
          >
            {error}
          </p>
        )}
        <div className="flex justify-end gap-2">
          <Button
            type="button"
            variant="secondary"
            disabled={pending}
            onClick={() => setConfirmOpen(false)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="danger"
            data-perch="alert"
            disabled={pending}
            onClick={handleArchive}
          >
            {pending ? 'Archiving...' : 'Archive habit'}
          </Button>
        </div>
      </Modal>
    </>
  );
}
