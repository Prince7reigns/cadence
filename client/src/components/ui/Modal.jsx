import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { cn } from '../../lib/utils';
import { MODAL_BACKDROP, MODAL_PANEL, TAP_BUTTON } from '../../lib/motion';

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  className,
  bodyClassName,
}) {
  useEffect(() => {
    if (!open) return;

    function handleKeyDown(e) {
      if (e.key === 'Escape') {
        onClose?.();
      }
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="cadence-modal-backdrop"
          {...MODAL_BACKDROP}
          className="fixed inset-0 z-50 overflow-y-auto flex items-start sm:items-center justify-center p-4 bg-[var(--overlay)] backdrop-blur-[6px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby={title ? 'cadence-modal-title' : undefined}
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) {
              onClose?.();
            }
          }}
        >
          <motion.div
            key="cadence-modal-panel"
            {...MODAL_PANEL}
            className={cn(
              'matte-panel w-full max-h-[calc(100dvh-2rem)] flex flex-col overflow-hidden max-w-md rounded-lg border border-[var(--border-strong)] text-[var(--text-primary)]',
              className
            )}
          >
            <div className="flex shrink-0 items-start justify-between gap-4 border-b border-[var(--border)] px-5 py-4">
              <div className="min-w-0">
                {title && (
                  <h2
                    id="cadence-modal-title"
                    className="text-sm font-semibold tracking-[-0.01em] text-[var(--text-primary)]"
                  >
                    {title}
                  </h2>
                )}
                {description && (
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">
                    {description}
                  </p>
                )}
              </div>
              <motion.button
                type="button"
                whileTap={TAP_BUTTON}
                onClick={onClose}
                aria-label="Close dialog"
                className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-transparent text-[var(--text-secondary)] transition-colors duration-[120ms] hover:border-[var(--border)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X size={15} strokeWidth={1.5} />
              </motion.button>
            </div>
            <div
              className={cn(
                'flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 py-4',
                bodyClassName
              )}
            >
              {children}
            </div>
            {footer && (
              <div className="flex shrink-0 items-center justify-end gap-2 border-t border-[var(--border)] px-5 py-3">
                {footer}
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
