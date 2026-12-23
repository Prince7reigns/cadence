import { useState } from 'react';
import { getHabitErrorMessage } from '../../api/habit.api';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { HeatTile } from '../ui/HeatTile';
import { Input } from '../ui/Input';
import { Modal } from '../ui/Modal';
import { Panel } from '../ui/Panel';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const CATEGORIES = {
  health: 'Health',
  focus: 'Focus',
  learning: 'Learning',
  build: 'Build',
  mind: 'Mind',
  general: 'General',
};
const TILE_STATES = {
  done: 'full',
  missed: 'missed',
  frozen: 'freeze',
};

function getFrequencyLabel(habit) {
  if (habit.frequencyType === 'daily') return 'Daily';
  if (habit.frequencyType === 'weekly_target') {
    return `${habit.weeklyTarget} / week`;
  }
  return (habit.scheduledDays || []).map((day) => WEEKDAYS[day]).join(' · ');
}

function targetErrorMessage(error) {
  const details = error.response?.data?.error?.details;
  const targetDetail = Array.isArray(details)
    ? details.find((detail) => detail.path === 'targetCount')
    : null;
  return (
    targetDetail?.message ||
    error.response?.data?.error?.message ||
    getHabitErrorMessage(error)
  );
}

export function MonthlyHabitCard({
  row,
  habit,
  monthFirstDay,
  latestLogDate,
  logError,
  logPending,
  onEdit,
  onArchive,
  onTargetSave,
  onCycleDay,
}) {
  const [targetDraft, setTargetDraft] = useState('');
  const [editingTarget, setEditingTarget] = useState(false);
  const [targetError, setTargetError] = useState('');
  const [targetPending, setTargetPending] = useState(false);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [archivePending, setArchivePending] = useState(false);
  const [archiveError, setArchiveError] = useState('');

  const eligibleDaysCount = row.cells.filter((cell) => cell.scheduled).length;
  const overridden = row.overrideTargetCount !== null;

  function startTargetEdit() {
    setTargetDraft(String(row.basePlanned));
    setTargetError('');
    setEditingTarget(true);
    if (eligibleDaysCount > 0 && row.basePlanned === 0) {
      setTargetError('Enter a target from 1 to the eligible day count.');
    }
  }

  async function saveTarget(event) {
    event.preventDefault();
    const targetCount = Number(targetDraft);
    if (
      !Number.isInteger(targetCount) ||
      targetCount < 1 ||
      targetCount > eligibleDaysCount
    ) {
      setTargetError(`Enter a whole number from 1 to ${eligibleDaysCount}.`);
      return;
    }

    setTargetPending(true);
    setTargetError('');
    try {
      await onTargetSave(habit.id, targetCount);
      setEditingTarget(false);
    } catch (error) {
      setTargetError(targetErrorMessage(error));
    } finally {
      setTargetPending(false);
    }
  }

  async function archiveHabit() {
    setArchivePending(true);
    setArchiveError('');
    try {
      await onArchive(habit.id);
      setArchiveOpen(false);
    } catch (error) {
      setArchiveError(getHabitErrorMessage(error));
    } finally {
      setArchivePending(false);
    }
  }

  return (
    <>
      <Panel
        accent={habit.isUncomfortable ? 'warning' : 'focus'}
        className="flex flex-col gap-3 p-4"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex min-w-0 flex-wrap items-center gap-1.5">
            <h3 className="mr-1 text-sm font-semibold text-[var(--text-primary)]">
              {habit.name}
            </h3>
            <Badge variant="neutral" className="whitespace-nowrap">
              {CATEGORIES[habit.category] || habit.category}
            </Badge>
            <Badge variant="neutral" className="whitespace-nowrap">
              {habit.frequencyType === 'daily'
                ? 'Daily'
                : habit.frequencyType === 'weekdays'
                  ? 'Selected days'
                  : 'Weekly target'}
            </Badge>
            {habit.isUncomfortable && (
              <Badge
                variant="accent"
                data-perch="warning"
                className="whitespace-nowrap"
              >
                Do First
              </Badge>
            )}
          </div>
          <Badge
            variant="neutral"
            className="mono-num shrink-0 whitespace-nowrap"
          >
            Freeze: {row.freezeBudget.used}/{row.freezeBudget.limit}
          </Badge>
        </div>

        <p className="mono-num text-[10px] text-[var(--text-muted)]">
          {getFrequencyLabel(habit)} <span className="mx-1">·</span> Starts{' '}
          {habit.startDate}
        </p>

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[var(--border)] bg-[var(--bg-canvas)] px-2.5 py-1.5">
          <div className="flex flex-wrap items-center gap-1.5 text-xs text-[var(--text-secondary)]">
            <span>
              Target:{' '}
              <span className="mono-num font-medium text-[var(--text-primary)]">
                {row.basePlanned}
              </span>{' '}
              / <span className="mono-num">{eligibleDaysCount}</span> days
            </span>
            {overridden && (
              <Badge variant="neutral" className="text-[9px]">
                Override
              </Badge>
            )}
          </div>

          {editingTarget ? (
            <form
              className="flex flex-wrap items-end gap-1.5"
              onSubmit={saveTarget}
            >
              <Input
                id={`target-${habit.id}`}
                label="Target"
                type="number"
                min="1"
                max={eligibleDaysCount}
                step="1"
                value={targetDraft}
                error={targetError}
                disabled={targetPending}
                wrapperClassName="w-24"
                onChange={(event) => {
                  setTargetDraft(event.target.value);
                  setTargetError('');
                }}
              />
              <Button
                type="submit"
                size="sm"
                variant="primary"
                data-perch="focus"
                disabled={targetPending || logPending}
              >
                {targetPending ? 'Saving...' : 'Save'}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                disabled={targetPending || logPending}
                onClick={() => setEditingTarget(false)}
              >
                Cancel
              </Button>
            </form>
          ) : (
            <Button
              type="button"
              size="sm"
              variant="secondary"
              data-perch="focus"
              disabled={eligibleDaysCount === 0 || logPending}
              onClick={startTargetEdit}
              title={
                eligibleDaysCount === 0
                  ? 'No eligible days in this month'
                  : 'Edit monthly target'
              }
            >
              Edit target
            </Button>
          )}
        </div>

        <div className="w-full max-w-[280px]">
          <div className="grid grid-cols-7 gap-1.5">
            {WEEKDAYS.map((day) => (
              <span
                key={day}
                className="mono-num text-center text-[9px] text-[var(--text-muted)]"
              >
                {day[0]}
              </span>
            ))}
          </div>
          <div className="mt-1 grid grid-cols-7 gap-1.5">
            {Array.from({ length: monthFirstDay }, (_, index) => (
              <span key={`offset-${index}`} aria-hidden="true" />
            ))}
            {row.cells.map((cell) => {
              const day = Number(cell.date.slice(-2));
              const isFuture = cell.date > latestLogDate;
              const canClick =
                !logPending &&
                !isFuture &&
                (cell.scheduled || Boolean(cell.status));
              const tileTextClass =
                cell.status === 'done'
                  ? 'text-[var(--accent-ink)]'
                  : cell.status === 'frozen'
                    ? 'text-[var(--accent-ink)]'
                    : cell.status === 'missed'
                      ? 'text-[var(--text-primary)]'
                      : 'text-[var(--text-muted)]';
              const tileColorClass =
                cell.status === 'frozen'
                  ? 'bg-[var(--color-freeze)]'
                  : cell.status === 'missed'
                    ? 'bg-[var(--bg-rail)]'
                    : '';
              const monthLabel = new Intl.DateTimeFormat('en', {
                month: 'short',
                timeZone: 'UTC',
              }).format(new Date(`${cell.date}T00:00:00Z`));
              const title =
                isFuture
                  ? `${monthLabel} ${day} — future dates cannot be logged yet`
                  : cell.scheduled || cell.status
                    ? `${monthLabel} ${day} — click to cycle`
                    : `${monthLabel} ${day} — not scheduled`;

              return (
                <HeatTile
                  key={cell.date}
                  state={TILE_STATES[cell.status] || 'off'}
                  size="md"
                  interactive={canClick}
                  onClick={
                    canClick ? () => onCycleDay(row, cell) : undefined
                  }
                  label={`${monthLabel} ${day}, ${cell.status || 'unlogged'}`}
                  title={title}
                  className={`h-auto min-h-[28px] max-h-9 w-full aspect-square text-[11px] font-semibold tabular-nums ${tileTextClass} ${tileColorClass}`}
                >
                  {day}
                </HeatTile>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-2">
          <p className="mono-num text-[9px] text-[var(--text-muted)]">
            Done {row.completedCount} · Freeze {row.frozenCount} · Miss{' '}
            {row.missedCount}
          </p>
          {(onEdit || onArchive) && (
            <div className="flex items-center gap-1">
              {onEdit && (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  data-perch="focus"
                  disabled={logPending}
                  onClick={() => onEdit(habit)}
                >
                  Edit
                </Button>
              )}
              {onArchive && (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  data-perch="alert"
                  disabled={logPending}
                  onClick={() => {
                    setArchiveError('');
                    setArchiveOpen(true);
                  }}
                >
                  Archive
                </Button>
              )}
            </div>
          )}
        </div>
        {logError && (
          <p className="text-xs text-[var(--color-alert)]" role="alert">
            {logError}
          </p>
        )}
      </Panel>

      <Modal
        open={archiveOpen}
        onClose={archivePending ? undefined : () => setArchiveOpen(false)}
        title="Archive habit?"
        description={`"${habit.name}" will be removed from your active habit list.`}
        footer={
          <>
            <Button
              type="button"
              variant="secondary"
              disabled={archivePending}
              onClick={() => setArchiveOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="danger"
              data-perch="alert"
              disabled={archivePending}
              onClick={archiveHabit}
            >
              {archivePending ? 'Archiving...' : 'Archive habit'}
            </Button>
          </>
        }
      >
        {archiveError && (
          <p
            className="rounded-md border border-[var(--color-alert)] bg-[var(--color-alert-wash)] px-3 py-2 text-xs text-[var(--text-primary)]"
            role="alert"
          >
            {archiveError}
          </p>
        )}
      </Modal>
    </>
  );
}
