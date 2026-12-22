# Cadence — Database Schema (Mongoose / MongoDB)

## Global Rules
- Use Mongoose strict mode (`strict: true`, `timestamps: true` on all schemas) in JavaScript ESM (`"type": "module"`).
- **Never store derived fields**: do NOT persist `priorityScore`, monthly `completionPct`, `plannedChecks`, `effectivePlanned`, `missedYesterday`, or cached streak counts.
- All logical dates use validated `YYYY-MM-DD` strings (`DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/`).
- All user-owned collections carry `userId: ObjectId (ref: 'User', required: true, index: true)`.
- Soft-delete `Habit` (with `archivedAt` + `archivedDate`) and `RevisionTopic` (with `archivedAt`) so historical stats and recall notes are preserved.
- Serialize `_id` as `id` (string) in API DTOs via service mappers; never leak `__v` or `passwordHash`.

---

## 1. `User`
Collection: `users`

| Field | Type | Required | Default | Constraints / Notes |
| :--- | :--- | :--- | :--- | :--- |
| `email` | `String` | yes | — | `lowercase: true`, `trim: true`, unique |
| `passwordHash` | `String` | yes | — | `select: false`, bcrypt cost 12 |
| `displayName` | `String` | yes | — | `trim: true`, min 1, max 80 |
| `timezone` | `String` | yes | `'Asia/Kolkata'` | Validated IANA timezone string |
| `theme` | `String` | yes | `'dark'` | Enum: `['dark', 'light']` |
| `createdAt` / `updatedAt` | `Date` | auto | — | Mongoose timestamps |

Indexes:
- `{ email: 1 }` — `unique: true`

---

## 2. `Habit`
Collection: `habits`

| Field | Type | Required | Default | Constraints / Notes |
| :--- | :--- | :--- | :--- | :--- |
| `userId` | `ObjectId` | yes | — | Ref `'User'` |
| `name` | `String` | yes | — | `trim: true`, min 1, max 80 |
| `description` | `String` | no | `''` | `trim: true`, max 280 |
| `category` | `String` | yes | `'general'` | Enum: `['health', 'focus', 'learning', 'build', 'mind', 'general']` |
| `frequencyType` | `String` | yes | `'daily'` | Enum: `['daily', 'weekdays', 'weekly_target']` |
| `scheduledDays` | `[Number]` | no | `[]` | Unique ints `0..6` (`0=Sun..6=Sat`); required non-empty when `frequencyType === 'weekdays'` |
| `weeklyTarget` | `Number` | no | `null` | Integer `1..7`; required when `frequencyType === 'weekly_target'`, `null` otherwise |
| `isUncomfortable` | `Boolean` | yes | `false` | When `true`, pinned as "Do First" card in `Today` |
| `monthlyFreezeLimit` | `Number` | yes | `2` | Per-habit freeze allowance per calendar month; integer `min: 0`, `max: 5` |
| `startDate` | `String` | yes | — | `YYYY-MM-DD` (user/IST local date at creation or chosen start) |
| `order` | `Number` | yes | `0` | Integer `>= 0` for manual ordering in `Today` and `Months` |
| `archivedAt` | `Date` | no | `null` | Soft-archive timestamp |
| `archivedDate` | `String` | no | `null` | `YYYY-MM-DD` in user timezone; days `< archivedDate` count historically |
| `createdAt` / `updatedAt` | `Date` | auto | — | Mongoose timestamps |

Indexes:
- `{ userId: 1, archivedAt: 1, order: 1 }` — active list & ordering
- `{ userId: 1, startDate: 1 }` — range filtering

---

## 3. `HabitLog`
Collection: `habitlogs`

One row per `(userId, habitId, date)`. Absence of a document means unlogged.

| Field | Type | Required | Default | Constraints / Notes |
| :--- | :--- | :--- | :--- | :--- |
| `userId` | `ObjectId` | yes | — | Ref `'User'` |
| `habitId` | `ObjectId` | yes | — | Ref `'Habit'` |
| `date` | `String` | yes | — | `YYYY-MM-DD` |
| `year` | `Number` | yes | — | Derived from `date` on write (`2000..2100`) for fast index scans |
| `month` | `Number` | yes | — | Derived from `date` on write (`1..12`) for fast freeze/month queries |
| `status` | `String` | yes | — | Enum: `['done', 'missed', 'frozen']` |
| `note` | `String` | no | `''` | `trim: true`, max 200 |
| `createdAt` / `updatedAt` | `Date` | auto | — | Mongoose timestamps |

Indexes:
- `{ userId: 1, habitId: 1, date: 1 }` — `unique: true`
- `{ userId: 1, date: 1 }` — `Today` lookup
- `{ userId: 1, habitId: 1, year: 1, month: 1, status: 1 }` — atomic **per-habit** monthly freeze count & stats
- `{ userId: 1, year: 1, date: 1 }` — `Year` 365/366-day heatmap query

> Note: `year` and `month` are pure structural date decompositions derived from `date` on write for indexed MongoDB scans; they are not analytical aggregates.

---

## 4. `MonthHabitTarget`
Collection: `monthhabittargets`

Optional per-month target override for a habit. If absent, planned checks are calculated from `Habit` schedule rules.

| Field | Type | Required | Default | Constraints / Notes |
| :--- | :--- | :--- | :--- | :--- |
| `userId` | `ObjectId` | yes | — | Ref `'User'` |
| `habitId` | `ObjectId` | yes | — | Ref `'Habit'` |
| `year` | `Number` | yes | — | Integer `2000..2100` |
| `month` | `Number` | yes | — | Integer `1..12` |
| `targetCount` | `Number` | yes | — | Integer `0..31` (must be `<= daysInMonth(year, month)`, validated by service) |
| `createdAt` / `updatedAt` | `Date` | auto | — | Mongoose timestamps |

