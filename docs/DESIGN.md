# Cadence — Visual Design System

## 1. Aesthetic Direction
Matte hardware precision (Linear / Raycast sensibility), not generic neon AI slop. Dense where useful, calm everywhere else.
- Original multi-view workspace — **NOT** an Excel/spreadsheet grid and **NOT** bottom Jan–Dec tabs.
- **Allowed physical depth**: subtle layered soft shadows, `1px` top inner specular highlight (`inset`), and a very faint canvas micro-noise grain overlay so flat dark feels like anodized aluminum rather than a blank LCD void.
- **Allowed scoped translucent blur**: `backdrop-blur-md` + translucent surface **ONLY** on the sticky top header bar, mobile bottom tab bar, and modal backdrop (`backdrop-blur-[6px]`).
- **Allowed motion**: Framer Motion physics (snappy springs, `layoutId` sliding indicators, `AnimatePresence` page/modal transitions, subtle press `scale`) wrapped in `<MotionConfig reducedMotion="user">`.
- **Allowed local glow**: subtle, restrained glow **ONLY** on active `Full` completion tiles, active online API health dot, and primary focus rings.
- **Hard bans**: Zero big neon blobs, zero rainbow/purple gradients, zero floating glowing shapes, zero bounce/pulse spam, zero emojis, zero motivational quotes/confetti/badges/fluff copy.

## 2. Color Tokens (CSS Custom Properties)

Interactive colored components use a `data-perch` semantic attribute with one
of `focus | success | warning | freeze | alert | recall`. The upcoming
`AmbientCompanion` butterfly will use this attribute to express its current
habit-psychology state; color is semantic rather than decorative.

### Dark Theme (Default)
| Token | Value | Usage |
| :--- | :--- | :--- |
| `--bg-canvas` | `#0F141A` | App background, viewport canvas |
| `--bg-rail` | `#121820` | Navigation rail |
| `--bg-surface` | `#161D26` | Cards, panels, inputs |
| `--bg-hover` | `#1D2632` | Hover rows and active drawer surface |
| `--border` | `#25303D` | Hairline dividers and card outlines |
| `--border-strong` | `#364557` | Focused input borders and active outlines |
| `--text-primary` | `#EDF1F5` | Primary labels, headings, values |
| `--text-secondary` | `#9AA8B8` | Secondary copy, axis labels, column headers |
| `--text-muted` | `#667588` | Unlogged/disabled indicators |
| `--color-focus` | `#5B9BF0` | Attention, active navigation, focus rings |
| `--color-success` | `#38C18B` | Completed actions and positive progress |
| `--color-warning` | `#EAB354` | Caution and approaching limits |
| `--color-freeze` | `#8499B3` | Frozen day cell/tag |
| `--color-alert` | `#E57A6D` | Missed actions and errors |
| `--color-recall` | `#A78BFA` | Active recall state |
| `--surface-highlight` | `rgba(255,255,255,0.055)` | Subtle top specular highlight |
| `--shadow-panel` | `0 1px 0 0 rgba(255,255,255,0.04) inset, 0 10px 28px -14px rgba(0,0,0,0.65)` | Panel depth |

Semantic color glows are restrained: focus `rgba(91,155,240,0.24)`, success
`rgba(56,193,139,0.24)`, warning `rgba(234,179,84,0.22)`, freeze
`rgba(132,153,179,0.20)`, alert `rgba(229,122,109,0.22)`, and recall
`rgba(167,139,250,0.24)`. The canvas has a subtle top radial tint that fades
into `#0F141A`, with a fixed matte micro-noise overlay at `opacity: 0.02`.

### Light Theme
| Token | Value | Usage |
| :--- | :--- | :--- |
| `--bg-canvas` | `#F6F4EF` | App background |
| `--bg-rail` | `#FFFFFF` | Navigation rail |
| `--bg-surface` | `#FFFFFF` | Cards, panels, inputs |
| `--bg-hover` | `#EFECE5` | Hover rows and active drawer |
| `--border` | `#E3DFD7` | Hairline borders |
| `--border-strong` | `#CFC8BC` | Focus/active borders |
| `--text-primary` | `#1C232B` | Primary text |
| `--text-secondary` | `#54606E` | Secondary text |
| `--text-muted` | `#7C8794` | Disabled/unlogged indicators |
| `--color-focus` | `#2563EB` | Attention and focus rings |
| `--color-success` | `#16A34A` | Completed actions and positive progress |
| `--color-warning` | `#D97706` | Caution and approaching limits |
| `--color-freeze` | `#64748B` | Frozen day cell/tag |
| `--color-alert` | `#DC5A4A` | Missed actions and errors |
| `--color-recall` | `#7C3AED` | Active recall state |
| `--surface-highlight` | `rgba(255,255,255,0.85)` | Subtle top specular highlight |
| `--shadow-panel` | `0 1px 2px rgba(28,35,43,0.05), 0 8px 20px -12px rgba(28,35,43,0.12)` | Panel depth |

## 3. Typography
- **UI & Headings**: `Inter`, system-ui, sans-serif. Tight tracking (`-0.02em`) on page titles (`20px–24px`, weight `600`). Body `14px` (weight `400/500`). Section labels `11px` uppercase, `0.06em` tracking, `--text-muted`.
- **Numbers, Dates, Metrics & Controls**: `JetBrains Mono`, monospace with `font-variant-numeric: tabular-nums;` **required** on every percentage, streak, count, date, freeze usage, stage label, `priorityScore`, and grid index.

