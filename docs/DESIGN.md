# Cadence — Visual Design System

## 1. Aesthetic Direction
Precision instrument, not productivity brochure. Dense where useful, calm everywhere else.
- Original multi-view workspace — **NOT** an Excel/spreadsheet grid and **NOT** bottom Jan–Dec tabs.
- Hairline `1px` borders define structure instead of shadows or layered cards.
- **Hard bans**: Zero emojis, zero gradients, zero glassmorphism (`backdrop-blur`), zero drop shadows (`box-shadow: none`), zero motivational quotes/confetti/badges/fluff copy.

## 2. Color Tokens (CSS Custom Properties)

### Dark Theme (Default)
| Token | Value | Usage |
| :--- | :--- | :--- |
| `--bg-canvas` | `#080808` | App background, viewport canvas |
| `--bg-surface` | `#101010` | Cards, panels, nav rail, inputs |
| `--bg-elevated` | `#161616` | Hover rows, active drawer surface |
| `--border` | `#1F1F1F` | All hairline `1px` dividers and card outlines |
| `--border-strong` | `#2E2E2E` | Focused input borders, active cell outlines |
| `--text-primary` | `#F2F2F2` | Primary labels, headings, values |
| `--text-muted` | `#8A8A8A` | Secondary copy, axis labels, column headers |
| `--text-subtle` | `#555555` | Unlogged/disabled indicators |
| `--accent` | `#d9ff36` | **Used sparingly**: active nav mark, primary CTA fill (`#080808` text), `done` tick, heatmap level 4 |
| `--accent-muted` | `rgba(217, 255, 54, 0.16)` | Flat active highlight wash (no gradient) |
| `--status-frozen` | `#7BA6C9` | Frozen day cell/tag (neutral cool steel) |
| `--status-missed` | `#D96B6B` | Explicit missed marker, `missedYesterday` warning, inline error text |

Heatmap Intensity Buckets (Dark):
- `0`: `#141414` (border `#1F1F1F`)
- `1`: `#2A3310`
- `2`: `#4F6116`
- `3`: `#8DA822`
- `4`: `#d9ff36`

### Light Theme
| Token | Value | Usage |
| :--- | :--- | :--- |
| `--bg-canvas` | `#F7F8F6` | App background |
| `--bg-surface` | `#FFFFFF` | Cards, panels, nav rail, inputs |
| `--bg-elevated` | `#EFF1EC` | Hover rows, active drawer |
| `--border` | `#DFE3DC` | All hairline `1px` borders |
| `--border-strong` | `#C5CBC0` | Focus/active borders |
| `--text-primary` | `#121512` | Primary text |
| `--text-muted` | `#5A625B` | Secondary text |
| `--text-subtle` | `#919992` | Disabled/unlogged |
| `--accent` | `#1B4332` | **Used sparingly**: active nav mark, primary CTA (`#FFFFFF` text), `done` tick, heatmap level 4 |
| `--accent-muted` | `rgba(27, 67, 50, 0.10)` | Flat active tint |
| `--status-frozen` | `#3B6E8F` | Frozen cell/tag |
| `--status-missed` | `#B33A3A` | Explicit missed / `missedYesterday` warning / error |

Heatmap Intensity Buckets (Light):
- `0`: `#ECEFE9`
- `1`: `#C9DACF`
- `2`: `#88B098`
- `3`: `#437A5E`
- `4`: `#1B4332`

## 3. Typography
- **UI & Headings**: `Inter`, system-ui, sans-serif. Tight tracking (`-0.02em`) on page titles (`20px–24px`, weight `600`). Body `14px` (weight `400/500`). Section labels `11px` uppercase, `0.06em` tracking, `--text-muted`.
- **Numbers, Dates, Metrics & Controls**: `JetBrains Mono`, monospace with `font-variant-numeric: tabular-nums;` **required** on every percentage, streak, count, date, freeze usage, stage label, `priorityScore`, and grid index.

## 4. Geometry & Spacing
- **Border Radius**: **Max `6px`** (`rounded-[6px]` on panels/cards/buttons/modals; `rounded-[4px]` on inputs/tags; `rounded-[2px]` on heatmap squares). Zero `rounded-full` pills or oversized rounded cards.
- **Elevation**: `box-shadow: none` everywhere. Separate layers with `--border` `1px solid`.
- **Base spacing grid**: `4px` increments (`8, 12, 16, 24, 32`).
- **Focus rings**: `1px solid var(--accent)` with `2px` offset (`outline-offset: 2px`), keyboard accessible.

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
