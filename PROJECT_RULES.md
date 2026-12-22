# Project Rules — Cadence

Every future coding agent working in this repository must follow these rules strictly:

1. **Read specs first**: Before implementing any slice, read [docs/TASKS.md](./docs/TASKS.md) and the relevant source-of-truth specs ([docs/PRD.md](./docs/PRD.md), [docs/DB_SCHEMA.md](./docs/DB_SCHEMA.md), [docs/API_CONTRACT.md](./docs/API_CONTRACT.md), [docs/DESIGN.md](./docs/DESIGN.md)). Do not invent conflicting field names, enums, routes, or design tokens.
2. **One slice per turn**: Never implement more than one step or slice from `docs/TASKS.md` in a single turn. Update the checklist in `docs/TASKS.md` when a slice is verified.
3. **No silent failures or fake data**: Never swallow errors with empty `catch` blocks, never log-and-ignore failed API calls, and never render hardcoded/mock fallback arrays when an API request fails or returns empty. Surface real inline error states with retry options and rollback optimistic updates on error.
4. **3-layer backend separation**: Keep backend code strictly structured as:
   `routes -> middlewares -> controllers -> services -> repositories`
   - **Transport layer** (`routes`, `middlewares`, `controllers`): routing, auth/rate-limit/origin checks, Zod validation, HTTP status codes & JSON mapping. No Mongoose queries or business formulas here.
   - **Domain layer** (`services`): business logic, leap-year calendar math, derived `priorityScore`, derived completion `%`, freeze-limit checks, SM-2-lite scheduling, DTO mapping.
   - **Data layer** (`repositories`): Mongoose queries only. Every query/mutation on user-owned models MUST include `userId` in the filter (zero IDOR).
5. **No derived persisted fields**: Never store `priorityScore` (RevisionTopic live formula: `daysSinceLastReview + effortWeight * 5`), `missedYesterday`, monthly completion `%`, `effectivePlanned`, or cached streaks in MongoDB.
6. **Timezone safety**: Never rely blindly on server UTC `new Date()` for "today" boundaries. Day-sensitive endpoints accept explicit `YYYY-MM-DD` and default to `Asia/Kolkata` (`DEFAULT_TIMEZONE`) when omitted.
7. **Language & auth**: Use JavaScript (ESM, `"type": "module"`) for both `/server` and `/client`, and `Authorization: Bearer <jwt>` (`7d`) for Phase 1 auth.
8. **Respect design constraints**: Follow `docs/DESIGN.md` strictly (matte hardware polish: dark `#080808`/`#101010`/`#1F1F1F`/`#d9ff36`, light `#F7F8F6`/`#1B4332`, `Inter` + `JetBrains Mono` `.mono-num`, subtle depth/specular highlights, scoped `backdrop-blur-md` only on header/bottom nav/modal backdrop, Framer Motion under `<MotionConfig reducedMotion="user">`, `rounded-lg` 8px max on panels/modals, zero neon blobs/rainbow gradients/emojis/fluff, `375px` mobile support).
9. **Verify before finishing**: After code changes, run relevant syntax, lint, test, and build checks (e.g., `node --check`, tests, `npm run build` in `client/`) using PowerShell-safe syntax (no `&&` chaining in PowerShell 5.1).
10. **Git checkpoint reminder**: At the end of each verified slice, remind the user to review the diff and run `git commit`.