## 4. Geometry, Depth & Spacing
- **Border Radius**: `rounded-lg` (`8px` max) on `Panel` / `Modal`; `rounded-md` (`6px`) on `Button` / `Input`; `rounded-[4px]` on tags/badges; `rounded-[3px]` on heat-grid tiles. Zero `rounded-full` pills or oversized rounded cards.
- **Elevation & Specular Tokens**:
  - `--surface-highlight` and `--shadow-panel` use the theme-specific values listed above.
  - `--spotlight`: `rgba(255,255,255,0.045)` (dark) / `rgba(255,255,255,0.04)` (light).
- **Atmospheric Canvas**: subtle dark top radial tint fading into `--bg-canvas` + fixed SVG micro-noise grain (`opacity: 0.02`, `pointer-events: none`).
- **Base spacing grid**: `4px` increments (`8, 12, 16, 24, 32`).
- **Focus rings**: `1px solid var(--color-focus)` with its subtle semantic glow (`outline-offset: 2px`), keyboard accessible.

## 5. Layout Architecture (4 Views Only)

### Desktop Shell (`>= 1024px`)
- Fixed left rail (`220px` width, `1px` right border):
  - Wordmark `CADENCE` (`JetBrains Mono`, uppercase, tracking `0.14em`)
  - 4 primary links: `Today`, `Months`, `Year`, `Revision` (active row has `2px` left `--accent` bar)
  - Bottom utility strip: theme toggle (`DARK` / `LIGHT`), Settings/Sign-out trigger.
- Main content area: max width `1200px`, horizontal padding (`32px`), minimal header bar showing active view title + contextual date/period switcher.

### View Specs
1. **`Today`**:
   - Top strip: local ISO date (default `Asia/Kolkata`), completion ratio (`3/5`), due revision link (`4 DUE`).
   - **Pinned "Do First" card**: active scheduled habit(s) flagged `isUncomfortable: true`, framed with `--border-strong` and crisp `DO FIRST` mono label.
   - **`missedYesterday` warning banner**: hairline left-accent (`--status-missed`) inline notice on any scheduled habit missed yesterday.
   - Remaining queue: vertical list of scheduled habits sorted by manual `order`. Each row shows toggle buttons (`Done`, `Freeze`, `Miss`), habit name, schedule tag (`DAILY`, `M W F`, `3/WK`), per-habit freeze budget (`0/2`), and mono streak count.
   - Collapsed secondary section: `Not scheduled today`.
   - Compact `Log Urge` inline trigger opening a clean side drawer (category, intensity `1–5`, outcome, trigger).
2. **`Months`**:
   - Top bar: `< Year >` + compact 12-cell month switcher (`J F M A M J J A S O N D` hairline segmented bar at the **top**, never bottom tabs).
   - Habit cards grid (`grid-cols-1 md:grid-cols-2 xl:grid-cols-3`, `12px` gap): each card shows habit name, schedule, per-habit freeze readout (`1/2 FRZ`), mono `completed/effectivePlanned` + `%` (or `—`), inline target override trigger, and a 7-column mini calendar heat-grid (`2px` radius squares; clickable to toggle log).
   - Monthly Goals panel below/alongside: flat bordered list with numeric progress bar (`2px` height, `--accent` fill on `--border` track), add/update/status toggle.
3. **`Year`**:
   - Top bar: `< Year >` switcher + 4 concise mono KPI cells (`YEAR %`, `BEST STREAK`, `WEAKEST DAY`, `URGE RESIST %`).
   - Full 365/366-day heatmap (53-week × 7-day grid inside `overflow-x-auto` container with crisp hover/focus readout showing date, `done/planned`, `%`).
   - Weekly Audit table below: flat hairline rows with ISO week range, `done/planned`, `%`, urge count, resisted rate; plus habit consistency breakdown bars.
4. **`Revision` (Slice F)**:
   - Top bar: filter tabs (`Due`, `Upcoming`, `Mastered`, `All`), subject filter select, `+ New Topic` CTA.
   - Active recall stage (sorted by live `priorityScore = daysSinceLastReview + effortWeight * 5`): single bordered panel showing `subject`, `stage` (`1D`/`3D`/`7D`/`14D`), `priorityScore` in mono, `title`, `prompt`, `Reveal Answer` button (`Space` shortcut), short **recall note input (required)**, and two flat actions: `Advance Stage` (`1d → 3d → 7d → 14d → mastered`) or `Reset to 1d`.
   - Topic list table underneath for editing, inspecting history/notes, or soft-archiving (`DELETE`).

## 6. Mobile Layout Rules (`375px` Minimum Width)
- Zero horizontal page overflow (`overflow-x: hidden` on body; only heatmap grid uses internal `overflow-x-auto`).
- Left rail collapses into:
  - Slim top header (`48px`): `CADENCE`, compact view title, theme/menu trigger.
  - Fixed bottom navigation bar (`56px`, **4 items only**: `Today`, `Months`, `Year`, `Revision` — never Jan–Dec tabs).
- Content padding: `16px` horizontal, `pb-20` to clear bottom nav.
- Minimum interactive touch target: `44px × 44px`.
- `Months` cards stack 1 column; `Year` KPI strip stacks `2 × 2`; tables convert to stacked hairline rows below `640px`.
- Respect `prefers-reduced-motion: reduce`; crisp transitions (`120ms–160ms ease-out`).
