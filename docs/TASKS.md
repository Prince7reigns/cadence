# Cadence — Ordered Vertical-Slice Checklist

Complete **one step/slice per turn**. Mark an item done only after its "Done When" verification passes and the user is reminded to review and `git commit`.

---

## Step 1 — Planning & Specs
- [x] Initialize git repo and strict `.gitignore`
- [x] Author `docs/PRD.md`, `docs/DB_SCHEMA.md`, `docs/API_CONTRACT.md`, `docs/DESIGN.md`, `docs/TASKS.md`
- [x] Author `PROJECT_RULES.md`
- [x] Lock decisions: per-habit freeze (`default 2, 0–5`), Bearer JWT (`7d`), Revision `1d→3d→7d→14d→mastered` + note + soft-archive, `weekly_target` formula, `isUncomfortable` / `missedYesterday` habits + Revision live `priorityScore`, `404` non-owned, JS ESM, explicit `YYYY-MM-DD` / `Asia/Kolkata` timezone rule
- **Done When**: All docs align with zero contradictions.

## Step 2 — Workspace Bootstrap & Health Check
- [x] Bootstrap `/server` (JavaScript ESM, `express`, `mongoose`, `cors`, `dotenv`, `zod`, `jsonwebtoken`, `bcryptjs`, `helmet`, devDep `nodemon`), `server.js`, `src/app.js`, `src/config/env.js`, `src/config/db.js`, `src/utils/ApiError.js`, `src/utils/asyncHandler.js`, `src/middlewares/errorHandler.js`, `.env.example`, `.env`.
- [x] Expose ONLY `GET /api/health` returning `{ success: true, status: "ok", db: "connected" | "disconnected", timestamp }` with CORS configured via `CLIENT_URL`.
- [x] Bootstrap `/client` (Vite React JS, `tailwindcss`, `react-router-dom`, `axios`, `lucide-react`, `recharts`, `clsx`, `tailwind-merge`), `.env.example`, `.env`, minimal `App.jsx` fetching `GET /api/health` on `#080808` canvas.
- **Done When**: `/server` passes syntax checks, `/client` passes `npm run build` with zero errors, and user can plug in `MONGO_URI` and test `/api/health`.

## Step 3 — Design System Shell & Auth Gate (Current)
- [ ] Configure Tailwind & CSS variables for exact dark (`#080808`, `#101010`, `#1F1F1F`, `#d9ff36`) and light (`#F7F8F6`, `#1B4332`) tokens, `Inter` + `JetBrains Mono` (`tabular-nums`), hairline borders, max `6px` radius.
- [ ] Build responsive app shell (desktop `220px` left rail + mobile `375px` slim top bar & 4-item bottom nav) with theme toggle and empty-shell stubs for `Today`, `Months`, `Year`, `Revision`.
- [ ] Create reusable UI primitives (`Button`, `Input`, `Select`, `Panel`, `Drawer`, `Modal`, `Skeleton`, `InlineError`, `EmptyState`).
- **Done When**: Shell renders cleanly at `1440px` and `375px` with zero horizontal overflow, verified theme toggle, and zero banned visual elements.

## Slice A — Auth & User Preferences
- [ ] Backend: `User` model, `userRepository`, `authService`, `authController`, `requireAuth` Bearer JWT middleware (`7d`), `authRoutes` (`register`, `login`, `me`, `preferences`).
- [ ] Frontend: Login/Register screen, Bearer token storage + Axios interceptor (`401` clears session), protected routes, Preferences modal (`displayName`, `timezone` default `Asia/Kolkata`, `theme`).
- **Done When**: Register, login, reload persistence, preference update, and logout work end-to-end; invalid creds return `401`; duplicate email returns `409`; `passwordHash` never leaks.

## Slice B — Habits CRUD & Today Queue
- [x] Backend B1: Add the docs-defined `Habit` and `MonthHabitTarget` models, date/eligibility utilities, user-scoped habit CRUD/archive, and monthly target upsert using the API contract paths and shapes.
- [ ] Backend: `Habit` + `HabitLog` models, date/IST timezone helper (never blind UTC `new Date()`), `plannedChecks` helper, live `missedYesterday` computation, `/api/habits` CRUD/archive/reorder (`order`, `isUncomfortable`, per-habit `monthlyFreezeLimit` default `2`, `0–5`), `GET /api/today`, `PUT /api/logs`, `DELETE /api/logs` with atomic **per-habit** monthly freeze limit enforcement.
- [ ] Frontend: `Today` view with pinned `isUncomfortable` "Do First" card, `missedYesterday` warning banner, `order`-sorted queue, `Done`/`Freeze`/`Miss` toggles with optimistic UI + exact rollback on error, collapsed `Not scheduled today`, Habit create/edit/archive drawer.
- **Done When**: All 3 schedule types work; exceeding a habit's `monthlyFreezeLimit` returns `409 FREEZE_LIMIT_EXCEEDED` and rolls back UI with inline message; late-night IST date overrides work; future dates (`> today+1`) return `400`; non-owned habit returns `404`.

