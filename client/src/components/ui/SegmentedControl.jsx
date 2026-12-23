import { useId } from 'react';
import { motion } from 'framer-motion';
import { cn } from '../../lib/utils';
import { SPRING_SNAPPY, TAP_BUTTON } from '../../lib/motion';

const PERCH_BY_OPTION = {
  full: 'success',
  done: 'success',
  minimum: 'warning',
  min: 'warning',
  freeze: 'freeze',
  missed: 'alert',
  miss: 'alert',
};

export function SegmentedControl({
  options,
  value,
  onChange,
  size = 'md',
  layoutId,
  className,
  ariaLabel,
  disabled = false,
}) {
  const autoId = useId();
  const capsuleId = layoutId || `segmented-${autoId}`;

  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className={cn(
        'inline-flex items-center rounded-md border border-[var(--border)] bg-[var(--bg-canvas)] p-0.5 shadow-[inset_0_1px_2px_rgba(0,0,0,0.22)]',
        className
      )}
    >
      {options.map((opt) => {
        const optionValue = typeof opt === 'string' ? opt : opt.value;
        const optionLabel = typeof opt === 'string' ? opt : opt.label;
        const active = optionValue === value;
        const perch = PERCH_BY_OPTION[String(optionValue).toLowerCase()] || 'focus';

        return (
          <motion.button
            key={optionValue}
            type="button"
            whileTap={disabled ? undefined : TAP_BUTTON}
            disabled={disabled}
            onClick={() => onChange?.(optionValue)}
            aria-pressed={active}
            data-perch={active ? perch : undefined}
            className={cn(
              'mono-num relative inline-flex items-center justify-center rounded-[4px] font-medium whitespace-nowrap transition-colors duration-[120ms] cursor-pointer',
              size === 'sm' ? 'h-7 px-2.5 text-[11px]' : 'h-8 px-3 text-xs',
              active
                ? 'text-[var(--perch-color)]'
                : 'text-[var(--text-muted)] hover:text-[var(--text-secondary)]'
            )}
          >
            {active && (
              <motion.span
                layoutId={capsuleId}
                transition={SPRING_SNAPPY}
                data-perch={perch}
                aria-hidden="true"
                className="absolute inset-0 rounded-[4px] border border-[var(--perch-color)] bg-[var(--perch-wash)] shadow-[inset_0_1px_0_0_var(--surface-highlight)]"
              />
            )}
            <span className="relative z-10">{optionLabel}</span>
          </motion.button>
        );
      })}
    </div>
  );
}
