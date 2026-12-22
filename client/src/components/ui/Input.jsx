import { forwardRef } from 'react';
import { cn } from '../../lib/utils';

export const Input = forwardRef(function Input(
  { label, error, hint, id, className, wrapperClassName, ...props },
  ref
) {
  return (
    <div className={cn('space-y-1.5', wrapperClassName)}>
      {label && (
        <label
          htmlFor={id}
          className="block text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--text-secondary)]"
        >
          {label}
        </label>
      )}
      <input
        ref={ref}
        id={id}
        className={cn(
          'w-full h-9 rounded-md border bg-[var(--bg-canvas)] px-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] shadow-[inset_0_1px_2px_rgba(0,0,0,0.22)] transition-[border-color,box-shadow,background-color] duration-[140ms] focus:border-[var(--accent)] focus:shadow-[0_0_0_3px_var(--accent-glow)] focus:outline-none disabled:opacity-50',
          error ? 'border-[var(--status-missed)]' : 'border-[var(--border-strong)] hover:border-[var(--text-muted)]',
          className
        )}
        {...props}
      />
      {error && (
        <p className="text-xs text-[var(--status-missed)]" role="alert">
          {error}
        </p>
      )}
      {!error && hint && (
        <p className="text-xs text-[var(--text-muted)]">{hint}</p>
      )}
    </div>
  );
});
