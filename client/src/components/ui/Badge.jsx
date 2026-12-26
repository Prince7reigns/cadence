import { cn } from '../../lib/utils';

const VARIANT_CLASSES = {
  neutral:
    'border-[var(--border-strong)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]',
  accent:
    'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]',
  success:
    'border-[var(--color-success)] bg-[var(--color-success-wash)] text-[var(--color-success)]',
  warning:
    'border-[var(--color-warning)] bg-[var(--color-warning-wash)] text-[var(--color-warning)]',
  frozen:
    'border-[var(--status-frozen)] bg-[var(--tile-freeze-bg)] text-[var(--status-frozen)]',
  missed:
    'border-[var(--status-missed)] bg-[var(--tile-missed-bg)] text-[var(--status-missed)]',
  recall:
    'border-[var(--color-recall)] bg-[var(--color-recall-wash)] text-[var(--color-recall)]',
};

export function Badge({ variant = 'neutral', className, children, ...props }) {
  return (
    <span
      className={cn(
        'mono-num inline-flex items-center rounded-[4px] border px-1.5 py-0.5 text-[10px] font-medium uppercase leading-none tracking-[0.06em] whitespace-nowrap',
        VARIANT_CLASSES[variant] || VARIANT_CLASSES.neutral,
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}
