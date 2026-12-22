import { cn } from '../../lib/utils';

const PERCH_STATES = new Set([
  'focus',
  'success',
  'warning',
  'freeze',
  'alert',
  'recall',
]);

export function Panel({
  as: Component = 'div',
  interactive = false,
  accent,
  className,
  onPointerMove,
  children,
  ...props
}) {
  const perch = PERCH_STATES.has(accent) ? accent : undefined;

  function handlePointerMove(event) {
    if (interactive && event.pointerType !== 'touch') {
      const rect = event.currentTarget.getBoundingClientRect();
      event.currentTarget.style.setProperty('--mx', `${event.clientX - rect.left}px`);
      event.currentTarget.style.setProperty('--my', `${event.clientY - rect.top}px`);
    }
    onPointerMove?.(event);
  }

  return (
    <Component
      onPointerMove={interactive ? handlePointerMove : onPointerMove}
      data-perch={perch}
      className={cn(
        'matte-panel rounded-lg border border-[var(--border)]',
        interactive && 'panel-spotlight transition-colors duration-[160ms] hover:border-[var(--border-strong)]',
        className
      )}
      {...props}
    >
      {children}
    </Component>
  );
}
