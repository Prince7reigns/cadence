import { forwardRef } from 'react';
import { motion } from 'framer-motion';
import { cn } from '../../lib/utils';
import { SPRING_SNAPPY } from '../../lib/motion';

const VARIANT_CLASSES = {
  primary:
    'bg-[var(--color-focus)] text-[var(--accent-ink)] border border-[var(--color-focus)] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.34)] hover:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.42),0_0_14px_var(--color-focus-glow)] hover:brightness-[1.03]',
  success:
    'bg-[var(--color-success-wash)] text-[var(--color-success)] border border-[var(--color-success)] hover:brightness-[1.08]',
  warning:
    'bg-[var(--color-warning-wash)] text-[var(--color-warning)] border border-[var(--color-warning)] hover:brightness-[1.08]',
  secondary:
    'bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-strong)] shadow-[inset_0_1px_0_0_var(--surface-highlight)] hover:bg-[var(--bg-hover)] hover:border-[var(--text-muted)]',
  ghost:
    'bg-transparent text-[var(--text-secondary)] border border-transparent hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]',
  danger:
    'bg-[var(--color-alert-wash)] text-[var(--color-alert)] border border-[var(--color-alert)] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.04)] hover:brightness-[1.08]',
  recall:
    'bg-[var(--color-recall-wash)] text-[var(--color-recall)] border border-[var(--color-recall)] hover:brightness-[1.08]',
};

const VARIANT_PERCH = {
  primary: 'focus',
  success: 'success',
  warning: 'warning',
  secondary: 'focus',
  ghost: 'focus',
  danger: 'alert',
  recall: 'recall',
};

const SIZE_CLASSES = {
  sm: 'h-8 px-2.5 text-xs',
  md: 'h-9 px-3.5 text-sm',
};

export const Button = forwardRef(function Button(
  {
    variant = 'secondary',
    size = 'md',
    type = 'button',
    className,
    disabled,
    children,
    'data-perch': perch,
    ...props
  },
  ref
) {
  return (
    <motion.button
      ref={ref}
      type={type}
      disabled={disabled}
      whileTap={disabled ? undefined : { scale: 0.97 }}
      transition={SPRING_SNAPPY}
      data-perch={perch || VARIANT_PERCH[variant] || 'focus'}
      className={cn(
        'inline-flex items-center justify-center gap-1.5 rounded-md font-medium whitespace-nowrap transition-[color,background-color,border-color,box-shadow,filter] duration-[140ms] cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed',
        VARIANT_CLASSES[variant] || VARIANT_CLASSES.secondary,
        SIZE_CLASSES[size] || SIZE_CLASSES.md,
        className
      )}
      {...props}
    >
      {children}
    </motion.button>
  );
});