## Slice C — Months Card Heat-Grids, Targets & Goals
- [ ] Backend: `MonthHabitTarget` + `MonthlyGoal` models, `GET /api/months/:year/:month` (real leap-year calendar math, `weekly_target` formula, never stored `%`), target override PUT/DELETE, `/api/goals` CRUD.
- [ ] Frontend: `Months` view with top month/year selector, habit card mini calendar heat-grids (clickable cell toggle with rollback, per-habit freeze readout), inline target override editor (`0` target shows `—`), and `MonthlyGoal` tracker.
- **Done When**: Feb 2024 renders 29 cells and Feb 2026 renders 28 cells; `0` planned checks renders `—` (never `NaN%`); target override persists and updates `%` immediately; duplicate goal title returns `409`.

## Slice D — Urge Logs & Focus Capture
- [ ] Backend: `UrgeLog` model, `/api/urges` GET/POST/DELETE (explicit `YYYY-MM-DD`, default `Asia/Kolkata`), embed `urgesToday` in `GET /api/today`.
- [ ] Frontend: Compact `Log Urge` drawer/bar on `Today` with daily history list, delete action, and resistance summary metric.
- **Done When**: Logging, listing, filtering by date/month, and deleting urges work end-to-end with strict ownership scoping and visible error handling.

## Slice E — Year 365/366-Day Heatmap & Weekly Audit
- [ ] Backend: `GET /api/year/:year` computing heatmap (`365`/`366` days), monthly breakdown, ISO weekly audit (including urge resistance), insights, and per-habit breakdown.
- [ ] Frontend: `Year` view with `< Year >` switcher, 4 mono KPI cells, scrollable `53 × 7` intensity heatmap with hover/focus detail, weekly audit table (stacked rows on mobile), and habit consistency bars.
- **Done When**: Leap year (`2024`) shows 366 heatmap cells; normal year (`2026`) shows 365; empty year shows clean empty state with no NaNs; `375px` viewport has no page-level horizontal overflow.

## Slice F — Revision Queue (Active Recall — Last Slice)
- [ ] Backend: `RevisionTopic` model, stage scheduler (`1d → 3d → 7d → 14d → mastered`), live `priorityScore = daysSinceLastReview + (effortWeight * 5)` (NEVER stored), `/api/revisions` CRUD + `POST /api/revisions/:id/review` (requiring recall `note`) + soft-archive `DELETE /api/revisions/:id` (`archivedAt`, excluded by default), wire `dueRevisionCount` into `GET /api/today`.
- [ ] Frontend: `Revision` view with `Due`/`Upcoming`/`Mastered`/`All` filters, subject filter, single-card recall stage (`Reveal Answer`, required short recall note, `Advance Stage` / `Reset to 1d`), topic CRUD modal/table + archive action.
- **Done When**: Creating, revealing, reviewing with required note (`1d → 3d → 7d → 14d → mastered`), resetting to `1d`, editing, and soft-archiving topics work; `priorityScore` orders due items accurately; duplicate active `(subject, title)` returns `409`.

## Step 4 — Edge Case & Security Test Pass
- [ ] Automated backend tests covering: Bearer auth guards (`401`), IDOR cross-user access (`404`), Zod strict body rejection (`400`), IST late-night date handling, leap year math (`2024-02` vs `2026-02`), `0` planned checks (`null` %), per-habit freeze limit exceed (`409`), future-date rejection (`400`), Revision stage progression & required note (`400`).
- [ ] Verify no sensitive fields leak (`passwordHash`, `__v`, prod stack traces).
- [ ] Verify `helmet` headers and strict `CLIENT_URL` CORS config.
- **Done When**: All automated tests pass, zero cross-user data leaks exist, and client build succeeds cleanly.

## Step 5 — Visual Polish & Accessibility Audit
- [ ] Inspect all 4 views in dark and light themes at `1440px`, `768px`, and `375px`.
- [ ] Confirm `tabular-nums`, max `6px` radius, hairline borders, zero shadows/gradients/glass/emojis/fluff, `44px` mobile touch targets, keyboard tab order + focus rings.
- [ ] Verify empty, loading (skeleton), and inline error states on every view.
- **Done When**: Zero layout overflow, crisp contrast in both themes, and full adherence to [DESIGN.md](./DESIGN.md).

## Step 6 — Deployment Prep
- [ ] Production build check (`client` static build + `server` start script).
- [ ] Document deployment env vars (`MONGO_URI`, `JWT_SECRET`, `PORT`, `CLIENT_URL`, `DEFAULT_TIMEZONE`, `VITE_API_URL`) for separate-domain deploy (e.g., Vercel + Render).
- [ ] Verify health check and clean git status.
- **Done When**: Clean production deploy checklist passes and app runs cleanly against MongoDB.