Indexes:
- `{ userId: 1, habitId: 1, year: 1, month: 1 }` — `unique: true`
- `{ userId: 1, year: 1, month: 1 }` — monthly overview lookup

---

## 5. `MonthlyGoal`
Collection: `monthlygoals`

High-level monthly outcomes displayed on the `Months` view.

| Field | Type | Required | Default | Constraints / Notes |
| :--- | :--- | :--- | :--- | :--- |
| `userId` | `ObjectId` | yes | — | Ref `'User'` |
| `year` | `Number` | yes | — | Integer `2000..2100` |
| `month` | `Number` | yes | — | Integer `1..12` |
| `title` | `String` | yes | — | `trim: true`, min 1, max 120 |
| `targetValue` | `Number` | no | `null` | `>= 0` when numeric target is used |
| `currentValue` | `Number` | no | `0` | `>= 0` |
| `unit` | `String` | no | `''` | `trim: true`, max 24 (e.g., `'pages'`, `'hrs'`, `'prs'`) |
| `status` | `String` | yes | `'active'` | Enum: `['active', 'done', 'dropped']` |
| `order` | `Number` | yes | `0` | Integer `>= 0` |
| `createdAt` / `updatedAt` | `Date` | auto | — | Mongoose timestamps |

Indexes:
- `{ userId: 1, year: 1, month: 1, order: 1 }` — monthly goal list
- `{ userId: 1, year: 1, month: 1, title: 1 }` — `unique: true` (case-insensitive collation `{ locale: 'en', strength: 2 }`)

---

## 6. `UrgeLog`
Collection: `urgelogs`

Tracks focus urges/distractions for `Today` capture and `Year` weekly audit.

| Field | Type | Required | Default | Constraints / Notes |
| :--- | :--- | :--- | :--- | :--- |
| `userId` | `ObjectId` | yes | — | Ref `'User'` |
| `date` | `String` | yes | — | `YYYY-MM-DD` (defaults to user/IST today) |
| `year` | `Number` | yes | — | Integer `2000..2100` (from `date`) |
| `month` | `Number` | yes | — | Integer `1..12` (from `date`) |
| `category` | `String` | yes | — | Enum: `['social_media', 'gaming', 'procrastination', 'junk_food', 'shopping', 'other']` |
| `intensity` | `Number` | yes | `3` | Integer `1..5` |
| `outcome` | `String` | yes | — | Enum: `['resisted', 'delayed', 'acted']` |
| `trigger` | `String` | no | `''` | `trim: true`, max 120 |
| `note` | `String` | no | `''` | `trim: true`, max 280 |
| `occurredAt` | `Date` | yes | `Date.now` | Exact event timestamp |
| `createdAt` / `updatedAt` | `Date` | auto | — | Mongoose timestamps |

Indexes:
- `{ userId: 1, date: 1, occurredAt: -1 }` — daily list
- `{ userId: 1, year: 1, month: 1 }` — monthly/weekly audit aggregation

---

## 7. `RevisionTopic`
Collection: `revisiontopics`

Active-recall items using fixed stage progression `1d → 3d → 7d → 14d → mastered`.
**`priorityScore` is NEVER stored** — computed live as `daysSinceLastReview + (effortWeight * 5)`.

| Field | Type | Required | Default | Constraints / Notes |
| :--- | :--- | :--- | :--- | :--- |
| `userId` | `ObjectId` | yes | — | Ref `'User'` |
| `title` | `String` | yes | — | `trim: true`, min 1, max 120 |
| `prompt` | `String` | yes | — | `trim: true`, min 1, max 1000 (question/cue) |
| `answer` | `String` | yes | — | `trim: true`, min 1, max 2000 (target recall answer) |
| `subject` | `String` | no | `'general'` | `trim: true`, max 40 |
| `effortWeight` | `Number` | yes | `2` | Enum/int: `[1, 2, 3]` (1=light, 2=medium, 3=heavy) — input to live `priorityScore` |
| `stage` | `String` | yes | `'1d'` | Enum: `['1d', '3d', '7d', '14d', 'mastered']` |
| `createdDate` | `String` | yes | — | `YYYY-MM-DD` (fallback anchor for `daysSinceLastReview` before first review) |
| `lastReviewedDate` | `String` | no | `null` | `YYYY-MM-DD` of last review |
| `lastReviewedAt` | `Date` | no | `null` | Exact timestamp of last review |
| `lastReviewNote` | `String` | no | `''` | Short recall note from most recent review (max 500) |
| `nextReviewDate` | `String` | no | — | `YYYY-MM-DD` (`null` when `stage === 'mastered'`) |
| `reviewCount` | `Number` | yes | `0` | Integer `>= 0` |
| `reviewHistory` | `[Object]` | no | `[]` | Array of `{ date: String, fromStage: String, toStage: String, passed: Boolean, note: String, reviewedAt: Date }` |
| `archivedAt` | `Date` | no | `null` | Soft-archive timestamp set by `DELETE /api/revisions/:id` |
| `createdAt` / `updatedAt` | `Date` | auto | — | Mongoose timestamps |

Indexes:
- `{ userId: 1, archivedAt: 1, stage: 1, nextReviewDate: 1 }` — active queue query
- `{ userId: 1, subject: 1, title: 1 }` — `unique: true` (partial filter `{ archivedAt: null }`)
