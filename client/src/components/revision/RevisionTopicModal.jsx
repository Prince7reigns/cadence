import { useState } from 'react';
import {
  getRevisionErrorMessage,
  getRevisionFieldErrors,
} from '../../api/revision.api';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Modal } from '../ui/Modal';
import { cn } from '../../lib/utils';

const SUBJECT_SUGGESTIONS = [
  'COA',
  'Discrete Math',
  'OS',
  'CN',
  'C',
  'DSA',
  'Applied Math',
  'general',
];

const EFFORT_OPTIONS = [
  { value: 1, label: '1 · Light' },
  { value: 2, label: '2 · Medium' },
  { value: 3, label: '3 · Heavy' },
];

export function RevisionTopicModal({ open, topic, onClose, onSubmit }) {
  const isEditing = Boolean(topic);
  const [title, setTitle] = useState(topic?.title || '');
  const [subject, setSubject] = useState(topic?.subject || 'DSA');
  const [effortWeight, setEffortWeight] = useState(topic?.effortWeight || 2);
  const [prompt, setPrompt] = useState(topic?.prompt || '');
  const [answer, setAnswer] = useState(topic?.answer || '');
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState(null);
  const [pending, setPending] = useState(false);

  function clearFieldError(name) {
    setFieldErrors((prev) => {
      if (!prev[name]) return prev;
      const next = { ...prev };
      delete next[name];
      return next;
    });
    if (submitError) setSubmitError(null);
  }

  function validateLocal() {
    const errors = {};
    if (!title.trim()) errors.title = 'Title is required.';
    else if (title.trim().length > 120) errors.title = 'Max 120 characters.';

    if (!subject.trim()) errors.subject = 'Subject is required.';
    else if (subject.trim().length > 40) errors.subject = 'Max 40 characters.';

    if (!prompt.trim()) errors.prompt = 'Prompt / question is required.';
    else if (prompt.trim().length > 1000) errors.prompt = 'Max 1000 characters.';

    if (!answer.trim()) errors.answer = 'Target answer is required.';
    else if (answer.trim().length > 2000) errors.answer = 'Max 2000 characters.';

    return errors;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const localErrors = validateLocal();
    if (Object.keys(localErrors).length > 0) {
      setFieldErrors(localErrors);
      return;
    }

    setPending(true);
    setSubmitError(null);
    setFieldErrors({});
    try {
      await onSubmit({
        title: title.trim(),
        subject: subject.trim(),
        effortWeight: Number(effortWeight),
        prompt: prompt.trim(),
        answer: answer.trim(),
      });
    } catch (err) {
      const apiFields = getRevisionFieldErrors(err);
      if (Object.keys(apiFields).length > 0) {
        setFieldErrors(apiFields);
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
      title={isEditing ? 'Edit Revision Topic' : 'New Revision Topic'}
      description={
        isEditing
          ? 'Update the prompt, target answer, subject, or effort weight.'
          : 'Starts at stage 1d and queues immediately for active recall.'
      }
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
            form="revision-topic-form"
            variant="recall"
            size="sm"
            disabled={pending}
          >
            {pending
              ? isEditing
                ? 'Saving...'
                : 'Creating...'
              : isEditing
                ? 'Save Changes'
                : 'Create Topic'}
          </Button>
        </>
      }
    >
      <form
        id="revision-topic-form"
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

        <Input
          id="rev-title"
          label="Title"
          value={title}
          disabled={pending}
          onChange={(e) => {
            setTitle(e.target.value);
            clearFieldError('title');
          }}
          placeholder="e.g. Dijkstra Negative Weight Invariant"
          error={fieldErrors.title}
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <Input
              id="rev-subject"
              label="Subject"
              list="revision-subject-list"
              value={subject}
              disabled={pending}
              onChange={(e) => {
                setSubject(e.target.value);
                clearFieldError('subject');
              }}
              placeholder="e.g. DSA"
              error={fieldErrors.subject}
            />
            <datalist id="revision-subject-list">
              {SUBJECT_SUGGESTIONS.map((item) => (
                <option key={item} value={item} />
              ))}
            </datalist>
          </div>

          <div className="space-y-1.5">
            <label className="block text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--text-secondary)]">
              Effort Weight
            </label>
            <div className="grid grid-cols-3 gap-1.5">
              {EFFORT_OPTIONS.map((opt) => {
                const active = Number(effortWeight) === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    disabled={pending}
                    onClick={() => {
                      setEffortWeight(opt.value);
                      clearFieldError('effortWeight');
                    }}
                    className={cn(
                      'mono-num h-9 rounded-md border text-[11px] font-medium transition-colors cursor-pointer disabled:opacity-50',
                      active
                        ? 'border-[var(--color-recall)] bg-[var(--color-recall-wash)] text-[var(--color-recall)]'
                        : 'border-[var(--border-strong)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]'
                    )}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
            {fieldErrors.effortWeight && (
              <p className="text-xs text-[var(--status-missed)]" role="alert">
                {fieldErrors.effortWeight}
              </p>
            )}
          </div>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="rev-prompt"
            className="block text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--text-secondary)]"
          >
            Recall Prompt / Cue
          </label>
          <textarea
            id="rev-prompt"
            rows={3}
            value={prompt}
            disabled={pending}
            onChange={(e) => {
              setPrompt(e.target.value);
              clearFieldError('prompt');
            }}
            placeholder="Question or prompt to test active recall..."
            className={cn(
              'w-full rounded-md border bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] shadow-[inset_0_1px_2px_rgba(0,0,0,0.22)] transition-[border-color,box-shadow] duration-[140ms] focus:border-[var(--color-recall)] focus:outline-none disabled:opacity-50',
              fieldErrors.prompt
                ? 'border-[var(--status-missed)]'
                : 'border-[var(--border-strong)]'
            )}
          />
          {fieldErrors.prompt && (
            <p className="text-xs text-[var(--status-missed)]" role="alert">
              {fieldErrors.prompt}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="rev-answer"
            className="block text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--text-secondary)]"
          >
            Target Answer
          </label>
          <textarea
            id="rev-answer"
            rows={4}
            value={answer}
            disabled={pending}
            onChange={(e) => {
              setAnswer(e.target.value);
              clearFieldError('answer');
            }}
            placeholder="Reference answer revealed after attempting recall..."
            className={cn(
              'w-full rounded-md border bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] shadow-[inset_0_1px_2px_rgba(0,0,0,0.22)] transition-[border-color,box-shadow] duration-[140ms] focus:border-[var(--color-recall)] focus:outline-none disabled:opacity-50',
              fieldErrors.answer
                ? 'border-[var(--status-missed)]'
                : 'border-[var(--border-strong)]'
            )}
          />
          {fieldErrors.answer && (
            <p className="text-xs text-[var(--status-missed)]" role="alert">
              {fieldErrors.answer}
            </p>
          )}
        </div>
      </form>
    </Modal>
  );
}
