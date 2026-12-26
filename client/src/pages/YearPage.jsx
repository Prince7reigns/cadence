import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { RefreshCw } from 'lucide-react';
import { getYearErrorMessage, getYearSummary } from '../api/year.api';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { Panel } from '../components/ui/Panel';
import { cn } from '../lib/utils';
import { getLocalDateString } from '../utils/localDate';

const WEEKDAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const WEEKDAY_SHORT = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];
const MONTH_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

const HEAT_LEVEL_CLASSES = {
  0: 'border-[var(--border)] bg-[var(--tile-off)]',
  1: 'border-[color-mix(in_srgb,var(--color-success)_35%,var(--border))] bg-[color-mix(in_srgb,var(--color-success)_22%,transparent)]',
  2: 'border-[color-mix(in_srgb,var(--color-success)_55%,var(--border))] bg-[color-mix(in_srgb,var(--color-success)_45%,transparent)]',
  3: 'border-[color-mix(in_srgb,var(--color-success)_80%,var(--border))] bg-[color-mix(in_srgb,var(--color-success)_72%,transparent)]',
  4: 'border-[var(--color-success)] bg-[var(--color-success)]',
};

function formatPct(value) {
  if (value === null || value === undefined) return '—';
  return `${Number(value).toFixed(1)}%`;
}

function getWeekdayUtc(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

function buildHeatmapColumns(heatmap) {
  if (!heatmap || heatmap.length === 0) {
    return { columns: [], monthLabels: new Map() };
  }

  const leadingEmpty = getWeekdayUtc(heatmap[0].date);
  const padded = [
    ...Array.from({ length: leadingEmpty }, () => null),
    ...heatmap,
  ];
  while (padded.length % 7 !== 0) {
    padded.push(null);
  }

  const columns = [];
  const monthLabels = new Map();

  for (let colIndex = 0; colIndex < padded.length / 7; colIndex += 1) {
    const slice = padded.slice(colIndex * 7, colIndex * 7 + 7);
    columns.push(slice);
    for (const cell of slice) {
      if (cell && cell.date.endsWith('-01')) {
        const monthIdx = Number(cell.date.slice(5, 7)) - 1;
        if (!monthLabels.has(colIndex)) {
          monthLabels.set(colIndex, MONTH_SHORT[monthIdx]);
        }
      }
    }
  }

  return { columns, monthLabels };
}

function YearSkeleton() {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Loading yearly summary">
      <Panel className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[var(--border)] overflow-hidden">
        {[0, 1, 2, 3].map((idx) => (
          <div key={idx} className="px-4 py-3.5 space-y-2">
            <div className="h-2.5 w-20 rounded-[3px] bg-[var(--bg-hover)] animate-pulse" />
            <div className="h-6 w-16 rounded-[3px] bg-[var(--bg-hover)] animate-pulse" />
          </div>
        ))}
      </Panel>
      <Panel className="p-4 space-y-3">
        <div className="h-3 w-36 rounded-[3px] bg-[var(--bg-hover)] animate-pulse" />
        <div className="h-[116px] w-full rounded-[4px] bg-[var(--bg-hover)] animate-pulse" />
      </Panel>
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3">
        {Array.from({ length: 12 }, (_, idx) => (
          <Panel key={idx} className="p-3.5 space-y-2.5">
            <div className="h-3 w-20 rounded-[3px] bg-[var(--bg-hover)] animate-pulse" />
            <div className="h-1.5 w-full rounded-[2px] bg-[var(--bg-hover)] animate-pulse" />
            <div className="h-3 w-24 rounded-[3px] bg-[var(--bg-hover)] animate-pulse" />
          </Panel>
        ))}
      </div>
    </div>
  );
}

