import { cn } from '../../lib/utils';

const VARIANT_CLASSES = {
  neutral:
    'border-[var(--border-strong)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]',
  accent:
    'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]',
  frozen:
    'border-[var(--status-frozen)] bg-[var(--tile-freeze-bg)] text-[var(--status-frozen)]',
  missed:
    'border-[var(--status-missed)] bg-[var(--tile-missed-bg)] text-[var(--status-missed)]',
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
