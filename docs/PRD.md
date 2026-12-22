# Cadence — Product Requirements Document (PRD)

## 1. Core Product Goal

Cadence is a full-year habit execution, focus/urge tracking, and active-recall web application built as an original, utilitarian upgrade to spreadsheet-based yearly habit trackers.

Instead of a cramped Excel matrix with bottom Jan–Dec tabs, Cadence separates daily execution (`Today`), monthly pacing (`Months`), long-horizon review (`Year`), and spaced-repetition recall (`Revision`) into four focused, low-noise views backed by real calendar math and strict server-side ownership.

**Implementation Language**: JavaScript (ESM, `"type": "module"`) for both `/server` and `/client`.

## 2. Target Users & Core Flows

### Primary Persona
A solo self-directed builder, student, or knowledge worker who tracks 5–20 recurring habits, logs occasional focus urges, sets a few monthly outcomes, and reviews study topics via active recall across an entire year.

### Core User Flows
1. **Onboarding & Setup**: Register/sign in (JWT Bearer token), confirm timezone (defaults to `Asia/Kolkata`), create habits with schedule rules (`daily`, `weekdays`, or `weekly_target`), optional `isUncomfortable` ("Do First") flag, manual `order`, and per-habit `monthlyFreezeLimit` (default `2`, range `0–5`).
2. **Daily Check-in (`Today`)**: Open `Today`, see the `isUncomfortable` habit pinned as the "Do First" card, spot any `missedYesterday` warning banners, work through remaining habits sorted by `order`, mark items `done`, `missed`, or `frozen` (optimistic UI with rollback on API error), optionally log a resisted/acted urge, and jump to due active-recall cards.
3. **Monthly Pacing (`Months`)**: Select any month/year, inspect one heat-grid card per active habit showing `completed / effectivePlanned`, per-habit freeze usage (`used / limit`), and derived `%`, adjust optional per-month target overrides (`MonthHabitTarget`), and manage monthly goals (`MonthlyGoal`).
4. **Long-Horizon Audit (`Year`)**: Inspect the full 365/366-day heatmap and weekly audit summary (weekly completion rate, urge resistance rate, weakest weekday, habit breakdown).
5. **Active Recall (`Revision`)**: Work through topics ordered by live `priorityScore`, reveal prompt/answer, write a short recall note, and advance along the stage ladder `1d → 3d → 7d → 14d → mastered`.

## 3. Scope

### Phase 1 (MVP — Build Now)
- Email/password auth with `Authorization: Bearer <jwt>` (7-day expiry), timezone preference (default `Asia/Kolkata`), theme toggle (`dark`/`light`).
- Habit CRUD, soft-archiving (`archivedAt`), manual `order`, `isUncomfortable` ("Do First") flag, schedule types (`daily`, `weekdays`, `weekly_target`), per-habit `monthlyFreezeLimit` (`0–5`, default `2`).
- Daily `HabitLog` toggling (`done`, `missed`, `frozen`, or clear) with atomic **per-habit** monthly freeze-limit enforcement.
- Live `missedYesterday` warning flag computed on read (never stored).
- Per-month habit target overrides (`MonthHabitTarget`) and monthly outcome goals (`MonthlyGoal`).
- Derived monthly/yearly stats (runtime only — never persisted): completion %, streaks, planned checks, 365/366-day heatmap, weekly audit.
- `UrgeLog` quick capture and summary metrics inside `Today` and `Year`.
- `RevisionTopic` (built last in Slice F): CRUD, soft-archive (`archivedAt`), due queue ordered by live `priorityScore = daysSinceLastReview + (effortWeight * 5)`, stage progression `1d → 3d → 7d → 14d → mastered` requiring a short recall note on review.
- Responsive desktop + mobile (`375px`) UI conforming strictly to [DESIGN.md](./DESIGN.md).

### Phase 2 (Deferred — Do Not Build in Phase 1)
- Refresh-token rotation, `HttpOnly` cookie sessions, and OAuth/passkey login.
- CSV/JSON export & import, automated weekly email digests.
- Offline-first IndexedDB sync queue / PWA push notifications.
- Public read-only share links or accountability partners.
- Custom tag taxonomy and multi-deck revision folders.
- Rich markdown/image attachments inside revision cards.

## 4. Explicit Non-Goals
- No spreadsheet clone UI or bottom Jan–Dec tab bar.
- No social feeds, leaderboards, badges, XP points, streak-shaming copy, or motivational quotes.
- No AI coach/chatbot in Phase 1.
- No real-time WebSocket collaboration.
- No stored derived aggregates (`priorityScore`, monthly completion `%`, `missedYesterday`, cached streak counters).

## 5. Key Calculations & Timezone Rule (Source of Truth)

