import { useCallback, useEffect, useState } from 'react';
import {
  createUrge,
  getUrgeErrorMessage,
  getUrges,
} from '../../api/urge.api';
import { useCountdown } from '../../hooks/useCountdown';
import { formatCountdown } from '../../utils/localDate';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Modal } from '../ui/Modal';
import { Panel } from '../ui/Panel';
import { SegmentedControl } from '../ui/SegmentedControl';

const URGE_CATEGORIES = [
  ['social_media', 'Social media'],
  ['gaming', 'Gaming'],
  ['procrastination', 'Procrastination'],
  ['junk_food', 'Junk food'],
  ['shopping', 'Shopping'],
  ['other', 'Other'],
];

const OUTCOMES = [
  ['resisted', 'Yes, resumed'],
  ['delayed', 'Not yet, delayed'],
  ['acted', 'No, acted on urge'],
];
const MAX_AUDIT_NOTE_LENGTH = Math.max(
  ...OUTCOMES.flatMap(([outcome]) =>
    [false, true].map(
      (walkUsed) =>
        `Pause completed: yes; duration: 5 minutes; no-phone walk timer used: ${walkUsed ? 'yes' : 'no'}; resumed status: ${outcome}.`
          .length
    )
  )
);

const PAUSE_OPTIONS = [2, 3, 4, 5].map((minutes) => ({
  value: minutes,
  label: `${minutes} min`,
}));

