import { useState } from 'react';
import { cn } from '../lib/utils';
import { Panel } from '../components/ui/Panel';
import { EmptyState } from '../components/ui/EmptyState';
import { Badge } from '../components/ui/Badge';

const SUBJECTS = [
  'All',
  'COA',
  'Discrete Math',
  'OS',
  'CN',
  'C',
  'DSA',
  'Applied Math',
];

export function RevisionPage() {
  const [selectedSubject, setSelectedSubject] = useState('All');

  return (
    <div className="space-y-5">
      {/* Subject Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="group"
          aria-label="Filter revision topics by subject"
          className="flex items-center gap-1.5 overflow-x-auto pb-1 max-w-full"
        >
          {SUBJECTS.map((subject) => {
            const active = subject === selectedSubject;
            return (
              <button
                key={subject}
                type="button"
                onClick={() => setSelectedSubject(subject)}
                aria-pressed={active}
                className={cn(
                  'h-8 shrink-0 rounded-[4px] border px-2.5 text-xs font-medium whitespace-nowrap transition-colors duration-[120ms] cursor-pointer',
                  active
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'border-[var(--border)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
                )}
              >
                {subject}
              </button>
            );
          })}
        </div>

        <Badge variant="neutral">Slice F</Badge>
      </div>

      {/* Queue / Table Empty Frame */}
      <Panel accent="recall" interactive className="overflow-hidden">
        <div className="hidden sm:grid sm:grid-cols-[minmax(0,2fr)_110px_90px_110px_90px] border-b border-[var(--border)] px-4 py-2.5 text-[10px] font-medium uppercase tracking-[0.06em] text-[var(--text-muted)]">
          <span>Topic</span>
          <span>Subject</span>
          <span>Stage</span>
          <span>Next Review</span>
          <span className="text-right">Priority</span>
        </div>

        <div className="p-4">
          <EmptyState
            title={`No revision topics in ${selectedSubject}`}
            description="Active-recall queue, required recall notes, and stage progression (1d → 3d → 7d → 14d → mastered) wire in Slice F."
            className="border-0 bg-transparent px-1 py-6"
          />
        </div>
      </Panel>
    </div>
  );
}
