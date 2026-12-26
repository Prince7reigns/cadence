import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '../../lib/utils';

const ACCENT_ACTIVE = {
  focus:
    'border-[var(--color-focus)] bg-[var(--color-focus-wash)] text-[var(--color-focus)]',
  success:
    'border-[var(--color-success)] bg-[var(--color-success-wash)] text-[var(--color-success)]',
  warning:
    'border-[var(--color-warning)] bg-[var(--color-warning-wash)] text-[var(--color-warning)]',
  recall:
    'border-[var(--color-recall)] bg-[var(--color-recall-wash)] text-[var(--color-recall)]',
};

function buildPageTokens(page, totalPages) {
  if (totalPages <= 5) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  if (page <= 3) {
    return [1, 2, 3, 4, 'ellipsis-right', totalPages];
  }
  if (page >= totalPages - 2) {
    return [
      1,
      'ellipsis-left',
      totalPages - 3,
      totalPages - 2,
      totalPages - 1,
      totalPages,
    ];
  }
  return [
    1,
    'ellipsis-left',
    page - 1,
    page,
    page + 1,
    'ellipsis-right',
    totalPages,
  ];
}

export function Pagination({
  page,
  totalPages,
  total,
  limit,
  onPageChange,
  loading = false,
  accent = 'focus',
  className,
}) {
  if (!total || total <= 0) {
    return null;
  }

  const start = (page - 1) * limit + 1;
  const end = Math.min(page * limit, total);
  const tokens = buildPageTokens(page, totalPages);
  const activeClass = ACCENT_ACTIVE[accent] || ACCENT_ACTIVE.focus;

  return (
    <nav
      aria-label="Pagination"
      data-perch={accent}
      className={cn(
        'flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] px-3.5 py-2.5 shadow-[inset_0_1px_0_0_var(--surface-highlight)]',
        className
      )}
    >
      <div className="mono-num text-xs text-[var(--text-secondary)]">
        <span className="hidden sm:inline">
          {page <= totalPages
            ? `Showing ${start}–${end} of ${total}`
            : `Page ${page} of ${totalPages}`}
        </span>
        <span className="sm:hidden">
          {page} / {totalPages}
        </span>
      </div>

      <div className="flex items-center gap-1">
        <button
          type="button"
          data-perch={accent}
          disabled={loading || page <= 1}
          onClick={() => onPageChange(page - 1)}
          aria-label="Previous page"
          className="inline-flex h-8 items-center gap-1 rounded-md border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-2 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <ChevronLeft size={14} strokeWidth={1.5} />
          <span className="hidden sm:inline">Prev</span>
        </button>

        {tokens.map((token) => {
          if (typeof token === 'string') {
            return (
              <span
                key={token}
                className="mono-num px-1 text-xs text-[var(--text-muted)]"
                aria-hidden="true"
              >
                ...
              </span>
            );
          }

          const isCurrent = token === page;
          return (
            <button
              key={token}
              type="button"
              data-perch={accent}
              disabled={loading || isCurrent}
              onClick={() => onPageChange(token)}
              aria-current={isCurrent ? 'page' : undefined}
              className={cn(
                'mono-num inline-flex h-8 min-w-[32px] items-center justify-center rounded-md border px-2 text-xs font-medium transition-colors cursor-pointer disabled:cursor-default',
                isCurrent
                  ? activeClass
                  : 'border-[var(--border)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] disabled:opacity-45'
              )}
            >
              {token}
            </button>
          );
        })}

        <button
          type="button"
          data-perch={accent}
          disabled={loading || totalPages === 0 || page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          aria-label="Next page"
          className="inline-flex h-8 items-center gap-1 rounded-md border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-2 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <span className="hidden sm:inline">Next</span>
          <ChevronRight size={14} strokeWidth={1.5} />
        </button>
      </div>
    </nav>
  );
}
