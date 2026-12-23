import { useId } from 'react';
import { motion } from 'framer-motion';
import { cn } from '../../lib/utils';
import { HOVER_TILE, SPRING_SNAPPY, TAP_TILE } from '../../lib/motion';

const SIZE_MAP = {
  sm: 'h-4 w-4',
  md: 'h-6 w-6',
  lg: 'h-9 w-9',
};

const PERCH_BY_STATE = {
  full: 'success',
  minimum: 'warning',
  freeze: 'freeze',
  missed: 'alert',
  off: 'focus',
};

export function HeatTile({
  state = 'off',
  size = 'md',
  label,
  interactive = false,
  onClick,
  title,
  className,
  children,
}) {
  const patternId = useId();
  const sizeClass = SIZE_MAP[size] || SIZE_MAP.md;
  const isButton = typeof onClick === 'function';
  const Component = isButton ? motion.button : motion.span;
  const enableMotion = interactive || isButton;

  const visualClass = cn(
    'relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-[3px] border transition-[border-color,background-color,box-shadow] duration-[140ms]',
    isButton && 'cursor-pointer',
    sizeClass,
    state === 'full' &&
      'border-[var(--color-success)] bg-[var(--color-success)] tile-full-glow',
    state === 'minimum' &&
      'border-[var(--color-warning)] bg-[var(--color-warning-wash)] shadow-[inset_0_1px_0_0_var(--surface-highlight)]',
    state === 'freeze' &&
      'border-[var(--color-freeze)] bg-[var(--tile-freeze-bg)] shadow-[inset_0_1px_0_0_var(--surface-highlight)]',
    state === 'missed' &&
      'border-[var(--color-alert)] bg-[var(--tile-missed-bg)] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.03)]',
    state === 'off' &&
      'border-[var(--border)] bg-[var(--tile-off)] shadow-[inset_0_1px_1px_rgba(0,0,0,0.22)] hover:border-[var(--border-strong)]',
    className
  );

  return (
    <Component
      type={isButton ? 'button' : undefined}
      onClick={onClick}
      title={title}
      data-perch={PERCH_BY_STATE[state]}
      role={isButton ? undefined : 'img'}
      aria-label={
        label ||
        (state === 'full'
          ? 'Full completion'
          : state === 'minimum'
            ? 'Minimum completion'
            : state === 'freeze'
              ? 'Frozen'
              : state === 'missed'
                ? 'Missed'
                : 'Off or unlogged')
      }
      whileHover={enableMotion ? HOVER_TILE : undefined}
      whileTap={enableMotion ? TAP_TILE : undefined}
      transition={SPRING_SNAPPY}
      className={visualClass}
    >
      {children && <span className="relative z-10">{children}</span>}

      {state === 'minimum' && (
        <svg
          className="absolute inset-0 h-full w-full"
          aria-hidden="true"
          preserveAspectRatio="none"
        >
          <defs>
            <pattern
              id={patternId}
              width="6"
              height="6"
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(45)"
            >
              <line
                x1="0"
                y1="0"
                x2="0"
                y2="6"
                stroke="var(--tile-min-stripe)"
                strokeWidth="2.2"
              />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill={`url(#${patternId})`} />
        </svg>
      )}

      {state === 'freeze' && (
        <span
          className="absolute bottom-1 right-1 h-1 w-1 border border-[var(--color-freeze)] bg-[var(--bg-surface)]"
          aria-hidden="true"
        />
      )}

      {state === 'missed' && (
        <span
          className="absolute right-1 top-1 h-1 w-1 rounded-[1px] bg-[var(--color-alert)]"
          aria-hidden="true"
        />
      )}
    </Component>
  );
}
