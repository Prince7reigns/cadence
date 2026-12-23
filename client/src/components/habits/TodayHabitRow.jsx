import { useState } from 'react';
import { getLogErrorMessage } from '../../api/log.api';
import { useCountdown } from '../../hooks/useCountdown';
import { formatCountdown } from '../../utils/localDate';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Modal } from '../ui/Modal';
import { SegmentedControl } from '../ui/SegmentedControl';
import { HabitMetaRow } from './HabitMetaRow';

const LOG_STATUS_OPTIONS = [
  { value: 'done', label: 'Done' },
  { value: 'frozen', label: 'Freeze' },
  { value: 'missed', label: 'Missed' },
];

export function TodayHabitRow({
  item,
  onEdit,
  onArchive,
  onSaveStatus,
  onClearStatus,
  doFirst = false,
}) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [noteOpen, setNoteOpen] = useState(false);
  const [noteValue, setNoteValue] = useState(item.log?.note || '');
  const timer = useCountdown(5 * 60);
  const { habit, log, freezeBudget } = item;

  async function saveStatus(status, note = log?.note || '') {
    setPending(true);
    setError('');
    try {
      await onSaveStatus(item, status, note);
      setNoteValue(note);
      setNoteOpen(false);
    } catch (requestError) {
      setError(getLogErrorMessage(requestError));
    } finally {
      setPending(false);
    }
  }

  async function clearStatus() {
    setPending(true);
    setError('');
    try {
      await onClearStatus(item);
      setNoteValue('');
    } catch (requestError) {
      setError(getLogErrorMessage(requestError));
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <HabitMetaRow
        habit={habit}
        onEdit={onEdit}
        onArchive={onArchive}
        className={doFirst ? 'border-l-2 border-l-[var(--color-warning)]' : ''}
      >
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[var(--text-secondary)]">
            <span>
              Streak <span className="mono-num text-[var(--text-primary)]">{item.currentStreak}</span>
            </span>
            <span>
              Freeze <span className="mono-num text-[var(--text-primary)]">{freezeBudget.used}/{freezeBudget.limit}</span>
            </span>
            {habit.frequencyType === 'weekly_target' && (
              <span>
                This week <span className="mono-num text-[var(--text-primary)]">{item.weeklyCompleted}/{item.weeklyTarget}</span>
              </span>
            )}
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <SegmentedControl
              ariaLabel={`Check-in status for ${habit.name}`}
              options={LOG_STATUS_OPTIONS}
              value={log?.status || null}
              onChange={(status) => saveStatus(status)}
              size="sm"
              disabled={pending}
              className="w-fit max-w-full"
            />
            <div className="flex flex-wrap items-center gap-1">
              {log && (
                <>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={pending}
                    onClick={() => {
                      setNoteValue(log.note || '');
                      setNoteOpen(true);
                    }}
                  >
                    {log.note ? 'Edit note' : 'Add note'}
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={pending}
                    onClick={clearStatus}
                  >
                    Clear
                  </Button>
                </>
              )}
            </div>
          </div>

          {log?.note && (
            <p className="text-xs leading-relaxed text-[var(--text-muted)]">
              Note: {log.note}
            </p>
          )}

          {error && (
            <p className="text-xs text-[var(--color-alert)]" role="alert">
              {error}
            </p>
          )}

          {doFirst && (
            <div className="flex flex-wrap items-center gap-2 border-t border-[var(--border)] pt-3">
              <span className="text-[11px] uppercase tracking-[0.06em] text-[var(--text-muted)]">
                5-minute start
              </span>
              <span className="mono-num text-sm text-[var(--text-primary)]">
                {formatCountdown(timer.remaining)}
              </span>
              <Button
                size="sm"
                variant="secondary"
                data-perch="focus"
                onClick={timer.running ? timer.pause : timer.start}
              >
                {timer.running ? 'Pause' : timer.remaining === 0 ? 'Restart' : 'Start'}
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => timer.reset()}
                disabled={timer.remaining === 300 && !timer.running}
              >
                Reset
              </Button>
            </div>
          )}
        </div>
      </HabitMetaRow>

      <Modal
        open={noteOpen}
        onClose={pending ? undefined : () => setNoteOpen(false)}
        title="Check-in note"
        description="Optional note saved with this check-in."
      >
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            saveStatus(log.status, noteValue);
          }}
        >
          <Input
            id={`habit-note-${habit.id}`}
            label="Note"
            maxLength={200}
            value={noteValue}
            onChange={(event) => {
              setNoteValue(event.target.value);
              setError('');
            }}
            hint="Up to 200 characters."
          />
          {error && (
            <p className="text-xs text-[var(--color-alert)]" role="alert">
              {error}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <Button
              variant="secondary"
              onClick={() => setNoteOpen(false)}
              disabled={pending}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              data-perch="focus"
              disabled={pending}
            >
              {pending ? 'Saving...' : 'Save note'}
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );
}
