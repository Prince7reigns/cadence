import { useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Moon, Sun } from 'lucide-react';
import { Panel } from '../components/ui/Panel';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Badge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';
import { SegmentedControl } from '../components/ui/SegmentedControl';
import { EmptyState } from '../components/ui/EmptyState';
import { HeatTile } from '../components/ui/HeatTile';

const LOG_OPTIONS = [
  { value: 'full', label: 'Full' },
  { value: 'minimum', label: 'Min' },
  { value: 'freeze', label: 'Freeze' },
  { value: 'missed', label: 'Miss' },
];

const CYCLE_ORDER = ['off', 'full', 'minimum', 'freeze', 'missed'];

const TILE_META = {
  off: { label: 'Off', note: 'Recessed unlogged' },
  full: { label: 'Full', note: 'Backlit emerald' },
  minimum: { label: 'Minimum', note: 'Amber diagonal stripe' },
  freeze: { label: 'Freeze', note: 'Slate bordered dash' },
  missed: { label: 'Miss', note: 'Terracotta center dot' },
};

const INITIAL_ROW = ['full', 'full', 'minimum', 'freeze', 'missed', 'off', 'full'];

export function UiPreviewPage() {
  const { theme, toggleTheme } = useOutletContext();
  const [segmentValue, setSegmentValue] = useState('full');
  const [rowStates, setRowStates] = useState(INITIAL_ROW);
  const [modalOpen, setModalOpen] = useState(false);

  function cycleTile(index) {
    setRowStates((prev) =>
      prev.map((current, i) => {
        if (i !== index) return current;
        const nextIdx = (CYCLE_ORDER.indexOf(current) + 1) % CYCLE_ORDER.length;
        return CYCLE_ORDER[nextIdx];
      })
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border)] pb-3">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--text-muted)]">
            Unlisted Dev Route · /_ui
          </p>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Interactive matte hardware playground. Hover spotlight, sliding capsule, keycap tiles, frosted modal.
          </p>
        </div>
        <Button variant="secondary" size="sm" onClick={toggleTheme}>
          {theme === 'dark' ? (
            <>
              <Sun size={14} strokeWidth={1.5} />
              <span>Preview Light</span>
            </>
          ) : (
            <>
              <Moon size={14} strokeWidth={1.5} />
              <span>Preview Dark</span>
            </>
          )}
        </Button>
      </div>

      {/* Interactive Spotlight Demo Panel */}
      <Panel accent="focus" interactive className="p-5 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--text-muted)]">
            Interactive Matte Panel (Spotlight)
          </h2>
          <Badge variant="accent">Hover Me</Badge>
        </div>
        <p className="text-sm text-[var(--text-primary)]">
          Move your pointer across this surface to inspect the radial sheen.
        </p>
        <p className="text-xs text-[var(--text-secondary)]">
          Updates <span className="mono-num">--mx</span> and <span className="mono-num">--my</span> CSS variables directly without React re-renders; skipped on touch devices.
        </p>
      </Panel>

      {/* Segmented Control */}
      <Panel interactive className="p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--text-muted)]">
            Segmented Control (Sliding layoutId)
          </h2>
          <span className="mono-num text-xs text-[var(--text-secondary)]">
            selected: {segmentValue}
          </span>
        </div>
        <SegmentedControl
          layoutId="preview-status-control"
          ariaLabel="Completion status preview"
          options={LOG_OPTIONS}
          value={segmentValue}
          onChange={setSegmentValue}
        />
      </Panel>

      {/* Interactive Clickable Heat-Grid Tile Row */}
      <Panel accent="success" interactive className="p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--text-muted)]">
            Clickable HeatTile Row (Click to Cycle)
          </h2>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setRowStates(INITIAL_ROW)}
          >
            Reset Row
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {rowStates.map((state, idx) => (
            <div key={idx} className="flex flex-col items-center gap-1.5">
              <HeatTile
                state={state}
                size="lg"
                onClick={() => cycleTile(idx)}
                title={`Day ${idx + 1}: ${TILE_META[state].label} (click to cycle)`}
                label={`Day ${idx + 1} ${TILE_META[state].label}`}
              />
              <span className="mono-num text-[10px] text-[var(--text-muted)]">
                D{idx + 1}
              </span>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-2.5 border-t border-[var(--border)] pt-3 sm:grid-cols-5">
          {CYCLE_ORDER.map((state) => (
            <div
              key={state}
              className="flex items-center gap-2.5 rounded-md border border-[var(--border)] bg-[var(--bg-canvas)] px-2.5 py-2"
            >
              <HeatTile state={state} size="md" interactive label={TILE_META[state].label} />
              <div className="min-w-0">
                <p className="mono-num text-[11px] font-medium text-[var(--text-primary)]">
                  {TILE_META[state].label}
                </p>
                <p className="truncate text-[10px] text-[var(--text-muted)]">
                  {TILE_META[state].note}
                </p>
              </div>
            </div>
          ))}
        </div>
      </Panel>

      {/* Buttons */}
      <Panel interactive className="p-4 space-y-3">
        <h2 className="text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--text-muted)]">
          Buttons (Tactile Press Scale)
        </h2>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="primary">Focus</Button>
          <Button variant="success">Complete</Button>
          <Button variant="warning">Minimum</Button>
          <Button
            variant="secondary"
            data-perch="freeze"
            className="border-[var(--color-freeze)] bg-[var(--color-freeze-wash)] text-[var(--color-freeze)] hover:bg-[var(--color-freeze-wash)]"
          >
            Freeze
          </Button>
          <Button variant="danger">Alert</Button>
          <Button variant="recall">Recall</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="secondary" disabled>
            Disabled
          </Button>
        </div>
        <div className="flex flex-wrap items-center gap-2 border-t border-[var(--border)] pt-3">
          <Button variant="primary" size="sm">
            Focus sm
          </Button>
          <Button variant="success" size="sm">
            Complete sm
          </Button>
          <Button variant="warning" size="sm">
            Minimum sm
          </Button>
          <Button
            variant="secondary"
            data-perch="freeze"
            size="sm"
            className="border-[var(--color-freeze)] bg-[var(--color-freeze-wash)] text-[var(--color-freeze)] hover:bg-[var(--color-freeze-wash)]"
          >
            Freeze sm
          </Button>
          <Button variant="danger" size="sm">
            Alert sm
          </Button>
          <Button variant="recall" size="sm">
            Recall sm
          </Button>
        </div>
      </Panel>

      {/* Badges & Inputs */}
      <Panel interactive className="p-4 space-y-4">
        <div className="space-y-2.5">
          <h2 className="text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--text-muted)]">
            Badges
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="neutral">Daily</Badge>
            <Badge variant="accent">Do First</Badge>
            <Badge variant="frozen">Freeze 1/2</Badge>
            <Badge variant="missed">Missed Yesterday</Badge>
            <Badge variant="neutral">14D Stage</Badge>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 border-t border-[var(--border)] pt-4 sm:grid-cols-2">
          <Input
            id="ui-preview-habit"
            label="Habit Name"
            placeholder="e.g. Deep Work"
            hint="Focus to inspect accent border and subtle glow ring."
          />
          <Input
            id="ui-preview-error"
            label="Monthly Freeze Limit"
            defaultValue="7"
            error="Must be between 0 and 5."
          />
        </div>
      </Panel>

      {/* Modal & EmptyState */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Panel interactive className="p-4 flex flex-col justify-between gap-3">
          <div>
            <h2 className="text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--text-muted)]">
              Frosted Modal Dialog
            </h2>
            <p className="mt-1.5 text-xs text-[var(--text-secondary)]">
              AnimatePresence backdrop blur fade + spring scale dialog. Escape or click backdrop to close.
            </p>
          </div>
          <div>
            <Button variant="secondary" size="sm" onClick={() => setModalOpen(true)}>
              Open Sample Modal
            </Button>
          </div>
        </Panel>

        <EmptyState
          title="Sample empty frame"
          description="Used across views when an endpoint returns zero records."
        />
      </div>

      {/* Tabular Mono Sample */}
      <Panel className="p-4">
        <h2 className="text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--text-muted)]">
          Tabular Numerals (.mono-num)
        </h2>
        <div className="mono-num mt-2 grid grid-cols-2 gap-2 text-xs text-[var(--text-primary)] sm:grid-cols-4">
          <span>2026-12-22</span>
          <span>11 / 14</span>
          <span>78.6%</span>
          <span>111111</span>
          <span>2026-01-09</span>
          <span>08 / 28</span>
          <span>100.0%</span>
          <span>888888</span>
        </div>
      </Panel>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Sample Dialog"
        description="Press Escape or click the frosted backdrop to close."
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={() => setModalOpen(false)}>
              Confirm
            </Button>
          </>
        }
      >
        <Input
          id="ui-modal-sample"
          label="Recall Note"
          placeholder="Write a concise summary..."
        />
      </Modal>
    </div>
  );
}
