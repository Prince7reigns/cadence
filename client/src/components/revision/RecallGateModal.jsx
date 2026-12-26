import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import {
  getRevisionErrorMessage,
  getRevisionFieldErrors,
} from '../../api/revision.api';
import { cn } from '../../lib/utils';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';

const NEXT_STAGE_MAP = {
  '1d': '3d',
  '3d': '7d',
  '7d': '14d',
  '14d': 'mastered',
  mastered: 'mastered',
};

export function RecallGateModal({ open, topic, onClose, onSubmit }) {
  const [revealed, setRevealed] = useState(false);
  const [note, setNote] = useState('');
  const [passed, setPassed] = useState(true);
  const [noteError, setNoteError] = useState(null);
  const [submitError, setSubmitError] = useState(null);
  const [pending, setPending] = useState(false);

  if (!topic) return null;

  const nextStageIfPassed = NEXT_STAGE_MAP[topic.stage] || 'mastered';

  async function handleSubmit(event) {
    event.preventDefault();
    const trimmed = note.trim();
    if (!trimmed) {
      setNoteError('Write a short recall note before submitting.');
      return;
    }
    if (trimmed.length > 500) {
      setNoteError('Recall note must be 500 characters or fewer.');
      return;
    }

    setPending(true);
    setNoteError(null);
    setSubmitError(null);
    try {
      await onSubmit(topic.id, { note: trimmed, passed });
    } catch (err) {
      const apiFields = getRevisionFieldErrors(err);
      if (apiFields.note) {
        setNoteError(apiFields.note);
      }
      setSubmitError(getRevisionErrorMessage(err));
    } finally {
      setPending(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={() => {
        if (!pending) onClose();
      }}
      title="Active Recall Check"
      description={`${topic.subject} · Stage ${topic.stage} · Priority ${topic.priorityScore}`}
      className="max-w-lg"
      footer={
        <>
          <Button
            variant="ghost"
            size="sm"
            disabled={pending}
            onClick={onClose}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            form="active-recall-form"
            variant={passed ? 'recall' : 'warning'}
            size="sm"
            disabled={pending || note.trim().length === 0}
          >
            {pending
              ? 'Submitting...'
              : passed
                ? `Advance to ${nextStageIfPassed}`
                : 'Reset to 1d'}
          </Button>
        </>
      }
    >
      <form
        id="active-recall-form"
        onSubmit={handleSubmit}
        className="space-y-4"
        noValidate
      >
        {submitError && (
          <div
            role="alert"
            className="rounded-md border border-[var(--color-alert)] bg-[var(--color-alert-wash)] px-3 py-2 text-xs text-[var(--color-alert)]"
          >
            {submitError}
          </div>
        )}

        <div className="space-y-2 rounded-md border border-[var(--border)] bg-[var(--bg-canvas)] p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              {topic.title}
            </h3>
            <div className="flex items-center gap-1.5">
              <Badge variant="recall">{topic.stage}</Badge>
              <Badge variant="neutral">P{topic.priorityScore}</Badge>
            </div>
          </div>
          <p className="text-xs leading-relaxed text-[var(--text-secondary)] whitespace-pre-wrap">
            {topic.prompt}
          </p>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--text-muted)]">
              Reference Answer
            </span>
            <Button
              variant="secondary"
              size="sm"
              disabled={pending}
              onClick={() => setRevealed((v) => !v)}
            >
              {revealed ? (
                <>
                  <EyeOff size={13} strokeWidth={1.5} />
                  <span>Hide Answer</span>
                </>
              ) : (
                <>
                  <Eye size={13} strokeWidth={1.5} />
                  <span>Reveal Answer</span>
                </>
              )}
            </Button>
          </div>

          {revealed ? (
            <div className="rounded-md border border-[var(--border-strong)] bg-[var(--bg-hover)] p-3 text-xs leading-relaxed text-[var(--text-primary)] whitespace-pre-wrap">
              {topic.answer}
            </div>
          ) : (
            <div className="rounded-md border border-dashed border-[var(--border)] px-3 py-2.5 text-[11px] text-[var(--text-muted)]">
              Recall from memory first, then reveal to verify.
            </div>
          )}
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label
              htmlFor="recall-note"
              className="block text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--text-secondary)]"
            >
              Recall Note (Required)
            </label>
            <span className="mono-num text-[10px] text-[var(--text-muted)]">
              {note.trim().length}/500
            </span>
          </div>
          <textarea
            id="recall-note"
            rows={3}
            value={note}
            disabled={pending}
            onChange={(e) => {
              setNote(e.target.value);
              if (noteError) setNoteError(null);
              if (submitError) setSubmitError(null);
            }}
            placeholder="Summarize what you recalled or what slipped..."
            className={cn(
              'w-full rounded-md border bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] shadow-[inset_0_1px_2px_rgba(0,0,0,0.22)] transition-[border-color,box-shadow] duration-[140ms] focus:border-[var(--color-recall)] focus:outline-none disabled:opacity-50',
              noteError
                ? 'border-[var(--status-missed)]'
                : 'border-[var(--border-strong)]'
            )}
          />
          {noteError && (
            <p className="text-xs text-[var(--status-missed)]" role="alert">
              {noteError}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <span className="block text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--text-secondary)]">
            Recall Outcome
          </span>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={pending}
              onClick={() => setPassed(true)}
              className={cn(
                'h-9 rounded-md border px-3 text-xs font-medium transition-colors cursor-pointer disabled:opacity-50',
                passed
                  ? 'border-[var(--color-recall)] bg-[var(--color-recall-wash)] text-[var(--color-recall)]'
                  : 'border-[var(--border-strong)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]'
              )}
            >
              Passed → {nextStageIfPassed}
            </button>
            <button
              type="button"
              disabled={pending}
              onClick={() => setPassed(false)}
              className={cn(
                'h-9 rounded-md border px-3 text-xs font-medium transition-colors cursor-pointer disabled:opacity-50',
                !passed
                  ? 'border-[var(--color-warning)] bg-[var(--color-warning-wash)] text-[var(--color-warning)]'
                  : 'border-[var(--border-strong)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]'
              )}
            >
              Missed → reset 1d
            </button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
