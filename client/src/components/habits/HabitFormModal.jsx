import { useState } from 'react';
import { getHabitErrorMessage, getHabitFieldErrors } from '../../api/habit.api';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Modal } from '../ui/Modal';

const CATEGORIES = [
  ['health', 'Health'],
  ['focus', 'Focus'],
  ['learning', 'Learning'],
  ['build', 'Build'],
  ['mind', 'Mind'],
  ['general', 'General'],
];
const WEEKDAYS = [
  ['Sunday', 'Sun'],
  ['Monday', 'Mon'],
  ['Tuesday', 'Tue'],
  ['Wednesday', 'Wed'],
  ['Thursday', 'Thu'],
  ['Friday', 'Fri'],
  ['Saturday', 'Sat'],
];

function getDefaultDate() {
  const parts = new Intl.DateTimeFormat('en', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${values.year}-${values.month}-${values.day}`;
}

function createInitialValues(habit) {
  return {
    name: habit?.name || '',
    description: habit?.description || '',
    category: habit?.category || 'general',
    frequencyType: habit?.frequencyType || 'daily',
    scheduledDays: habit?.scheduledDays || [],
    weeklyTarget: habit?.weeklyTarget ?? 1,
    isUncomfortable: habit?.isUncomfortable || false,
    monthlyFreezeLimit: habit?.monthlyFreezeLimit ?? 2,
    startDate: habit?.startDate || getDefaultDate(),
    order: habit?.order ?? 0,
  };
}

function validate(values) {
  const errors = {};
  if (!values.name.trim() || values.name.trim().length > 80) {
    errors.name = 'Enter a name between 1 and 80 characters.';
  }
  if (values.description.trim().length > 280) {
    errors.description = 'Description must be 280 characters or fewer.';
  }
  if (values.frequencyType === 'weekdays' && values.scheduledDays.length === 0) {
    errors.scheduledDays = 'Select at least one day.';
  }
  if (
    values.frequencyType === 'weekly_target' &&
    (!Number.isInteger(Number(values.weeklyTarget)) ||
      Number(values.weeklyTarget) < 1 ||
      Number(values.weeklyTarget) > 7)
  ) {
    errors.weeklyTarget = 'Enter a weekly target from 1 to 7.';
  }
  if (
    String(values.monthlyFreezeLimit) === '' ||
    !Number.isInteger(Number(values.monthlyFreezeLimit)) ||
    Number(values.monthlyFreezeLimit) < 0 ||
    Number(values.monthlyFreezeLimit) > 5
  ) {
    errors.monthlyFreezeLimit = 'Enter a freeze limit from 0 to 5.';
  }
  if (!values.startDate) {
    errors.startDate = 'Choose a start date.';
  }
  if (
    !Number.isInteger(Number(values.order)) ||
    Number(values.order) < 0
  ) {
    errors.order = 'Order must be a non-negative whole number.';
  }
  return errors;
}

export function HabitFormModal({
  open,
  habit,
  onClose,
  onSubmit,
}) {
  const editing = Boolean(habit);
  const [values, setValues] = useState(() => createInitialValues(habit));
  const [fieldErrors, setFieldErrors] = useState({});
  const [alert, setAlert] = useState('');
  const [pending, setPending] = useState(false);

  function updateField(field, value) {
    setValues((current) => ({ ...current, [field]: value }));
    setFieldErrors((current) => {
      const next = { ...current };
      delete next[field];
      return next;
    });
    setAlert('');
  }

  function changeFrequency(frequencyType) {
    setValues((current) => ({
      ...current,
      frequencyType,
      scheduledDays: frequencyType === 'weekdays' ? current.scheduledDays : [],
      weeklyTarget:
        frequencyType === 'weekly_target' ? current.weeklyTarget || 1 : null,
    }));
    setFieldErrors((current) => {
      const next = { ...current };
      delete next.frequencyType;
      delete next.scheduledDays;
      delete next.weeklyTarget;
      return next;
    });
  }

  function toggleScheduledDay(day) {
    const scheduledDays = values.scheduledDays.includes(day)
      ? values.scheduledDays.filter((value) => value !== day)
      : [...values.scheduledDays, day].sort((a, b) => a - b);
    updateField('scheduledDays', scheduledDays);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const validationErrors = validate(values);
    setFieldErrors(validationErrors);
    setAlert('');
    if (Object.keys(validationErrors).length > 0) return;

    const payload = {
      name: values.name.trim(),
      description: values.description.trim(),
      category: values.category,
      frequencyType: values.frequencyType,
      scheduledDays:
        values.frequencyType === 'weekdays' ? values.scheduledDays : [],
      weeklyTarget:
        values.frequencyType === 'weekly_target'
          ? Number(values.weeklyTarget)
          : null,
      isUncomfortable: values.isUncomfortable,
      monthlyFreezeLimit: Number(values.monthlyFreezeLimit),
    };

    if (editing) {
      payload.order = Number(values.order);
    } else {
      payload.startDate = values.startDate;
    }

    setPending(true);
    try {
      await onSubmit(payload);
      onClose();
    } catch (requestError) {
      setFieldErrors(getHabitFieldErrors(requestError));
      setAlert(
        Object.keys(getHabitFieldErrors(requestError)).length > 0
          ? ''
          : getHabitErrorMessage(requestError)
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={pending ? undefined : onClose}
      title={editing ? 'Edit habit' : 'New habit'}
      description="Set the habit details and schedule."
      className="max-w-lg"
      footer={
        <>
          <Button
            type="button"
            variant="secondary"
            onClick={onClose}
            disabled={pending}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            form="habit-form"
            variant="primary"
            data-perch="focus"
            disabled={pending}
          >
            {pending ? 'Saving...' : editing ? 'Save changes' : 'Create habit'}
          </Button>
        </>
      }
    >
      <form
        id="habit-form"
        className="space-y-4"
        onSubmit={handleSubmit}
        noValidate
      >
        {alert && (
          <p
            className="rounded-md border border-[var(--color-alert)] bg-[var(--color-alert-wash)] px-3 py-2.5 text-xs text-[var(--text-primary)]"
            role="alert"
          >
            {alert}
          </p>
        )}

        <Input
          id="habit-name"
          label="Title"
          maxLength={80}
          required
          value={values.name}
          error={fieldErrors.name}
          onChange={(event) => updateField('name', event.target.value)}
        />
        <Input
          id="habit-description"
          label="Description"
          maxLength={280}
          value={values.description}
          error={fieldErrors.description}
          onChange={(event) => updateField('description', event.target.value)}
        />

        <div className="space-y-1.5">
          <label
            htmlFor="habit-category"
            className="block text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--text-secondary)]"
          >
            Category
          </label>
          <select
            id="habit-category"
            value={values.category}
            onChange={(event) => updateField('category', event.target.value)}
            className="h-9 w-full rounded-md border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 text-sm text-[var(--text-primary)]"
          >
            {CATEGORIES.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          {fieldErrors.category && (
            <p className="text-xs text-[var(--status-missed)]" role="alert">
              {fieldErrors.category}
            </p>
          )}
        </div>

        <div className="space-y-2">
          <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--text-secondary)]">
            Frequency
          </p>
          <div className="grid grid-cols-3 gap-2">
            {[
              ['daily', 'Daily'],
              ['weekdays', 'Selected days'],
              ['weekly_target', 'Weekly target'],
            ].map(([value, label]) => (
              <button
                key={value}
                type="button"
                aria-pressed={values.frequencyType === value}
                data-perch={values.frequencyType === value ? 'focus' : undefined}
                onClick={() => changeFrequency(value)}
                className={`min-h-9 rounded-md border px-2 text-xs transition-colors ${
                  values.frequencyType === value
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'border-[var(--border)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <p className="text-xs text-[var(--text-muted)]">
            Per-month target overrides are set on the Months page.
          </p>
          {fieldErrors.frequencyType && (
            <p className="text-xs text-[var(--status-missed)]" role="alert">
              {fieldErrors.frequencyType}
            </p>
          )}
        </div>

        {values.frequencyType === 'weekdays' && (
          <fieldset className="space-y-2">
            <legend className="text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--text-secondary)]">
              Scheduled days
            </legend>
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
              {WEEKDAYS.map(([name, label], day) => (
                <button
                  key={name}
                  type="button"
                  aria-label={name}
                  aria-pressed={values.scheduledDays.includes(day)}
                  data-perch={
                    values.scheduledDays.includes(day) ? 'success' : undefined
                  }
                  onClick={() => toggleScheduledDay(day)}
                  className={`h-9 rounded-md border text-xs ${
                    values.scheduledDays.includes(day)
                      ? 'border-[var(--color-success)] bg-[var(--color-success-wash)] text-[var(--color-success)]'
                      : 'border-[var(--border)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            {fieldErrors.scheduledDays && (
              <p className="text-xs text-[var(--status-missed)]" role="alert">
                {fieldErrors.scheduledDays}
              </p>
            )}
          </fieldset>
        )}

        {values.frequencyType === 'weekly_target' && (
          <Input
            id="habit-weekly-target"
            label="Checks per week"
            type="number"
            min="1"
            max="7"
            step="1"
            value={values.weeklyTarget}
            error={fieldErrors.weeklyTarget}
            onChange={(event) => updateField('weeklyTarget', event.target.value)}
          />
        )}

        <Input
          id="habit-monthly-freeze-limit"
          label="Monthly freeze limit"
          type="number"
          min="0"
          max="5"
          step="1"
          value={values.monthlyFreezeLimit}
          error={fieldErrors.monthlyFreezeLimit}
          onChange={(event) =>
            updateField('monthlyFreezeLimit', event.target.value)
          }
        />

        {!editing ? (
          <Input
            id="habit-start-date"
            label="Start date"
            type="date"
            value={values.startDate}
            error={fieldErrors.startDate}
            onChange={(event) => updateField('startDate', event.target.value)}
          />
        ) : (
          <div className="space-y-1.5">
            <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--text-secondary)]">
              Start date
            </p>
            <p className="mono-num text-xs text-[var(--text-muted)]">
              {values.startDate}
            </p>
          </div>
        )}

        {editing && (
          <Input
            id="habit-order"
            label="Order"
            type="number"
            min="0"
            step="1"
            value={values.order}
            error={fieldErrors.order}
            onChange={(event) => updateField('order', event.target.value)}
          />
        )}

        <label className="flex items-start gap-2.5 text-xs text-[var(--text-secondary)]">
          <input
            type="checkbox"
            checked={values.isUncomfortable}
            onChange={(event) =>
              updateField('isUncomfortable', event.target.checked)
            }
            className="mt-0.5 accent-[var(--accent)]"
          />
          <span>
            <span className="block font-medium text-[var(--text-primary)]">
              Do First / priority task
            </span>
            <span className="block text-[var(--text-muted)]">
              Pin this habit in the Do First section.
            </span>
          </span>
        </label>
        {fieldErrors.isUncomfortable && (
          <p className="text-xs text-[var(--status-missed)]" role="alert">
            {fieldErrors.isUncomfortable}
          </p>
        )}

      </form>
    </Modal>
  );
}