export function YearPage() {
  const { period, setPeriod } = useOutletContext();
  const navigate = useNavigate();
  const [fetched, setFetched] = useState({
    year: null,
    data: null,
    error: null,
    errorYear: null,
  });
  const [hoveredDay, setHoveredDay] = useState(null);
  const [showAllWeeks, setShowAllWeeks] = useState(false);

  const loadYear = useCallback(async (year) => {
    setFetched((prev) => ({ ...prev, error: null, errorYear: null }));
    setHoveredDay(null);
    try {
      const result = await getYearSummary(year, getLocalDateString());
      setFetched({ year, data: result, error: null, errorYear: null });
    } catch (err) {
      setFetched((prev) => ({
        ...prev,
        error: getYearErrorMessage(err),
        errorYear: year,
      }));
    }
  }, []);

  useEffect(() => {
    let active = true;

    getYearSummary(period.year, getLocalDateString())
      .then((result) => {
        if (!active) return;
        setFetched({ year: period.year, data: result, error: null, errorYear: null });
        setHoveredDay(null);
      })
      .catch((err) => {
        if (!active) return;
        setFetched((prev) => ({
          ...prev,
          error: getYearErrorMessage(err),
          errorYear: period.year,
        }));
      });

    return () => {
      active = false;
    };
  }, [period.year]);

  const data = fetched.data;
  const error = fetched.error;
  const isInitialLoading = data === null && fetched.errorYear !== period.year;
  const isSyncing =
    data !== null &&
    fetched.year !== period.year &&
    fetched.errorYear !== period.year;

  const { columns, monthLabels } = useMemo(
    () => buildHeatmapColumns(data?.heatmap),
    [data]
  );

  const totals = useMemo(() => {
    if (!data?.monthlyBreakdown) {
      return { completed: 0, planned: 0, frozen: 0 };
    }
    return data.monthlyBreakdown.reduce(
      (acc, m) => ({
        completed: acc.completed + m.completedCount,
        planned: acc.planned + m.effectivePlanned,
        frozen: acc.frozen + m.frozenCount,
      }),
      { completed: 0, planned: 0, frozen: 0 }
    );
  }, [data]);

  const visibleWeeks = useMemo(() => {
    const weeks = data?.weeklyAudit || [];
    if (showAllWeeks) return weeks;
    const active = weeks.filter(
      (w) => w.effectivePlanned > 0 || w.completedCount > 0 || w.urgesLogged > 0
    );
    return active.length > 0 ? active : weeks.slice(0, 8);
  }, [data?.weeklyAudit, showAllWeeks]);

  function openMonth(monthNumber) {
    setPeriod({ year: period.year, month: monthNumber - 1 });
    navigate('/months');
  }

  if (isInitialLoading) {
    return <YearSkeleton />;
  }

  if (error && !data) {
    return (
      <Panel accent="alert" className="p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-medium text-[var(--color-alert)]">
            Failed to load {period.year} summary
          </p>
          <Badge variant="missed">Error</Badge>
        </div>
        <p className="text-xs text-[var(--text-secondary)]">{error}</p>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => loadYear(period.year)}
        >
          <RefreshCw size={13} strokeWidth={1.5} />
          <span>Retry</span>
        </Button>
      </Panel>
    );
  }

  const insights = data?.insights || {
    overallCompletionPct: null,
    bestStreakDays: 0,
    weakestWeekday: null,
    totalUrges: 0,
    urgeResistancePct: 0,
  };

  return (
    <div className="space-y-5">
      {error && (
        <Panel accent="alert" className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
          <p className="text-xs text-[var(--color-alert)]">{error}</p>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => loadYear(period.year)}
          >
            <RefreshCw size={13} strokeWidth={1.5} />
            <span>Retry</span>
          </Button>
        </Panel>
      )}

      {/* Unified 4-Cell Yearly KPI Ledger Strip */}
      <Panel
        accent="warning"
        interactive
        data-perch="warning"
        className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[var(--border)] overflow-hidden"
      >
        <div className="px-4 py-3.5">
          <p className="text-[10px] font-medium uppercase tracking-[0.06em] text-[var(--text-muted)]">
            Year Completion
          </p>
          <p className="mono-num mt-1 text-xl font-medium text-[var(--text-primary)]">
            {formatPct(insights.overallCompletionPct)}
          </p>
          <p className="mono-num mt-0.5 text-[11px] text-[var(--text-muted)]">
            {totals.completed} / {totals.planned} checks
          </p>
        </div>

        <div className="border-l border-[var(--border)] sm:border-l-0 px-4 py-3.5">
          <p className="text-[10px] font-medium uppercase tracking-[0.06em] text-[var(--text-muted)]">
            Best Streak
          </p>
          <p className="mono-num mt-1 text-xl font-medium text-[var(--text-primary)]">
            {insights.bestStreakDays > 0 ? `${insights.bestStreakDays}d` : '—'}
          </p>
          <p className="mono-num mt-0.5 text-[11px] text-[var(--text-muted)]">
            {data?.totalDays || 365}d {data?.isLeapYear ? 'leap' : 'std'}
          </p>
        </div>

        <div className="px-4 py-3.5">
          <p className="text-[10px] font-medium uppercase tracking-[0.06em] text-[var(--text-muted)]">
            Weakest Day
          </p>
          <p className="mono-num mt-1 text-xl font-medium text-[var(--text-primary)]">
            {insights.weakestWeekday !== null && insights.weakestWeekday !== undefined
              ? WEEKDAY_NAMES[insights.weakestWeekday]
              : '—'}
          </p>
          <p className="mono-num mt-0.5 text-[11px] text-[var(--text-muted)]">
            {totals.frozen} freezes used
          </p>
        </div>

        <div className="border-l border-[var(--border)] sm:border-l-0 px-4 py-3.5">
          <p className="text-[10px] font-medium uppercase tracking-[0.06em] text-[var(--text-muted)]">
            Urge Resistance
          </p>
          <p className="mono-num mt-1 text-xl font-medium text-[var(--text-primary)]">
            {insights.totalUrges > 0 ? formatPct(insights.urgeResistancePct) : '—'}
          </p>
          <p className="mono-num mt-0.5 text-[11px] text-[var(--text-muted)]">
            {insights.totalUrges} urges logged
          </p>
        </div>
      </Panel>

      {/* 365 / 366-Day Activity Heatmap */}
      <Panel accent="success" interactive className="p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h2 className="text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--text-muted)]">
              {data?.totalDays || 365}-Day Activity Heatmap
            </h2>
            {isSyncing && (
              <span className="mono-num text-[10px] text-[var(--text-muted)]">
                Syncing...
              </span>
            )}
          </div>

          <div
            className="mono-num text-[11px] text-[var(--text-secondary)] min-h-[16px]"
            aria-live="polite"
          >
            {hoveredDay ? (
              <span>
                {hoveredDay.date} · {hoveredDay.completedCount}/
                {hoveredDay.effectivePlanned} · {formatPct(hoveredDay.completionPct)}
                {hoveredDay.frozenCount > 0 ? ` · ${hoveredDay.frozenCount} frz` : ''}
              </span>
            ) : (
              <span className="text-[var(--text-muted)]">
                Hover or focus a cell to inspect
              </span>
            )}
          </div>
        </div>

        <div className="overflow-x-auto pb-1">
          <div className="inline-block min-w-full">
            {/* Month Labels */}
            <div className="flex items-end pl-6 mb-1.5 gap-[3px]">
              {columns.map((_, colIndex) => (
                <div
                  key={colIndex}
                  className="w-[11px] shrink-0 text-[10px] leading-none text-[var(--text-muted)] mono-num"
                >
                  {monthLabels.get(colIndex) || ''}
                </div>
              ))}
            </div>

            {/* Matrix: Weekday axis + week columns */}
            <div className="flex items-start gap-1.5">
              <div className="grid grid-rows-7 gap-[3px] w-4 shrink-0 pt-[1px]">
                {WEEKDAY_SHORT.map((dayLabel, idx) => (
                  <span
                    key={idx}
                    className="h-[11px] text-[9px] leading-[11px] text-[var(--text-muted)] mono-num text-right pr-0.5"
                  >
                    {idx % 2 === 1 ? dayLabel : ''}
                  </span>
                ))}
              </div>

              <div className="flex gap-[3px]">
                {columns.map((week, colIndex) => (
                  <div key={colIndex} className="grid grid-rows-7 gap-[3px]">
                    {week.map((cell, rowIndex) => {
                      if (!cell) {
                        return (
                          <span
                            key={`pad-${colIndex}-${rowIndex}`}
                            className="h-[11px] w-[11px]"
                            aria-hidden="true"
                          />
                        );
                      }

                      const label = `${cell.date}: ${cell.completedCount}/${cell.effectivePlanned} (${formatPct(cell.completionPct)})`;
                      return (
                        <button
                          key={cell.date}
                          type="button"
                          data-perch={cell.level > 0 ? 'success' : undefined}
                          title={label}
                          aria-label={label}
                          onMouseEnter={() => setHoveredDay(cell)}
                          onFocus={() => setHoveredDay(cell)}
                          className={cn(
                            'h-[11px] w-[11px] rounded-[2px] border transition-transform duration-[100ms] hover:scale-125 focus:scale-125 cursor-pointer',
                            HEAT_LEVEL_CLASSES[cell.level] || HEAT_LEVEL_CLASSES[0]
                          )}
                        />
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Legend */}
        <div className="flex items-center justify-between border-t border-[var(--border)] pt-2.5 text-[10px] text-[var(--text-muted)]">
          <span className="mono-num">
            {period.year} · {data?.isLeapYear ? 'Leap Year (366)' : 'Standard Year (365)'}
          </span>
          <div className="flex items-center gap-1.5">
            <span>Less</span>
            {[0, 1, 2, 3, 4].map((lvl) => (
              <span
                key={lvl}
                className={cn('h-[10px] w-[10px] rounded-[2px] border', HEAT_LEVEL_CLASSES[lvl])}
                aria-hidden="true"
              />
            ))}
            <span>More</span>
          </div>
        </div>
      </Panel>

      {/* 12-Month Summary Card Grid */}
      <section aria-label="12-month summary" className="space-y-2.5">
        <div className="flex items-center justify-between px-0.5">
          <h2 className="text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--text-muted)]">
            12-Month Breakdown
          </h2>
          <span className="text-[11px] text-[var(--text-muted)]">
            Click a month to open ledger
          </span>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3">
          {(data?.monthlyBreakdown || []).map((item) => {
            const pctWidth =
              item.completionPct === null ? 0 : Math.min(100, item.completionPct);
            const unmet = Math.max(0, item.effectivePlanned - item.completedCount);

            return (
              <button
                key={item.month}
                type="button"
                data-perch="success"
                onClick={() => openMonth(item.month)}
                className="matte-panel panel-spotlight group text-left rounded-lg border border-[var(--border)] p-3.5 transition-colors duration-[140ms] hover:border-[var(--border-strong)] hover:bg-[var(--bg-hover)] cursor-pointer"
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-xs font-medium text-[var(--text-primary)] group-hover:text-[var(--color-success)] transition-colors">
                    {MONTH_NAMES[item.month - 1]}
                  </span>
                  <span className="mono-num text-sm font-medium text-[var(--text-primary)]">
                    {formatPct(item.completionPct)}
                  </span>
                </div>

                <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-[2px] bg-[var(--bg-hover)] border border-[var(--border)]">
                  <div
                    className="h-full bg-[var(--color-success)] transition-[width] duration-300"
                    style={{ width: `${pctWidth}%` }}
                  />
                </div>

                <div className="mt-2.5 flex items-center justify-between gap-2 mono-num text-[11px] text-[var(--text-secondary)]">
                  <span>
                    {item.completedCount} / {item.effectivePlanned}
                  </span>
                  <span className="flex items-center gap-2 text-[10px] text-[var(--text-muted)]">
                    <span>Frz {item.frozenCount}</span>
                    <span>Gap {unmet}</span>
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Weekly Audit & Habit Breakdown */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Panel accent="recall" data-perch="recall" className="overflow-hidden">
          <div className="flex items-center justify-between border-b border-[var(--border)] px-4 py-2.5">
            <div>
              <h2 className="text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--text-muted)]">
                Weekly Audit
              </h2>
            </div>
            <div className="flex items-center gap-2">
              {(data?.weeklyAudit?.length || 0) > 8 && (
                <button
                  type="button"
                  onClick={() => setShowAllWeeks((v) => !v)}
                  className="mono-num text-[10px] uppercase tracking-[0.06em] text-[var(--color-recall)] hover:underline cursor-pointer"
                >
                  {showAllWeeks ? 'Active only' : `All ${data.weeklyAudit.length} wks`}
                </button>
              )}
              <Badge variant="recall">Derived</Badge>
            </div>
          </div>

          {visibleWeeks.length === 0 ? (
            <div className="p-4">
              <EmptyState
                title="No weekly activity yet"
                description="ISO week completion and urge resistance rows populate automatically as habits and urges are logged."
                className="border-0 bg-transparent px-1 py-4"
              />
            </div>
          ) : (
            <div className="divide-y divide-[var(--border)] max-h-[340px] overflow-y-auto">
              {visibleWeeks.map((week) => (
                <div
                  key={week.weekStart}
                  className="flex items-center justify-between gap-3 px-4 py-2.5 text-xs"
                >
                  <div className="min-w-0">
                    <p className="mono-num text-[var(--text-primary)]">
                      {week.weekStart} → {week.weekEnd}
                    </p>
                    <p className="mono-num mt-0.5 text-[10px] text-[var(--text-muted)]">
                      Urges: {week.urgesResisted}/{week.urgesLogged} resisted
                    </p>
                  </div>
                  <div className="text-right shrink-0 mono-num">
                    <p className="font-medium text-[var(--text-primary)]">
                      {formatPct(week.completionPct)}
                    </p>
                    <p className="text-[10px] text-[var(--text-muted)]">
                      {week.completedCount}/{week.effectivePlanned}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="border-t border-[var(--border)] px-4 py-2 text-[10px] text-[var(--text-muted)]">
            Derived from habit logs and urges; manual weekly reflection notes are deferred.
          </div>
        </Panel>

        <Panel accent="focus" data-perch="focus" className="overflow-hidden">
          <div className="flex items-center justify-between border-b border-[var(--border)] px-4 py-2.5">
            <h2 className="text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--text-muted)]">
              Habit Consistency
            </h2>
            <span className="mono-num text-[11px] text-[var(--text-muted)]">
              {data?.habitBreakdown?.length || 0} habits
            </span>
          </div>

          {(data?.habitBreakdown?.length || 0) === 0 ? (
            <div className="p-4">
              <EmptyState
                title={`No habits active in ${period.year}`}
                description="Create a habit or switch to another year to view per-habit completion and streaks."
                className="border-0 bg-transparent px-1 py-4"
              />
            </div>
          ) : (
            <div className="divide-y divide-[var(--border)] max-h-[340px] overflow-y-auto">
              {data.habitBreakdown.map((item) => {
                const pctWidth =
                  item.completionPct === null ? 0 : Math.min(100, item.completionPct);
                return (
                  <div key={item.habitId} className="px-4 py-3 space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-medium text-[var(--text-primary)] truncate">
                        {item.name}
                      </span>
                      <span className="mono-num shrink-0 text-[var(--text-secondary)]">
                        {formatPct(item.completionPct)}
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-[2px] bg-[var(--bg-hover)] border border-[var(--border)]">
                      <div
                        className="h-full bg-[var(--color-focus)] transition-[width] duration-300"
                        style={{ width: `${pctWidth}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between mono-num text-[10px] text-[var(--text-muted)]">
                      <span>
                        {item.completedCount} / {item.effectivePlanned} checks
                      </span>
                      <span>Best streak: {item.longestStreak}d</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Panel>
      </div>
    </div>
  );
}
