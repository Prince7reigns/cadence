import { Panel } from '../components/ui/Panel';
import { EmptyState } from '../components/ui/EmptyState';
import { Badge } from '../components/ui/Badge';

const YEAR_KPIS = [
  { label: 'Year Completion', value: '—' },
  { label: 'Best Streak', value: '—' },
  { label: 'Weakest Day', value: '—' },
  { label: 'Urge Resistance', value: '—' },
];

export function YearPage() {
  return (
    <div className="space-y-5">
      {/* Unified 4-Cell Yearly KPI Ledger Strip */}
      <Panel accent="warning" interactive className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[var(--border)] overflow-hidden">
        {YEAR_KPIS.map((kpi, idx) => (
          <div
            key={kpi.label}
            className={
              idx % 2 === 1
                ? 'border-l border-[var(--border)] sm:border-l-0 px-4 py-3.5'
                : 'px-4 py-3.5'
            }
          >
            <p className="text-[10px] font-medium uppercase tracking-[0.06em] text-[var(--text-muted)]">
              {kpi.label}
            </p>
            <p className="mono-num mt-1 text-xl font-medium text-[var(--text-primary)]">
              {kpi.value}
            </p>
          </div>
        ))}
      </Panel>

      {/* Reserved 365/366-Day Heatmap Slot */}
      <section aria-label="Yearly heatmap" className="space-y-2">
        <div className="flex items-center justify-between px-0.5">
          <h2 className="text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--text-muted)]">
            365 / 366-Day Heatmap
          </h2>
          <Badge variant="neutral">Slice E</Badge>
        </div>
        <div className="overflow-x-auto">
          <EmptyState
            title="Heatmap container reserved"
            description="Full leap-year-aware intensity heatmap populates here once Slice E connects to GET /api/year/:year."
            className="min-h-[168px]"
          />
        </div>
      </section>

      {/* Monthly Summary & Weekly Audit Slots */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Panel accent="success" className="overflow-hidden">
          <div className="flex items-center justify-between border-b border-[var(--border)] px-4 py-2.5">
            <h2 className="text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--text-muted)]">
              Monthly Summary
            </h2>
            <span className="mono-num text-[11px] text-[var(--text-muted)]">Jan – Dec</span>
          </div>
          <div className="px-4 py-8">
            <p className="text-xs text-[var(--text-secondary)]">
              Derived monthly completion breakdown connects in Slice E.
            </p>
          </div>
        </Panel>

        <Panel accent="recall" className="overflow-hidden">
          <div className="flex items-center justify-between border-b border-[var(--border)] px-4 py-2.5">
            <h2 className="text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--text-muted)]">
              Weekly Audit
            </h2>
            <span className="mono-num text-[11px] text-[var(--text-muted)]">ISO Weeks</span>
          </div>
          <div className="px-4 py-8">
            <p className="text-xs text-[var(--text-secondary)]">
              Week-by-week completion and urge resistance rows connect in Slice E.
            </p>
          </div>
        </Panel>
      </div>
    </div>
  );
}
