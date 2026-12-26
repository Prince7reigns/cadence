import { cloneElement, useEffect, useState } from 'react';
import { NavLink, useLocation, useNavigate, useOutlet } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BookOpen,
  CalendarDays,
  CalendarRange,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  EyeOff,
  LogOut,
  Moon,
  Plus,
  Sun,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { EASE_OUT, ROUTE_TRANSITION, SPRING_SNAPPY, TAP_BUTTON } from '../../lib/motion';
import { useTheme } from '../../hooks/useTheme';
import { useApiHealth } from '../../hooks/useApiHealth';
import { useHabits } from '../../hooks/useHabits';
import { useAuth } from '../../context/useAuth';
import { downloadExport, parseExportErrorMessage } from '../../api/export.api';
import { Button } from '../ui/Button';
import { AmbientCompanion } from '../ui/AmbientCompanion';
import { Modal } from '../ui/Modal';
import { HabitFormModal } from '../habits/HabitFormModal';

const COMPANION_STORAGE_KEY = 'cadence_companion';

const NAV_ITEMS = [
  { to: '/', label: 'Today', icon: CheckSquare, end: true, perch: 'focus' },
  { to: '/months', label: 'Months', icon: CalendarDays, perch: 'success' },
  { to: '/year', label: 'Year', icon: CalendarRange, perch: 'warning' },
  { to: '/revision', label: 'Revision', icon: BookOpen, perch: 'recall' },
];

const VIEW_TITLES = {
  '/': 'Today',
  '/months': 'Months',
  '/year': 'Year',
  '/revision': 'Revision',
  '/_ui': 'UI Primitives',
};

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

function getHealthDisplay(health) {
  if (health.state === 'online') {
    return {
      dotClass: 'bg-[var(--color-success)] dot-online-glow',
      perch: 'success',
      label: 'API online',
    };
  }
  if (health.state === 'db_off') {
    return { dotClass: 'bg-[var(--color-alert)]', perch: 'alert', label: 'DB off' };
  }
  if (health.state === 'offline') {
    return { dotClass: 'bg-[var(--color-alert)]', perch: 'alert', label: 'Offline' };
  }
  return { dotClass: 'bg-[var(--text-muted)]', label: 'Checking...' };
}

function readCompanionPreference() {
  return localStorage.getItem(COMPANION_STORAGE_KEY) !== 'false';
}