### Timezone & "Today" Boundary Rule
- **NEVER rely blindly on server UTC `new Date()`** to determine "today" boundaries.
- All logical calendar dates are stored and exchanged as `YYYY-MM-DD` strings.
- Day-sensitive endpoints accept an explicit `date` (`YYYY-MM-DD`). When omitted, the server resolves "today" in `DEFAULT_TIMEZONE` (`Asia/Kolkata`, or the user's configured IANA timezone if set — defaulting to `Asia/Kolkata`) via `Intl.DateTimeFormat('en-CA', { timeZone })`. This ensures late-night IST logging (`12:00 AM–5:30 AM IST`) lands on the intended local day rather than UTC's previous day.

### Planned Checks per Month (Real Calendar Math)
For a habit in `(year, month)`:
- Active day window: all calendar dates in `(year, month)` where `date >= habit.startDate` AND (`habit.archivedAt` is null OR `date < habit.archivedDate`).
- If a `MonthHabitTarget` document exists for `(userId, habitId, year, month)`, `basePlanned = target.targetCount`.
- Otherwise:
  - `daily`: count of active days in month.
  - `weekdays`: count of active days in month whose day-of-week (`0=Sun..6=Sat`) is in `habit.scheduledDays`.
  - `weekly_target`: `activeDays === 0 ? 0 : Math.min(activeDays, Math.ceil((habit.weeklyTarget * activeDays) / 7))`.
- `frozenCount`: number of `HabitLog` docs in `(year, month)` with `status === 'frozen'` for that habit.
- `effectivePlanned = Math.max(0, basePlanned - frozenCount)`.
- `completedCount`: number of `HabitLog` docs in `(year, month)` with `status === 'done'` for that habit.
- `completionPct`:
  - If `effectivePlanned === 0`, return `null` (UI renders `—`, never `NaN%` or `0%`).
  - Else `Math.min(100, Math.round((completedCount / effectivePlanned) * 1000) / 10)` (one decimal place).

### Ordering & Priority Rules (Runtime Only — Never Persisted)
- **Habits (`Today` view)**:
  - No numeric habit `priorityScore`.
  - Sort scheduled habits by ascending `habit.order`.
  - Any active scheduled habit with `isUncomfortable: true` is pinned as the **"Do First"** card at the top.
  - `missedYesterday` is derived dynamically: `true` if yesterday (`date - 1 day`) was scheduled for that habit, `>= habit.startDate`, and has no `done` or `frozen` log (shown as a warning banner, never persisted).
- **Revision Topics (`Revision` view)**:
  - Single live service-layer formula (never stored in MongoDB):
    `priorityScore = daysSinceLastReview + (effortWeight * 5)`
  - Where `daysSinceLastReview = Math.max(0, daysBetween(topic.lastReviewedDate ?? topic.createdDate, today))` and `effortWeight` is `1 | 2 | 3`.

### Revision Stage Progression
- Ladder: `'1d' → '3d' → '7d' → '14d' → 'mastered'`.
- Every review requires a non-empty short recall `note`.
- Passing advances one stage (`nextReviewDate = date + stageDays`, or `null` when `'mastered'`).
- Failing (`passed: false`) resets stage to `'1d'` (`nextReviewDate = date + 1 day`).

## 6. Critical Edge Cases

| Edge Case | Required Behavior |
| :--- | :--- |
| **Leap years** | Feb has 29 days in leap years (e.g., 2024, 2028) and 366 cells in `Year` heatmap. Always use calendar math (`new Date(Date.UTC(year, month, 0)).getUTCDate()`), never hardcoded `365` or `28`. |
| **0 planned checks** | Habit created after month end, archived before month start, `targetCount: 0`, or all planned days frozen → `completionPct: null`, displayed as `—`. Never divide by zero. |
| **Non-scheduled days** | `weekdays` habit on an off-day appears collapsed under "Not scheduled today" in `Today`. Manual bonus `done` logs cap displayed `%` at `100%` while preserving raw `completedCount`. |
| **Per-habit monthly freeze limit** | Each habit defines `monthlyFreezeLimit` (default `2`, range `0–5`) per `(year, month)`. Server checks frozen count for `(userId, habitId, year, month)` before setting `status: 'frozen'`. Already-frozen `(habitId, date)` is idempotent. Exceeding returns `409 FREEZE_LIMIT_EXCEEDED`. Unfreezing frees that habit's slot immediately. |
| **Late-night IST boundary** | 12:00 AM–5:30 AM IST must resolve to the IST calendar date, never UTC yesterday. All day-sensitive endpoints accept explicit `YYYY-MM-DD` and default to `Asia/Kolkata`. |
| **Optimistic-UI rollback** | Toggling a log updates local UI immediately. On network or HTTP error (`409`, `400`, `500`), UI reverts strictly to the previous server-confirmed snapshot and shows an inline error notice with the server message (no silent catch). |
| **Empty states** | Clear single-line prompt + primary action button. Zero fake sample rows or fallback arrays. |
| **Loading states** | Skeleton hairline blocks matching final layout geometry. |
| **Error states** | Explicit inline error state with retry trigger showing real API failure reason; never render empty data as if the request succeeded. |
| **Future date logging** | Reject `HabitLog` mutations for dates strictly after `referenceToday + 1 day` with `400 VALIDATION_ERROR`. |
| **Archived items** | Archived habits are excluded from `Today` and preserved in historical `Months`/`Year` stats up to `archivedDate`. Archived revision topics (`archivedAt !== null`) are filtered out by default. |
