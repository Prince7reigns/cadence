import { useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { useTheme } from '../../hooks/useTheme';
import { Button } from '../ui/Button';
import { AmbientCompanion } from '../ui/AmbientCompanion';
import { Panel } from '../ui/Panel';

const COMPANION_STORAGE_KEY = 'cadence_companion';

function readCompanionPreference() {
  return localStorage.getItem(COMPANION_STORAGE_KEY) !== 'false';
}

export function AuthPageFrame({ title, authError, onRetryAuth, children, footer }) {
  const { pathname } = useLocation();
  const { theme, toggleTheme } = useTheme();
  const [companionEnabled] = useState(readCompanionPreference);

  return (
    <main className="relative flex min-h-screen items-center justify-center px-4 py-16">
      <AmbientCompanion enabled={companionEnabled} routeKey={pathname} />
      <div className="absolute right-4 top-4 z-10">
        <Button
          variant="ghost"
          size="sm"
          data-perch="focus"
          onClick={toggleTheme}
          aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
        >
          {theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
          <span>{theme === 'dark' ? 'Light' : 'Dark'} theme</span>
        </Button>
      </div>

      <Panel
        accent="focus"
        data-perch="focus"
        className="w-full max-w-[380px] space-y-5 p-5 sm:p-6"
      >
        <div className="space-y-1">
          <p className="mono-num text-[10px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
            Cadence
          </p>
          <h1 className="text-lg font-semibold tracking-[-0.02em] text-[var(--text-primary)]">
            {title}
          </h1>
        </div>

        {authError && (
          <div
            className="flex items-start justify-between gap-3 rounded-md border border-[var(--color-alert)] bg-[var(--color-alert-wash)] px-3 py-2.5"
            role="alert"
          >
            <p className="text-xs leading-relaxed text-[var(--text-primary)]">
              {authError}
            </p>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              data-perch="focus"
              className="shrink-0"
              onClick={onRetryAuth}
            >
              Retry
            </Button>
          </div>
        )}

        {children}
        {footer && (
          <div className="border-t border-[var(--border)] pt-4 text-center text-xs text-[var(--text-secondary)]">
            {footer}
          </div>
        )}
      </Panel>
    </main>
  );
}