export function AppShell() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const { health, refresh: refreshHealth } = useApiHealth();
  const { user, logout } = useAuth();
  const [newHabitOpen, setNewHabitOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState(null);
  const [habitFormKey, setHabitFormKey] = useState(0);
  const [companionEnabled, setCompanionEnabled] = useState(readCompanionPreference);
  const [exportOpen, setExportOpen] = useState(false);
  const [exportingFormat, setExportingFormat] = useState(null);
  const [exportError, setExportError] = useState(null);

  useEffect(() => {
    localStorage.setItem(COMPANION_STORAGE_KEY, String(companionEnabled));
  }, [companionEnabled]);

  function toggleCompanion() {
    setCompanionEnabled((enabled) => !enabled);
  }

  function handleLogout() {
    logout();
    navigate('/login', { replace: true });
  }

  function openNewHabitModal() {
    setEditingHabit(null);
    setHabitFormKey((key) => key + 1);
    setNewHabitOpen(true);
  }

  function openEditHabitModal(habit) {
    setEditingHabit(habit);
    setHabitFormKey((key) => key + 1);
  }

  const [period, setPeriod] = useState(() => {
    const now = new Date();
    return {
      year: now.getFullYear(),
      month: now.getMonth(), // 0-11
    };
  });

  const habitsState = useHabits(period);

  const outlet = useOutlet({
    period,
    setPeriod,
    theme,
    toggleTheme,
    companionEnabled,
    toggleCompanion,
    openNewHabitModal,
    openEditHabitModal,
    ...habitsState,
  });

  async function handleHabitSubmit(payload) {
    if (editingHabit) {
      await habitsState.editHabit(editingHabit.id, payload);
    } else {
      await habitsState.addHabit(payload);
    }
    setEditingHabit(null);
    setNewHabitOpen(false);
  }

  function closeHabitForm() {
    setNewHabitOpen(false);
    setEditingHabit(null);
  }

  async function handleExport(format) {
    setExportingFormat(format);
    setExportError(null);
    try {
      await downloadExport({ format });
      setExportOpen(false);
    } catch (err) {
      setExportError(await parseExportErrorMessage(err));
    } finally {
      setExportingFormat(null);
    }
  }

  const showPeriodStepper = pathname === '/months' || pathname === '/year';
  const viewTitle = VIEW_TITLES[pathname] || 'Cadence';
  const healthInfo = getHealthDisplay(health);
  const periodKey = pathname === '/year' ? `y-${period.year}` : `m-${period.year}-${period.month}`;

  function stepPeriod(delta) {
    setPeriod((prev) => {
      if (pathname === '/year') {
        return { ...prev, year: prev.year + delta };
      }
      const next = new Date(prev.year, prev.month + delta, 1);
      return { year: next.getFullYear(), month: next.getMonth() };
    });
  }

  return (
    <div className="min-h-screen text-[var(--text-primary)] overflow-x-hidden">
      <AmbientCompanion enabled={companionEnabled} routeKey={pathname} />

      {/* Desktop Left Rail */}
      <aside className="hidden md:flex md:fixed md:inset-y-0 md:left-0 md:w-[200px] md:flex-col border-r border-[var(--border)] bg-[var(--bg-rail)] z-30">
        {/* Brand */}
        <div className="flex h-12 items-center gap-2.5 border-b border-[var(--border)] px-4">
          <span
            className="h-3.5 w-3.5 shrink-0 rounded-[3px] bg-[var(--color-focus)] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.34)]"
            aria-hidden="true"
          />
          <span className="text-sm font-semibold tracking-[-0.01em] text-[var(--text-primary)]">
            Cadence
          </span>
        </div>

        {/* Navigation (4 routes only) */}
        <nav aria-label="Primary navigation" className="flex-1 py-3 px-2 space-y-0.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                data-perch={item.perch}
                className={({ isActive }) =>
                  cn(
                    'relative flex h-9 items-center gap-2.5 rounded-md px-2.5 text-[13px] font-medium transition-colors duration-[140ms]',
                    isActive
                      ? 'text-[var(--text-primary)]'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <>
                        <motion.span
                          layoutId="nav-active-surface"
                          transition={SPRING_SNAPPY}
                          className="absolute inset-0 rounded-md bg-[var(--bg-hover)] border border-[var(--border)] shadow-[inset_0_1px_0_0_var(--surface-highlight)]"
                          aria-hidden="true"
                        />
                        <motion.span
                          layoutId="nav-active-rail"
                          transition={SPRING_SNAPPY}
                          className="absolute left-0 top-1.5 bottom-1.5 w-[2px] rounded-[1px] bg-[var(--perch-color)] perch-glow"
                          aria-hidden="true"
                        />
                      </>
                    )}
                    <Icon size={15} strokeWidth={1.5} className="relative z-10" />
                    <span className="relative z-10">{item.label}</span>
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* Footer utilities */}
        <div className="border-t border-[var(--border)] p-2 space-y-1">
          <motion.button
            type="button"
            whileTap={TAP_BUTTON}
            onClick={toggleTheme}
            className="flex h-8 w-full items-center justify-between rounded-md px-2.5 text-xs text-[var(--text-secondary)] transition-colors duration-[140ms] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <span className="inline-flex items-center gap-2">
              {theme === 'dark' ? (
                <Moon size={14} strokeWidth={1.5} />
              ) : (
                <Sun size={14} strokeWidth={1.5} />
              )}
              <span>{theme === 'dark' ? 'Dark' : 'Light'}</span>
            </span>
            <span className="mono-num text-[10px] uppercase tracking-[0.06em] text-[var(--text-muted)]">
              Theme
            </span>
          </motion.button>

          <motion.button
            type="button"
            whileTap={TAP_BUTTON}
            onClick={toggleCompanion}
            aria-pressed={companionEnabled}
            aria-label={`Turn companion ${companionEnabled ? 'off' : 'on'}`}
            data-perch="focus"
            className="flex h-8 w-full items-center justify-between rounded-md px-2.5 text-xs text-[var(--text-secondary)] transition-colors duration-[140ms] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <span className="inline-flex items-center gap-2">
              {companionEnabled ? (
                <Eye size={14} strokeWidth={1.5} />
              ) : (
                <EyeOff size={14} strokeWidth={1.5} />
              )}
              <span>Companion</span>
            </span>
            <span className="mono-num text-[10px] uppercase tracking-[0.06em] text-[var(--text-muted)]">
              {companionEnabled ? 'On' : 'Off'}
            </span>
          </motion.button>

          <motion.button
            type="button"
            whileTap={TAP_BUTTON}
            onClick={refreshHealth}
            title={
              health.error
                ? `${health.error} (click to retry)`
                : health.timestamp
                  ? `Last check: ${health.timestamp}`
                  : 'Checking API health'
            }
            className="flex h-8 w-full items-center gap-2 rounded-md px-2.5 text-left text-xs text-[var(--text-secondary)] transition-colors duration-[140ms] hover:bg-[var(--bg-hover)] cursor-pointer"
          >
            <span
              className={cn('h-1.5 w-1.5 shrink-0 rounded-[1px]', healthInfo.dotClass)}
              data-perch={healthInfo.perch}
              aria-hidden="true"
            />
            <span className="mono-num text-[11px] truncate">{healthInfo.label}</span>
          </motion.button>

          <div className="grid grid-cols-2 gap-1 pt-1 border-t border-[var(--border)]">
            <button
              type="button"
              disabled={Boolean(exportingFormat)}
              onClick={() => {
                setExportError(null);
                setExportOpen(true);
              }}
              data-perch="focus"
              className="flex h-8 items-center justify-center gap-1 rounded-md text-[11px] text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] cursor-pointer disabled:opacity-50"
            >
              <Download size={13} strokeWidth={1.5} />
              <span>{exportingFormat ? 'Exporting...' : 'Export'}</span>
            </button>
            <button
              type="button"
              onClick={handleLogout}
              data-perch="alert"
              className="flex h-8 items-center justify-center gap-1 rounded-md text-[11px] text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <LogOut size={13} strokeWidth={1.5} />
              <span>Sign out</span>
            </button>
          </div>
          <div className="truncate px-2 pt-1 text-[10px] leading-relaxed text-[var(--text-muted)]">
            <p className="truncate font-medium text-[var(--text-secondary)]">
              {user?.displayName || user?.name || user?.email}
            </p>
            {user?.email && <p className="truncate">{user.email}</p>}
          </div>
        </div>
      </aside>

      {/* Main Content Wrapper */}
      <div className="md:pl-[200px] min-h-screen flex flex-col">
        {/* Sticky Translucent Top Header Bar (48px) */}
        <header className="sticky top-0 z-20 flex h-12 items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--bg-rail-translucent)] backdrop-blur-md px-4 md:px-6 shadow-[inset_0_-1px_0_0_rgba(255,255,255,0.02)]">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className="md:hidden h-3 w-3 shrink-0 rounded-[3px] bg-[var(--accent)]"
              aria-hidden="true"
            />
            <h1 className="text-sm font-semibold tracking-[-0.01em] text-[var(--text-primary)] truncate">
              {viewTitle}
            </h1>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {showPeriodStepper && (
              <div
                className="inline-flex h-8 items-center overflow-hidden rounded-md border border-[var(--border-strong)] bg-[var(--bg-canvas)] shadow-[inset_0_1px_0_0_var(--surface-highlight)]"
                aria-label="Period selector"
              >
                <motion.button
                  type="button"
                  whileTap={TAP_BUTTON}
                  onClick={() => stepPeriod(-1)}
                  aria-label={pathname === '/year' ? 'Previous year' : 'Previous month'}
                  className="inline-flex h-full w-7 items-center justify-center text-[var(--text-secondary)] transition-colors duration-[120ms] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <ChevronLeft size={14} strokeWidth={1.5} />
                </motion.button>
                <div className="relative flex min-w-[78px] sm:min-w-[116px] items-center justify-center overflow-hidden px-1.5 sm:px-2">
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.span
                      key={periodKey}
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.14, ease: EASE_OUT }}
                      className="mono-num text-[11px] sm:text-xs font-medium text-[var(--text-primary)] whitespace-nowrap"
                    >
                      {pathname === '/year' ? (
                        period.year
                      ) : (
                        <>
                          <span className="hidden sm:inline">
                            {MONTH_NAMES[period.month]} {period.year}
                          </span>
                          <span className="sm:hidden">
                            {MONTH_SHORT[period.month]} {period.year}
                          </span>
                        </>
                      )}
                    </motion.span>
                  </AnimatePresence>
                </div>
                <motion.button
                  type="button"
                  whileTap={TAP_BUTTON}
                  onClick={() => stepPeriod(1)}
                  aria-label={pathname === '/year' ? 'Next year' : 'Next month'}
                  className="inline-flex h-full w-7 items-center justify-center text-[var(--text-secondary)] transition-colors duration-[120ms] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <ChevronRight size={14} strokeWidth={1.5} />
                </motion.button>
              </div>
            )}

            <motion.button
              type="button"
              whileTap={TAP_BUTTON}
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
              className="md:hidden inline-flex h-8 w-8 items-center justify-center rounded-md border border-[var(--border-strong)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] shadow-[inset_0_1px_0_0_var(--surface-highlight)] transition-colors duration-[120ms] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              {theme === 'dark' ? (
                <Sun size={14} strokeWidth={1.5} />
              ) : (
                <Moon size={14} strokeWidth={1.5} />
              )}
            </motion.button>

            <motion.button
              type="button"
              whileTap={TAP_BUTTON}
              onClick={toggleCompanion}
              aria-pressed={companionEnabled}
              aria-label={`Turn companion ${companionEnabled ? 'off' : 'on'}`}
              title={`Companion ${companionEnabled ? 'on' : 'off'}`}
              data-perch="focus"
              className="md:hidden inline-flex h-8 w-8 items-center justify-center rounded-md border border-[var(--border-strong)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] shadow-[inset_0_1px_0_0_var(--surface-highlight)] transition-colors duration-[120ms] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              {companionEnabled ? (
                <Eye size={14} strokeWidth={1.5} />
              ) : (
                <EyeOff size={14} strokeWidth={1.5} />
              )}
            </motion.button>

            <motion.button
              type="button"
              whileTap={TAP_BUTTON}
              disabled={Boolean(exportingFormat)}
              onClick={() => {
                setExportError(null);
                setExportOpen(true);
              }}
              aria-label="Export data"
              title="Export data"
              data-perch="focus"
              className="md:hidden inline-flex h-8 w-8 items-center justify-center rounded-md border border-[var(--border-strong)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] shadow-[inset_0_1px_0_0_var(--surface-highlight)] transition-colors duration-[120ms] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] cursor-pointer disabled:opacity-50"
            >
              <Download size={14} strokeWidth={1.5} />
            </motion.button>

            <Button
              variant="primary"
              size="sm"
              data-perch="focus"
              onClick={openNewHabitModal}
            >
              <Plus size={14} strokeWidth={1.8} />
              <span className="hidden sm:inline">New Habit</span>
              <span className="sm:hidden">New</span>
            </Button>
          </div>
        </header>

        {/* Active View Content with Route Transition */}
        <main className="flex-1 w-full max-w-[1200px] mx-auto px-4 py-5 pb-20 md:px-6 md:py-6 md:pb-8">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={pathname} {...ROUTE_TRANSITION}>
              {outlet ? cloneElement(outlet, { key: pathname }) : null}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* Mobile Translucent Bottom Tab Bar (<md, 56px, 4 equal tabs) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed inset-x-0 bottom-0 z-30 grid h-14 grid-cols-4 border-t border-[var(--border)] bg-[var(--bg-rail-translucent)] backdrop-blur-md"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              data-perch={item.perch}
              className={({ isActive }) =>
                cn(
                  'relative flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors duration-[120ms]',
                  isActive
                    ? 'text-[var(--perch-color)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                )
              }
            >
              {({ isActive }) => (
                <motion.span
                  whileTap={TAP_BUTTON}
                  className="flex flex-col items-center justify-center gap-1 w-full h-full"
                >
                  {isActive && (
                    <motion.span
                      layoutId="mobile-nav-active"
                      transition={SPRING_SNAPPY}
                      className="absolute top-0 inset-x-3 h-[2px] rounded-[1px] bg-[var(--perch-color)] perch-glow"
                      aria-hidden="true"
                    />
                  )}
                  <Icon size={16} strokeWidth={1.5} />
                  <span>{item.label}</span>
                </motion.span>
              )}
            </NavLink>
          );
        })}
      </nav>

      <HabitFormModal
        key={habitFormKey}
        open={newHabitOpen || Boolean(editingHabit)}
        habit={editingHabit}
        onClose={closeHabitForm}
        onSubmit={handleHabitSubmit}
      />

      <Modal
        open={exportOpen}
        onClose={() => {
          if (!exportingFormat) setExportOpen(false);
        }}
        title="Export Data"
        description="Download all your habits, logs, targets, goals, urges, and revision topics."
        footer={
          <Button
            variant="ghost"
            size="sm"
            disabled={Boolean(exportingFormat)}
            onClick={() => setExportOpen(false)}
          >
            Close
          </Button>
        }
      >
        <div className="space-y-3">
          {exportError && (
            <div
              role="alert"
              className="rounded-md border border-[var(--color-alert)] bg-[var(--color-alert-wash)] px-3 py-2 text-xs text-[var(--color-alert)]"
            >
              {exportError}
            </div>
          )}
          <div className="grid grid-cols-2 gap-2.5">
            <Button
              variant="primary"
              size="md"
              disabled={Boolean(exportingFormat)}
              onClick={() => handleExport('json')}
            >
              {exportingFormat === 'json' ? 'Exporting...' : 'Download JSON'}
            </Button>
            <Button
              variant="secondary"
              size="md"
              disabled={Boolean(exportingFormat)}
              onClick={() => handleExport('csv')}
            >
              {exportingFormat === 'csv' ? 'Exporting...' : 'Download CSV'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