export function UrgePausePanel({ date }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [category, setCategory] = useState('other');
  const [intensity, setIntensity] = useState(3);
  const [trigger, setTrigger] = useState('');
  const [note, setNote] = useState('');
  const [selectedOutcome, setSelectedOutcome] = useState('');
  const [selectedMinutes, setSelectedMinutes] = useState(2);
  const [walkEnabled, setWalkEnabled] = useState(false);
  const [walkTimerUsed, setWalkTimerUsed] = useState(false);
  const [pending, setPending] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [summary, setSummary] = useState(null);
  const [summaryError, setSummaryError] = useState('');
  const [summaryLoading, setSummaryLoading] = useState(true);
  const pauseTimer = useCountdown(selectedMinutes * 60);
  const walkTimer = useCountdown(10 * 60);

  const refreshSummary = useCallback(async () => {
    setSummaryLoading(true);
    setSummaryError('');
    try {
      const response = await getUrges({ date });
      setSummary(response.summary);
      return true;
    } catch (error) {
      setSummaryError(getUrgeErrorMessage(error));
      return false;
    } finally {
      setSummaryLoading(false);
    }
  }, [date]);

  useEffect(() => {
    let active = true;
    getUrges({ date })
      .then((response) => {
        if (active) {
          setSummary(response.summary);
          setSummaryError('');
        }
      })
      .catch((error) => {
        if (active) setSummaryError(getUrgeErrorMessage(error));
      })
      .finally(() => {
        if (active) setSummaryLoading(false);
      });

    return () => {
      active = false;
    };
  }, [date]);

  function openPauseModal() {
    setSubmitError('');
    setSelectedOutcome('');
    setSelectedMinutes(2);
    pauseTimer.reset(2 * 60);
    walkTimer.reset(10 * 60);
    setWalkEnabled(false);
    setWalkTimerUsed(false);
    setModalOpen(true);
  }

  function resetPauseTimer(minutes = selectedMinutes) {
    setSelectedOutcome('');
    setSelectedMinutes(minutes);
    pauseTimer.reset(minutes * 60);
  }

  function closePauseModal() {
    pauseTimer.pause();
    walkTimer.pause();
    setModalOpen(false);
  }

  const auditNote = `Pause completed: yes; duration: ${selectedMinutes} minutes; no-phone walk timer used: ${walkTimerUsed ? 'yes' : 'no'}; resumed status: ${selectedOutcome}.`;
  const maxUserNoteLength = 280 - MAX_AUDIT_NOTE_LENGTH - 1;

  async function saveOutcome(event) {
    event.preventDefault();
    if (!selectedOutcome || pauseTimer.remaining !== 0) return;

    setPending(true);
    setSubmitError('');
    try {
      await createUrge({
        date,
        category,
        intensity,
        outcome: selectedOutcome,
        trigger: trigger.trim(),
        note: `${auditNote}${note.trim() ? ` ${note.trim()}` : ''}`,
      });
      closePauseModal();
      setTrigger('');
      setNote('');
      setSelectedOutcome('');
      await refreshSummary();
    } catch (error) {
      setSubmitError(getUrgeErrorMessage(error));
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <Panel accent="warning" className="overflow-hidden">
        <div className="flex items-center justify-between border-b border-[var(--border)] px-4 py-2.5">
          <h2 className="text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--text-muted)]">
            Urge pause
          </h2>
          <span className="mono-num text-[10px] text-[var(--text-muted)]">
            {summaryLoading
              ? 'Loading'
              : summaryError
                ? 'Unavailable'
                : `${summary.total} today`}
          </span>
        </div>
        <div className="space-y-3 p-4">
          <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
            Pause before logging the outcome.
          </p>
          <Button
            variant="secondary"
            data-perch="warning"
            className="w-full"
            onClick={openPauseModal}
          >
            Start pause
          </Button>
          {summaryError ? (
            <div className="space-y-2" role="alert">
              <p className="text-xs text-[var(--color-alert)]">{summaryError}</p>
              <Button
                variant="ghost"
                size="sm"
                data-perch="focus"
                onClick={refreshSummary}
              >
                Retry urge summary
              </Button>
            </div>
          ) : (
            <div className="flex items-center justify-between border-t border-[var(--border)] pt-3 text-[11px]">
              <span className="text-[var(--text-muted)]">Resisted</span>
              <span className="mono-num text-[var(--text-primary)]">
                {summaryLoading
                  ? 'Loading'
                  : `${summary?.resisted ?? 0} / ${summary?.resistancePct ?? 0}%`}
              </span>
            </div>
          )}
        </div>
      </Panel>

      <Modal
        open={modalOpen}
        onClose={pending ? undefined : closePauseModal}
        title="Urge pause"
        description="Choose a pause interval, then record the outcome."
        className="flex max-h-[90vh] max-w-lg flex-col overflow-hidden"
        bodyClassName="min-h-0 flex-1 overflow-y-auto"
        footer={
          <>
            <Button
              variant="secondary"
              onClick={closePauseModal}
              disabled={pending}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              form="urge-pause-form"
              variant="primary"
              data-perch="success"
              disabled={
                pending ||
                pauseTimer.remaining !== 0 ||
                !selectedOutcome
              }
            >
              {pending ? 'Saving...' : 'Log Urge'}
            </Button>
          </>
        }
      >
        <form
          id="urge-pause-form"
          className="space-y-5"
          onSubmit={saveOutcome}
        >
          {submitError && (
            <p
              className="rounded-md border border-[var(--color-alert)] bg-[var(--color-alert-wash)] px-3 py-2 text-xs text-[var(--text-primary)]"
              role="alert"
            >
              {submitError}
            </p>
          )}

          <section className="space-y-2">
            <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--text-secondary)]">
              Pause duration
            </p>
            <SegmentedControl
              ariaLabel="Pause duration"
              options={PAUSE_OPTIONS}
              value={selectedMinutes}
              disabled={pauseTimer.running || pauseTimer.remaining === 0}
              onChange={(minutes) => resetPauseTimer(minutes)}
              className="flex w-full"
            />
            <div className="flex items-center gap-3">
              <span className="mono-num text-2xl text-[var(--text-primary)]">
                {formatCountdown(pauseTimer.remaining)}
              </span>
              <Button
                variant="secondary"
                data-perch="focus"
                onClick={pauseTimer.running ? pauseTimer.pause : pauseTimer.start}
                disabled={pauseTimer.remaining === 0}
              >
                {pauseTimer.running ? 'Pause' : 'Start'}
              </Button>
              <Button
                variant="ghost"
                onClick={() => resetPauseTimer()}
                disabled={pauseTimer.running}
              >
                Reset
              </Button>
            </div>
          </section>
          {pauseTimer.remaining > 0 && (
            <p className="text-xs text-[var(--text-muted)]">
              Complete the pause timer before logging the outcome.
            </p>
          )}

          <section className="space-y-2 border-t border-[var(--border)] pt-4">
            <label className="flex min-h-11 items-center gap-2 text-xs text-[var(--text-secondary)]">
              <input
                type="checkbox"
                checked={walkEnabled}
                onChange={(event) => {
                  const enabled = event.target.checked;
                  setWalkEnabled(enabled);
                  if (enabled) walkTimer.reset(10 * 60);
                  else walkTimer.pause();
                }}
                className="accent-[var(--color-focus)]"
              />
              No-phone walk - 10 minutes
            </label>
            {walkEnabled && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="mono-num text-lg text-[var(--text-primary)]">
                  {formatCountdown(walkTimer.remaining)}
                </span>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    if (walkTimer.running) {
                      walkTimer.pause();
                    } else {
                      setWalkTimerUsed(true);
                      walkTimer.start();
                    }
                  }}
                >
                  {walkTimer.running ? 'Pause walk' : 'Start walk'}
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => walkTimer.reset(10 * 60)}
                >
                  Reset
                </Button>
              </div>
            )}
          </section>

          {pauseTimer.remaining === 0 && (
            <section className="space-y-3 border-t border-[var(--border)] pt-4">
              <p className="text-xs font-medium text-[var(--text-primary)]">
                Resumed task?
              </p>
              <div className="flex flex-wrap gap-2">
                {OUTCOMES.map(([outcome, label]) => (
                  <Button
                    key={outcome}
                    variant={
                      selectedOutcome === outcome
                        ? outcome === 'resisted'
                          ? 'success'
                          : 'primary'
                        : 'secondary'
                    }
                    data-perch={
                      selectedOutcome === outcome
                        ? outcome === 'resisted'
                          ? 'success'
                          : 'focus'
                        : undefined
                    }
                    aria-pressed={selectedOutcome === outcome}
                    disabled={pending}
                    onClick={() => setSelectedOutcome(outcome)}
                  >
                    {label}
                  </Button>
                ))}
              </div>
            </section>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1.5">
              <span className="block text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--text-secondary)]">
                Category
              </span>
              <select
                value={category}
                onChange={(event) => {
                  setCategory(event.target.value);
                  setSubmitError('');
                }}
                disabled={pending}
                className="h-9 w-full rounded-md border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 text-xs text-[var(--text-primary)]"
              >
                {URGE_CATEGORIES.map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
            </label>
            <label className="space-y-1.5">
              <span className="block text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--text-secondary)]">
                Intensity
              </span>
              <select
                value={intensity}
                onChange={(event) => {
                  setIntensity(Number(event.target.value));
                  setSubmitError('');
                }}
                disabled={pending}
                className="h-9 w-full rounded-md border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 text-xs text-[var(--text-primary)]"
              >
                {[1, 2, 3, 4, 5].map((value) => (
                  <option key={value} value={value}>{value}</option>
                ))}
              </select>
            </label>
            <Input
              id="urge-trigger"
              label="Trigger"
              maxLength={120}
              value={trigger}
              onChange={(event) => {
                setTrigger(event.target.value);
                setSubmitError('');
              }}
              disabled={pending}
              wrapperClassName="sm:col-span-2"
            />
            <Input
              id="urge-note"
              label="Additional note"
              maxLength={maxUserNoteLength}
              value={note}
              onChange={(event) => {
                setNote(event.target.value);
                setSubmitError('');
              }}
              disabled={pending}
              wrapperClassName="sm:col-span-2"
              hint={`Pause details are saved with this note. ${maxUserNoteLength} characters available.`}
            />
          </div>
        </form>
      </Modal>
    </>
  );
}
