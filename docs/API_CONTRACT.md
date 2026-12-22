# Cadence — API Contract

Base path: `/api`
Content type: `application/json`

## 1. Global Security, Auth & Timezone Rules
- **Authentication (Phase 1)**: Protected endpoints require `Authorization: Bearer <jwt>` (7-day expiry). Missing, malformed, or expired token returns `401 UNAUTHORIZED`.
- **Anti-IDOR Scoping**: Every repository query and mutation for user-owned data MUST include `userId: req.user.id` in the Mongo filter (including lookups by `:id`). Never trust a `userId` supplied in request body/query.
- **Not Found vs Forbidden**:
  - Resource ID does not exist or belongs to another user → `404 NOT_FOUND` (prevents ID enumeration).
  - Policy/origin/CORS or restricted action rejection → `403 FORBIDDEN`.
- **Timezone Rule**: Server logic must NEVER rely blindly on server UTC `new Date()` for "today" boundaries. Day-sensitive endpoints accept explicit `date` (`YYYY-MM-DD`). When omitted, "today" defaults to `Asia/Kolkata` (or the authenticated user's configured IANA `timezone`, defaulting to `Asia/Kolkata`) so late-night IST logging (`12:00 AM–5:30 AM IST`) lands on the right day.
- **Validation**: Every request `body`, `params`, and `query` is validated with Zod (`strict()` on bodies to reject unknown fields). Invalid Mongo `ObjectId` returns `400 VALIDATION_ERROR`.
- **Error Envelope** (all non-2xx responses):
```json
{
  "error": {
    "code": "VALIDATION_ERROR | UNAUTHORIZED | FORBIDDEN | NOT_FOUND | CONFLICT | FREEZE_LIMIT_EXCEEDED | INTERNAL_ERROR",
    "message": "Human-readable single-line message",
    "details": [{ "path": "fieldName", "message": "Specific reason" }]
  }
}
```
(`details` omitted when not applicable.)
- **Success Shapes**: Structured JSON without leaking `__v` or `passwordHash`. Mongo `_id` maps to `id`.

## 2. Shared Zod Constraints
- `objectId`: `/^[a-f\d]{24}$/i`
- `date`: `/^\d{4}-\d{2}-\d{2}$/` (validated as a real calendar date; rejects e.g. `2026-02-30`)
- `year`: integer `2000..2100`
- `month`: integer `1..12`
- `category` (habit): `'health' | 'focus' | 'learning' | 'build' | 'mind' | 'general'`
- `frequencyType`: `'daily' | 'weekdays' | 'weekly_target'`
- `monthlyFreezeLimit`: integer `0..5` (per habit, default `2`)
- `effortWeight`: `1 | 2 | 3` (revision topic, default `2`)
- `revisionStage`: `'1d' | '3d' | '7d' | '14d' | 'mastered'`
- `logStatus`: `'done' | 'missed' | 'frozen'`
- `urgeCategory`: `'social_media' | 'gaming' | 'procrastination' | 'junk_food' | 'shopping' | 'other'`
- `urgeOutcome`: `'resisted' | 'delayed' | 'acted'`
- `goalStatus`: `'active' | 'done' | 'dropped'`

---

## 3. System (Implemented in Step 2)

### `GET /api/health`
- **Auth**: None
- **200** (or **503** when DB is disconnected — still returns structured JSON):
```json
{
  "success": true,
  "status": "ok",
  "db": "connected",
  "timestamp": "2026-12-22T11:00:00.000Z"
}
```
When disconnected: `db: "disconnected"` (HTTP `503`, `success: false`, `status: "degraded"`).

---

## 4. Auth & Preferences (`/api/auth`)

### `POST /api/auth/register`
- **Auth**: None
- **Body**: `{ email: email(max 120), password: string(min 8, max 72), displayName: string(1..80), timezone?: validIANA (default 'Asia/Kolkata') }`
- **201**:
```json
{
  "token": "<7d-jwt>",
  "user": {
    "id": "...",
    "email": "user@example.com",
    "displayName": "Alex",
    "timezone": "Asia/Kolkata",
    "theme": "dark"
  }
}
```
- **Errors**: `400 VALIDATION_ERROR`, `409 CONFLICT` (email already registered).

### `POST /api/auth/login`
- **Auth**: None
- **Body**: `{ email: email, password: string(min 1, max 72) }`
- **200**: `{ "token": "<7d-jwt>", "user": { ... } }`
- **Errors**: `400 VALIDATION_ERROR`, `401 UNAUTHORIZED` ("Invalid email or password").

### `GET /api/auth/me`
- **Auth**: Bearer JWT required
- **200**: `{ "user": { ... } }`
- **Errors**: `401 UNAUTHORIZED`

### `PATCH /api/auth/preferences`
- **Auth**: Bearer JWT required
- **Body** (at least 1 field): `{ displayName?: string(1..80), timezone?: validIANA, theme?: 'dark' | 'light' }`
- **200**: `{ "user": { ... } }`
- **Errors**: `400 VALIDATION_ERROR`, `401`, `403`.

> Logout in Bearer JWT Phase 1 is performed client-side by clearing stored token; `POST /api/auth/logout` may optionally exist as a stateless `{ ok: true }` acknowledgement if desired.

---

## 5. Habits (`/api/habits`)

### `GET /api/habits`
- **Auth**: Bearer JWT required
- **Query**: `{ includeArchived?: 'true' | 'false' (default 'false') }`
- **200**:
```json
{
  "habits": [
    {
      "id": "...",
      "name": "Deep Work",
      "description": "90m uninterrupted block",
      "category": "focus",
      "frequencyType": "weekdays",
      "scheduledDays": [1, 2, 3, 4, 5],
      "weeklyTarget": null,
      "isUncomfortable": true,
      "monthlyFreezeLimit": 2,
      "startDate": "2026-01-01",
      "order": 0,
      "archivedAt": null,
      "archivedDate": null
    }
  ]
}
```
- **Errors**: `400`, `401`.

### `POST /api/habits`
- **Auth**: Bearer JWT required
- **Body**:
  - `name`: string(1..80)
  - `description?`: string(0..280)
  - `category?`: habit category (default `'general'`)
  - `frequencyType`: `'daily' | 'weekdays' | 'weekly_target'`
  - `scheduledDays?`: unique int array `0..6` (required non-empty iff `frequencyType === 'weekdays'`; empty/omitted otherwise)
  - `weeklyTarget?`: int `1..7` (required iff `frequencyType === 'weekly_target'`; null/omitted otherwise)
  - `isUncomfortable?`: boolean (default `false`)
  - `monthlyFreezeLimit?`: int `0..5` (default `2`)
  - `startDate?`: `date` (defaults to local today in `Asia/Kolkata` / user timezone)
- **201**: `{ "habit": { ... } }`
- **Errors**: `400`, `401`, `403`.

### `PATCH /api/habits/:id`
- **Auth**: Bearer JWT required
- **Params**: `{ id: objectId }`
- **Body** (at least 1 field): `{ name?, description?, category?, frequencyType?, scheduledDays?, weeklyTarget?, isUncomfortable?, monthlyFreezeLimit?, order? }`
  - Service enforces `frequencyType` ↔ `scheduledDays` / `weeklyTarget` invariant against existing record.
- **200**: `{ "habit": { ... } }`
- **Errors**: `400`, `401`, `403`, `404`.

### `POST /api/habits/:id/archive`
- **Auth**: Bearer JWT required
- **Params**: `{ id: objectId }`
- **Body**: `{ date?: date }` (defaults to `Asia/Kolkata` / user timezone today)
- **200**: `{ "habit": { ... } }` (sets `archivedAt` + `archivedDate`; idempotent if already archived).
- **Errors**: `400`, `401`, `403`, `404`.

### `DELETE /api/habits/:id`
- **Auth**: Bearer JWT required
- **Params**: `{ id: objectId }`
- **Notes**: Permanently deletes habit plus its `HabitLog` and `MonthHabitTarget` docs scoped by `userId`. (UI prefers archive; delete is explicit destructive action.)
- **200**: `{ "deletedId": "..." }`
- **Errors**: `400`, `401`, `403`, `404`.

### `PATCH /api/habits/reorder`
- **Auth**: Bearer JWT required
- **Body**: `{ orderedIds: objectId[] (min 1, unique) }`
- **Notes**: Verifies every ID belongs to `req.user.id`; if any ID is missing/unowned returns `404`.
- **200**: `{ "ok": true }`
- **Errors**: `400`, `401`, `403`, `404`.

---

## 6. Daily Queue & Habit Logs (`/api/today`, `/api/logs`)

### `GET /api/today`
- **Auth**: Bearer JWT required
- **Query**: `{ date?: date }` (defaults to `Asia/Kolkata` / user timezone today)
- **200**:
```json
{
  "date": "2026-12-22",
  "dueRevisionCount": 4,
  "doFirst": [
    {
      "habit": { "id": "...", "name": "Cold Outreach", "category": "build", "frequencyType": "weekdays", "scheduledDays": [1,2,3,4,5], "weeklyTarget": null, "isUncomfortable": true, "monthlyFreezeLimit": 2, "order": 0 },
      "log": null,
      "isDue": true,
      "missedYesterday": true,
      "currentStreak": 0,
      "weeklyCompleted": 1,
      "weeklyTarget": null,
      "freezeBudget": { "year": 2026, "month": 12, "used": 0, "limit": 2, "remaining": 2 }
    }
  ],
  "scheduled": [ ... ],
  "unscheduled": [ ... ],
  "urgesToday": [ ... ]
}
```
(`doFirst` holds scheduled habits with `isUncomfortable: true`, sorted by `order`. `scheduled` holds remaining scheduled habits sorted by `order`. `missedYesterday` is computed live and NEVER persisted.)
- **Errors**: `400`, `401`.

### `PUT /api/logs`
- **Auth**: Bearer JWT required
- **Body**: `{ habitId: objectId, date: date, status: 'done' | 'missed' | 'frozen', note?: string(0..200) }`
- **Rules**:
  - Rejects `date > referenceToday + 1 day` with `400`.
  - Verifies habit belongs to `userId` (`404` otherwise) and `date >= habit.startDate` (`400` otherwise).
  - If `status === 'frozen'` and existing log for `(userId, habitId, date)` is NOT already `'frozen'`, checks count of frozen logs for **`(userId, habitId, year, month)`**. If `used >= habit.monthlyFreezeLimit`, returns `409 FREEZE_LIMIT_EXCEEDED`.
- **200**:
```json
{
  "log": { "id": "...", "habitId": "...", "date": "2026-12-22", "status": "done", "note": "" },
  "freezeBudget": { "year": 2026, "month": 12, "used": 1, "limit": 2, "remaining": 1 }
}
```
- **Errors**: `400`, `401`, `403`, `404`, `409`.

### `DELETE /api/logs`
- **Auth**: Bearer JWT required
- **Query**: `{ habitId: objectId, date: date }`
- **200**:
```json
{
  "deleted": true,
  "habitId": "...",
  "date": "2026-12-22",
  "freezeBudget": { "year": 2026, "month": 12, "used": 0, "limit": 2, "remaining": 2 }
}
```
- **Errors**: `400`, `401`, `403`, `404`.

---

## 7. Months View, Targets & Goals (`/api/months`, `/api/goals`)

### `GET /api/months/:year/:month`
- **Auth**: Bearer JWT required
- **Params**: `{ year: year, month: month }`
- **200**:
```json
{
  "year": 2026,
  "month": 2,
  "daysInMonth": 28,
  "habits": [
    {
      "habit": { "id": "...", "name": "Reading", "category": "learning", "frequencyType": "daily", "scheduledDays": [], "weeklyTarget": null, "isUncomfortable": false, "monthlyFreezeLimit": 2, "startDate": "2026-01-01", "order": 0, "archivedDate": null },
      "overrideTargetCount": null,
      "basePlanned": 28,
      "frozenCount": 0,
      "freezeBudget": { "used": 0, "limit": 2, "remaining": 2 },
      "effectivePlanned": 28,
      "completedCount": 21,
      "missedCount": 2,
      "completionPct": 75.0,
      "cells": [
        { "date": "2026-02-01", "scheduled": true, "status": "done" }
      ]
    }
  ],
  "goals": [
    { "id": "...", "year": 2026, "month": 2, "title": "Finish DDIA Ch 1-6", "targetValue": 6, "currentValue": 4, "unit": "ch", "status": "active", "order": 0 }
  ],
  "summary": {
    "totalCompleted": 21,
    "totalEffectivePlanned": 28,
    "overallCompletionPct": 75.0
  }
}
```
(`completionPct` and `overallCompletionPct` are `null` when denominator is `0`.)
- **Errors**: `400`, `401`.

### `PUT /api/months/:year/:month/targets/:habitId`
- **Auth**: Bearer JWT required
- **Params**: `{ year: year, month: month, habitId: objectId }`
- **Body**: `{ targetCount: int(0..31) }` (service validates `<= daysInMonth(year, month)`)
- **200**: `{ "target": { "id": "...", "habitId": "...", "year": 2026, "month": 2, "targetCount": 20 } }`
- **Errors**: `400`, `401`, `403`, `404`.

### `DELETE /api/months/:year/:month/targets/:habitId`
- **Auth**: Bearer JWT required
- **Params**: `{ year: year, month: month, habitId: objectId }`
- **200**: `{ "cleared": true }`
- **Errors**: `400`, `401`, `403`, `404`.

### `POST /api/goals`
- **Auth**: Bearer JWT required
- **Body**: `{ year: year, month: month, title: string(1..120), targetValue?: number(>=0) | null, currentValue?: number(>=0), unit?: string(0..24), status?: goalStatus, order?: int(>=0) }`
- **201**: `{ "goal": { ... } }`
- **Errors**: `400`, `401`, `403`, `409` (duplicate title in same month).

### `PATCH /api/goals/:id`
- **Auth**: Bearer JWT required
- **Params**: `{ id: objectId }`
- **Body** (at least 1 field): `{ title?, targetValue?, currentValue?, unit?, status?, order? }`
- **200**: `{ "goal": { ... } }`
- **Errors**: `400`, `401`, `403`, `404`, `409`.

### `DELETE /api/goals/:id`
- **Auth**: Bearer JWT required
- **Params**: `{ id: objectId }`
- **200**: `{ "deletedId": "..." }`
- **Errors**: `400`, `401`, `403`, `404`.

---

## 8. Year Heatmap & Weekly Audit (`/api/year`)

### `GET /api/year/:year`
- **Auth**: Bearer JWT required
- **Params**: `{ year: year }`
- **Query**: `{ date?: date }` (reference "today" for streak ending; defaults to `Asia/Kolkata` / user timezone)
- **200**:
```json
{
  "year": 2026,
  "isLeapYear": false,
  "totalDays": 365,
  "heatmap": [
    { "date": "2026-01-01", "completedCount": 4, "effectivePlanned": 5, "frozenCount": 0, "completionPct": 80.0, "level": 3 }
  ],
  "monthlyBreakdown": [
    { "month": 1, "completedCount": 90, "effectivePlanned": 110, "completionPct": 81.8, "frozenCount": 1 }
  ],
  "weeklyAudit": [
    { "weekStart": "2026-01-05", "weekEnd": "2026-01-11", "completedCount": 24, "effectivePlanned": 30, "completionPct": 80.0, "urgesLogged": 3, "urgesResisted": 2 }
  ],
  "insights": {
    "overallCompletionPct": 78.4,
    "bestStreakDays": 19,
    "weakestWeekday": 0,
    "totalUrges": 42,
    "urgeResistancePct": 71.4
  },
  "habitBreakdown": [
    { "habitId": "...", "name": "Deep Work", "completedCount": 180, "effectivePlanned": 220, "completionPct": 81.8, "longestStreak": 14 }
  ]
}
```
(`level` is `0..4`: `0` = no completions/unplanned, `1` = `1–25%`, `2` = `26–50%`, `3` = `51–80%`, `4` = `81–100%`.)
- **Errors**: `400`, `401`.

---

## 9. Urge Logs (`/api/urges`)

### `GET /api/urges`
- **Auth**: Bearer JWT required
- **Query**: `{ date?: date, year?: year, month?: month }` (defaults to current month in `Asia/Kolkata` / user timezone)
- **200**:
```json
{
  "urges": [
    { "id": "...", "date": "2026-12-22", "category": "social_media", "intensity": 4, "outcome": "resisted", "trigger": "stuck on bug", "note": "", "occurredAt": "..." }
  ],
  "summary": { "total": 1, "resisted": 1, "delayed": 0, "acted": 0, "resistancePct": 100.0 }
}
```
- **Errors**: `400`, `401`.

### `POST /api/urges`
- **Auth**: Bearer JWT required
- **Body**: `{ date?: date (default Asia/Kolkata or user tz today), category: urgeCategory, intensity: int(1..5), outcome: urgeOutcome, trigger?: string(0..120), note?: string(0..280) }`
- **201**: `{ "urge": { ... } }`
- **Errors**: `400`, `401`, `403`.

### `DELETE /api/urges/:id`
- **Auth**: Bearer JWT required
- **Params**: `{ id: objectId }`
- **200**: `{ "deletedId": "..." }`
- **Errors**: `400`, `401`, `403`, `404`.

---

## 10. Revision Topics (`/api/revisions` — Slice F)

### `GET /api/revisions`
- **Auth**: Bearer JWT required
- **Query**: `{ filter?: 'due' | 'upcoming' | 'mastered' | 'all' (default 'due'), subject?: string(max 40), includeArchived?: 'true' | 'false' (default 'false'), date?: date }`
  - `date` defaults to `Asia/Kolkata` / user timezone today.
  - Archived topics (`archivedAt !== null`) are excluded unless `includeArchived === 'true'`.
  - Sorted descending by live derived `priorityScore = daysSinceLastReview + (effortWeight * 5)` (NEVER stored).
- **200**:
```json
{
  "date": "2026-12-22",
  "counts": { "due": 4, "upcoming": 7, "mastered": 2, "total": 13 },
  "topics": [
    {
      "id": "...",
      "title": "Dijkstra Algorithm",
      "prompt": "Why does Dijkstra fail with negative edge weights?",
      "answer": "Once popped, a node is assumed finalized; a negative edge later can reduce its distance.",
      "subject": "DSA",
      "effortWeight": 3,
      "stage": "3d",
      "createdDate": "2026-12-10",
      "lastReviewedDate": "2026-12-18",
      "lastReviewedAt": "...",
      "lastReviewNote": "Recalled greedy invariant clearly; forgot edge relaxation phrasing.",
      "nextReviewDate": "2026-12-21",
      "reviewCount": 1,
      "daysSinceLastReview": 4,
      "priorityScore": 19,
      "archivedAt": null
    }
  ]
}
```
- **Errors**: `400`, `401`.

### `POST /api/revisions`
- **Auth**: Bearer JWT required
- **Body**: `{ title: string(1..120), prompt: string(1..1000), answer: string(1..2000), subject?: string(1..40), effortWeight?: 1 | 2 | 3 (default 2), date?: date }`
- **201**: `{ "topic": { ... } }` (starts at `stage: '1d'`, `createdDate: date`, `nextReviewDate: date`)
- **Errors**: `400`, `401`, `403`, `409` (duplicate active `title` in same `subject`).

### `PATCH /api/revisions/:id`
- **Auth**: Bearer JWT required
- **Params**: `{ id: objectId }`
- **Body** (at least 1 field): `{ title?, prompt?, answer?, subject?, effortWeight?, nextReviewDate? }`
- **200**: `{ "topic": { ... } }`
- **Errors**: `400`, `401`, `403`, `404`, `409`.

### `POST /api/revisions/:id/review`
- **Auth**: Bearer JWT required
- **Params**: `{ id: objectId }`
- **Body**: `{ note: string(trim, min 1, max 500), passed?: boolean (default true), date?: date }`
  - `date` defaults to `Asia/Kolkata` / user timezone today.
- **Rules**:
  - Rejects archived topics with `404` (or `409` if explicitly archived — treat as inactive/`404` unless unarchived).
  - Stage progression: `'1d' → '3d' → '7d' → '14d' → 'mastered'`.
  - If `passed === true`: advance one stage. If new stage is `'mastered'`, `nextReviewDate = null`; else `nextReviewDate = date + stageDays`.
  - If `passed === false`: reset stage to `'1d'`, `nextReviewDate = date + 1 day`.
  - Appends entry to `reviewHistory`, sets `lastReviewedDate = date`, `lastReviewedAt = now`, `lastReviewNote = note`, increments `reviewCount`.
- **200**: `{ "topic": { ... } }`
- **Errors**: `400`, `401`, `403`, `404`.

### `DELETE /api/revisions/:id`
- **Auth**: Bearer JWT required
- **Params**: `{ id: objectId }`
- **Notes**: **Soft-archives** the topic by setting `archivedAt = new Date()`. Idempotent if already archived. Excluded from default `GET /api/revisions` queries.
- **200**: `{ "archivedId": "...", "archivedAt": "..." }`
- **Errors**: `400`, `401`, `403`, `404`.
