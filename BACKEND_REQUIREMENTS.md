# Nawah — Backend Requirements & Missing API Documentation

> ⚠️ **DEPRECATED — historical reference only.** The canonical contract is now
> **“Nawah API — Frontend Integration Reference (v1)”** (the frozen v1 spec / `GET /swagger/v1/swagger.json`).
> This document predates several frozen decisions and is **out of date** where it conflicts with v1, specifically:
> the hierarchy is **`path → modules → lessons → tests`** (no `course` entity; `coursesCount` is a stored
> attribute on the path); the learner-code field is **`sourceCode`** and the language field is **`languageCode`**
> everywhere; `project.complexity` is a distinct enum **`easy | medium | advanced`**. For anything that conflicts,
> **v1 wins.** Kept only for the module-by-module rationale and DB/entity background.

**Audience:** Backend team (historical). **Status:** Superseded by v1 contract.
**Source of truth:** the Nawah React frontend (`nawah-dashboard/`). This document is self-contained — you do **not** need to inspect the frontend to implement it.

**Scope:** Every page, component, action, modal, button, filter, search, notification, dashboard widget, and integration in the frontend, mapped to the backend module, endpoints, DTOs, rules, data, events, real-time, and integrations required to support it. Organized by module. Each feature carries a priority.

---

## 0. Global conventions (apply to ALL modules)

These rules are normative. Per-feature sections below assume them and only note deviations.

### 0.1 Transport & versioning
- Base path: **`/api/v1`** (URL-versioned). All routes below are relative to it.
- WebSocket base: **`/ws/v1`**. SSE endpoints are normal `/api/v1` GETs returning `text/event-stream`.
- JSON only. Requests with a body MUST send `Content-Type: application/json`.
- All JSON fields are **camelCase**, both directions.

### 0.2 Identifiers, dates, money
- `id`: UUID v4 string. Content with stable public URLs (paths, plans, badges) ALSO has a `slug`/`code`; address those by slug, everything else by `id`. This rule is invariant.
- Timestamps: ISO-8601 UTC, e.g. `2026-06-22T08:15:00Z`. Day-only fields: `2026-06-22`.
- Money: integer **cents** + ISO `currency` (e.g. `usd`, `sar`). Never floats.

### 0.3 Enums — lowercase tokens, identical in/out
All enums are lowercase `snake_case` strings on the wire in **both** requests and responses (no PascalCase, no case-insensitive aliasing). Canonical sets:

| Domain | Values |
|---|---|
| `role` | `student` `mentor` `enterprise` `admin` `super_admin` |
| `user_status` | `active` `inactive` `suspended` |
| `level` | `beginner` `intermediate` `advanced` |
| `lesson_type` | `video` `code` |
| `lesson_status` | `not_started` `in_progress` `done` |
| `submission_status` | `queued` `running` `passed` `failed` `error` |
| `difficulty` | `easy` `medium` `hard` |
| `post_type` | `question` `discussion` `achievement` |
| `project_status` | `pending` `in_review` `approved` `changes_requested` |
| `review_decision` | `approved` `changes_requested` |
| `enrollment_status` | `active` `advanced` `struggling` |
| `session_type` | `mentoring` `project_review` `group` |
| `service_status` | `operational` `slow` `down` |
| `trend` | `up` `down` `flat` |
| `sponsored_status` | `live` `scheduled` `ended` |
| `billing_cycle` | `monthly` `yearly` |
| `subscription_status` | `active` `canceled` `past_due` `incomplete` |
| `order_status` | `pending` `paid` `refunded` `failed` |
| `notification_type` | `streak` `badge` `reply` `review` `hackathon` `billing` `system` `match` |
| `plan_code` | `free` `pro` `team` `enterprise` |

### 0.4 Collection envelope (cursor-first)
**Every** collection response uses one envelope. Feeds/leaderboards use cursor pagination; admin tables may use offset. Shape:

```ts
interface Page<T> {
  items: T[];
  pageInfo: {
    cursor: string | null;      // opaque; pass back as ?cursor=
    nextCursor: string | null;  // null when no more
    hasNext: boolean;
    // offset mode only (admin tables):
    page?: number; pageSize?: number; totalCount?: number; totalPages?: number;
  };
}
```
Query params: `?cursor=&limit=` (default 20, max 100) or `?page=&pageSize=&sort=` for offset tables. A single resource is returned **bare** (no envelope).

### 0.5 Error model — RFC 7807 + machine code
All errors are `application/problem+json`. Always includes a stable, machine-readable `code`. Clients branch on `code`, never on `detail` (which is localized).

```json
{
  "type": "https://nawah.dev/errors/daily_challenge_limit_reached",
  "title": "Daily challenge limit reached",
  "status": 429,
  "code": "daily_challenge_limit_reached",
  "detail": "لقد استهلكت 3 تحديات اليوم. ترقَّ للاحترافي لتحديات غير محدودة.",
  "traceId": "0HNMFR73ILS42",
  "errors": { "email": ["must be a valid email"] }
}
```
`errors` (field → messages[]) appears only on `422`. Status map: `400` malformed · `401` unauthenticated · `403` forbidden · `404` not_found · `409` conflict · `422` validation_failed · `429` rate/quota · `500` internal.

**Error code catalog (extensible):**
`validation_failed`, `unauthorized`, `forbidden`, `not_found`, `conflict`, `email_taken`, `handle_taken`, `invalid_credentials`, `account_suspended`, `token_expired`, `token_revoked`, `refresh_reuse_detected`, `already_enrolled`, `module_locked`, `not_enrolled`, `lesson_not_in_path`, `daily_challenge_limit_reached`, `ai_quota_exceeded`, `plan_feature_locked`, `already_shortlisted`, `seat_limit_exceeded`, `hackathon_not_live`, `already_joined`, `review_not_assigned`, `rating_out_of_range`, `cannot_purchase_current_plan`, `payment_failed`, `post_not_editable`, `cannot_like_twice`, `internal_error`.

### 0.6 Authorization
- Bearer access token on protected calls: `Authorization: Bearer <access>`.
- Two claims ride the token: `role` (single) and `tv` (token version, for revocation). **Permissions are NOT in the token** — resolved server-side per request and exposed via `GET /me` for UI gating only.
- Permission keys (RBAC) used below: `paths.manage`, `paths.publish`, `content.manage`, `users.manage`, `users.read`, `reviews.manage`, `talent.search`, `talent.contact`, `challenges.sponsor`, `billing.manage`, `infra.read`, `reports.export`, `analytics.read`.

### 0.7 Standard cross-cutting headers
- `X-Correlation-Id` accepted from client, echoed, propagated to logs/traces.
- Public GETs return `ETag` + `Cache-Control`. Quota'd endpoints return `RateLimit-Limit`, `RateLimit-Remaining`, `RateLimit-Reset`.
- Mutations that create financial side effects accept `Idempotency-Key`.

### 0.8 Eventing (used by Notifications, Analytics, Audit)
Modules emit domain events to an internal bus (outbox pattern). Downstream consumers: Notifications, Analytics read-models, Audit log. Event names are referenced per feature as `event: <name>`.

---

## Module index & priority

| # | Module | Priority | Real-time | Key integrations |
|---|---|---|---|---|
| 1 | Authentication & Authorization | Critical | — | OAuth, Email |
| 2 | Student Portal (Dashboard) | Critical | optional WS | — |
| 3 | Learning Paths | Critical | — | PDF (syllabus) |
| 4 | Lessons & Sandbox | Critical | **WS** | Code Runner, Grading |
| 5 | AI Tutor | High | **SSE** | Anthropic Claude |
| 6 | Challenges & Hackathons | High | WS (leaderboard) | Code Runner |
| 7 | Community | High | WS (optional) | Moderation (optional) |
| 8 | Notifications | High | **WS** | Email/Push |
| 9 | Profile & Certificates | Medium | — | PDF, public verify |
| 10 | Mentor Portal | High | WS (queue) | AI, messaging |
| 11 | Enterprise Portal | High | — | Matching engine |
| 12 | Billing & Subscriptions | Critical | — | Stripe, webhooks |
| 13 | Admin Portal | High | **WS** (metrics) | Monitoring, export |
| 14 | Search | Medium | — | OpenSearch/Elastic |
| 15 | Reporting & Analytics | Medium | — | Warehouse, export |

> **Per-feature template:** Page/Component · Description · Endpoints (method+route+auth) · Request DTO · Response DTO · Validation · Authorization · Business Rules · Entities · Relationships · Events & Notifications · Real-time · Integrations · Priority.

---

# 1. Authentication & Authorization

**Module entities:** `users`, `roles`, `permissions`, `role_permissions`, `refresh_tokens`, `oauth_accounts`, `password_resets`, `email_verifications`, `audit_log`.
**Module integrations:** OAuth (Google, GitHub), transactional email.
**Module real-time:** none.
**Module priority:** Critical (foundational — every other module depends on it).

> Frontend touchpoints: sidebar **logout** button (`App.jsx`, `StudentApp.jsx`), avatar→profile, role-driven nav rendering, `RoleSwitcher`. The app has no login screen yet, but auth is mandatory infrastructure; flows marked *(infra)* are required even though no screen exists.

### F-1.1 — Register
- **Page/Component:** Auth screen *(infra; to be built)*.
- **Description:** Create a learner account; returns tokens.
- **Endpoints:** `POST /auth/register` — 🔓 anonymous.
- **Request DTO:**
  ```ts
  { name: string; email: string; password: string; handle?: string }
  ```
- **Response DTO:** `AuthResult` (see §1.10).
- **Validation:** `name` 2–80; `email` valid + unique → `email_taken`; `password` ≥8 incl. upper/lower/digit; `handle` `^[a-z0-9_]{3,20}$` unique → `handle_taken`.
- **Authorization:** none.
- **Business Rules:** default `role=student`, `plan=free`, `status=active`, `level=1`, `xp=0`. Send verification email (non-blocking). Auto-generate `initials` from name.
- **Entities:** `users`, `email_verifications`, `refresh_tokens`.
- **Relationships:** `users.plan_code → plans`.
- **Events & Notifications:** `event: user.registered` → welcome email; admin "recent signups" widget.
- **Real-time:** none.
- **Integrations:** Email.
- **Priority:** Critical.

### F-1.2 — Login
- **Description:** Authenticate, issue access+refresh.
- **Endpoints:** `POST /auth/login` — 🔓.
- **Request DTO:** `{ email: string; password: string }`
- **Response DTO:** `AuthResult`.
- **Validation:** required fields.
- **Business Rules:** wrong creds → `401 invalid_credentials` (generic, no user enumeration). `suspended` → `403 account_suspended`. On success set new refresh token, update `last_active_at`.
- **Events:** `event: user.login` → audit_log.
- **Priority:** Critical.

### F-1.3 — Refresh token (rotation + reuse detection)
- **Description:** Exchange a valid refresh token for a new access+refresh pair.
- **Endpoints:** `POST /auth/refresh` — 🔓 (refresh token in **httpOnly Secure SameSite=strict cookie**, not body).
- **Request DTO:** none (cookie). Optionally `{}`.
- **Response DTO:** `{ accessToken: string; expiresAt: string; tokenType: "bearer" }` + `Set-Cookie` rotated refresh.
- **Validation:** cookie present & not expired/revoked.
- **Business Rules:** **rotate** on every use; old token invalidated. If a revoked/used token is replayed → revoke entire token family + `401 refresh_reuse_detected` (forces re-login). Access TTL 15 min, refresh TTL 30 days sliding.
- **Entities:** `refresh_tokens` (id, user_id, family_id, hash, expires_at, revoked_at, replaced_by).
- **Events:** `event: auth.refresh_reuse` on detection → security alert.
- **Priority:** Critical.

### F-1.4 — Logout (revocation)
- **Description:** Revoke current refresh family.
- **Endpoints:** `POST /auth/logout` — 🔑.
- **Response:** `204` + clears refresh cookie.
- **Business Rules:** mark refresh family revoked; access token dies at natural TTL (≤15 min). For "logout all devices" use F-1.9.
- **Priority:** Critical.

### F-1.5 — Current user + permissions
- **Description:** Drives role/permission-based UI gating (admin nav, mentor pages, enterprise pages).
- **Endpoints:** `GET /me` — 🔑.
- **Response DTO:** `{ user: User; permissions: string[] }`.
- **Business Rules:** permissions resolved live from role; reflect suspensions/role changes immediately (not cached in token).
- **Priority:** Critical.

### F-1.6 — OAuth (Google / GitHub)
- **Description:** Social sign-in (`Auth (JWT/OAuth)` service confirmed in admin infra list).
- **Endpoints:** `GET /auth/oauth/{provider}/start` → 302 to provider; `GET /auth/oauth/{provider}/callback` → `AuthResult`. `provider ∈ {google, github}`.
- **Business Rules:** link by verified email; create account if new (role=student); store provider id in `oauth_accounts`.
- **Entities:** `oauth_accounts` (user_id, provider, provider_user_id, unique).
- **Integrations:** Google/GitHub OAuth.
- **Priority:** High.

### F-1.7 — Email verification *(infra)*
- **Endpoints:** `POST /auth/verify/request` 🔑; `POST /auth/verify/confirm` 🔓 `{ token }`.
- **Business Rules:** mark `users.email_verified_at`; certain actions (e.g. certificate issuance, payouts) may require verified email.
- **Integrations:** Email. **Priority:** Medium.

### F-1.8 — Password reset *(infra)*
- **Endpoints:** `POST /auth/password/forgot` 🔓 `{ email }`; `POST /auth/password/reset` 🔓 `{ token, password }`.
- **Business Rules:** single-use, 30-min token; on reset revoke all refresh families.
- **Integrations:** Email. **Priority:** Medium.

### F-1.9 — Sessions / revoke-all *(infra)*
- **Endpoints:** `GET /me/sessions` 🔑; `POST /me/sessions/revoke-all` 🔑 (bumps `users.token_version`).
- **Priority:** Low.

### §1.10 Shared DTOs
```ts
interface User {
  id: string; name: string; handle: string | null; email: string;
  role: Role; status: UserStatus; planCode: PlanCode;
  level: number; levelTitle: string | null; xp: number; xpToNext: number;
  streakDays: number; globalRank: number | null;
  isAvailableForHire: boolean; emailVerified: boolean;
  avatarUrl: string | null; initials: string | null; accentColor: string | null;
  joinedAt: string;
}
interface AuthResult {
  user: User; accessToken: string; expiresAt: string; tokenType: "bearer";
  // refresh token delivered via httpOnly cookie
}
```

---

# 2. Student Portal (Dashboard)

**Page/Component:** `PageDashboard.jsx`, topbar streak counter (`StudentApp.jsx`).
**Module entities:** `enrollments`, `lesson_progress`, `xp_ledger`, `activity_log`, `leaderboard_entries`, `streaks`.
**Module integrations:** none. **Real-time:** optional WS for live XP/streak. **Priority:** Critical.

### F-2.1 — Student dashboard aggregate (BFF)
- **Description:** Single call powering the whole dashboard: greeting stats, "continue learning", daily challenge, weekly activity bars, leaderboard preview, recommended paths. Frontend currently reads mock `USER/CONTINUE/CHALLENGES/ACTIVITY/LEADERBOARD/PATHS`.
- **Endpoints:** `GET /me/dashboard` — 🔑.
- **Request DTO:** none.
- **Response DTO:**
  ```ts
  interface StudentDashboard {
    stats: { streakDays: number; xp: number; xpToNext: number; level: number;
             globalRank: number | null; challengesSolved: number; lessonsThisWeek: number;
             percentileAhead: number };          // "متقدّمة على 80%"
    continue: ContinueCard | null;
    dailyChallenge: Challenge | null;             // see §6
    weeklyActivity: { date: string; lessons: number }[];   // 7 entries
    weeklyDelta: number;                          // "+26 درس"
    leaderboardPreview: LeaderboardRow[];         // top 3 + me
    recommendedPaths: PathListItem[];             // see §3
  }
  interface ContinueCard { pathSlug: string; pathTitle: string; moduleTitle: string;
    lessonId: string; lessonTitle: string; languageCode: string; progressPct: number; durationMinutes: number; }
  interface LeaderboardRow { rank: number; userId: string; name: string; initials: string;
    xp: number; trend: Trend; isCurrentUser: boolean; }
  ```
- **Validation:** none.
- **Authorization:** any authenticated user; returns only caller's data.
- **Business Rules:** `percentileAhead = round((1 − rank/totalActiveLearners) × 100)`. `continue` = most-recent in_progress lesson; null if none. `xpToNext` from level table. `challengesSolved` = count of solved attempts.
- **Relationships:** aggregates enrollments + progress + xp_ledger + activity_log + leaderboard_entries for the user.
- **Events:** none (read). **Real-time:** optional `ws:user.{id}.xp`. **Integrations:** none.
- **Priority:** Critical.

### F-2.2 — Weekly activity & streak detail
- **Description:** Powers the activity bars + topbar streak chip.
- **Endpoints:** `GET /me/activity?range=week|year` — 🔑.
- **Response DTO:** `{ range: string; days: { date: string; lessons: number; events: number }[]; total: number; streakDays: number }`.
- **Business Rules:** `year` range powers the profile heatmap (§9) — 26-week grid intensity buckets 0–4. Streak resets after a UTC-day (configurable TZ) with no activity.
- **Entities:** `activity_log`, `streaks`. **Priority:** High.

### F-2.3 — Leaderboard (preview + full)
- **Description:** Top-3 preview on dashboard; full weekly board on challenges page.
- **Endpoints:** `GET /leaderboard?period=weekly|all_time&around=me&limit=` — 🔑.
- **Response DTO:** `Page<LeaderboardRow>` (always pins the caller's row even if outside top-N).
- **Business Rules:** materialized/cached; recomputed by scheduled job, not inline.
- **Entities:** `leaderboard_entries` (user_id, period, rank, xp, trend, computed_at). **Real-time:** optional `ws:leaderboard.{period}`. **Priority:** High.

---

# 3. Learning Paths

**Page/Component:** `PagePaths.jsx` (list + filters), `PathDetail`, `ModuleRow`; admin authoring in `AContent` (see §13).
**Module entities:** `learning_paths`, `path_tags`, `courses`, `modules`, `lessons`, `enrollments`, `lesson_progress`.
**Module integrations:** PDF generation (syllabus). **Real-time:** none. **Priority:** Critical.

### F-3.1 — List paths (filter + level)
- **Description:** Grid of path cards; filters `الكل / مسجّل بها / مبتدئ / متوسط / متقدم`.
- **Endpoints:** `GET /paths?filter=enrolled&level=beginner|intermediate|advanced&language=&q=` — 🔓 (filter=enrolled needs 🔑).
- **Response DTO:** `Page<PathListItem>`:
  ```ts
  interface PathListItem { id: string; slug: string; title: string; languageCode: string;
    level: Level; estimatedHours: number; coursesCount: number; learnersCount: number;
    rating: number | null; color: string; tags: string[]; isEnrolled: boolean; progressPct: number; }
  ```
- **Validation:** enum params validated; unknown → `422`.
- **Authorization:** public; `isEnrolled`/`progressPct` populated only when authenticated.
- **Business Rules:** only `status=published` returned to non-admins. `learnersCount`/`rating` denormalized (event-updated). Server-side filtering — do NOT return all and filter client-side.
- **Relationships:** `path → courses → modules → lessons`; `path ↔ users` via `enrollments`; `path_tags` 1:N.
- **Events:** none. **Integrations:** none. **Priority:** Critical.

### F-3.2 — Path detail (with per-user module/lesson state)
- **Description:** Hero + curriculum accordion; modules lock until previous completes; one "current" module/lesson.
- **Endpoints:** `GET /paths/{slug}` — 🔓 (per-user state when 🔑).
- **Response DTO:**
  ```ts
  interface PathDetail extends PathListItem {
    blurb: string; modules: ModuleDetail[];
    totals: { lessonsDone: number; lessonsTotal: number };
  }
  interface ModuleDetail { id: string; title: string; sort: number; lessonsCount: number;
    doneCount: number; isLocked: boolean; isDone: boolean; isCurrent: boolean; lessons: LessonSummary[]; }
  interface LessonSummary { id: string; title: string; type: LessonType; durationMinutes: number;
    sort: number; status: LessonStatus; isCurrent: boolean; }
  ```
- **Business Rules:** `isLocked = previous module not 100% done` (sequential gating). `isCurrent` = single resume point. For anonymous users all modules show `isLocked` per default lock flag and no progress.
- **Events:** none. **Priority:** Critical.

### F-3.3 — Enroll
- **Endpoints:** `POST /paths/{slug}/enroll` — 🔑.
- **Response DTO:** `{ enrollmentId: string; pathId: string; progressPct: 0; status: "active" }`.
- **Validation:** path exists & published.
- **Business Rules:** idempotency — duplicate → `409 already_enrolled`. Free plan may enroll only in "basic" paths → else `403 plan_feature_locked`. Increments denormalized `learnersCount`.
- **Entities:** `enrollments` (unique user_id+path_id). **Events:** `event: path.enrolled`. **Priority:** Critical.

### F-3.4 — Download syllabus (PDF)
- **Endpoints:** `GET /paths/{slug}/syllabus.pdf` — 🔓.
- **Response:** `application/pdf` stream.
- **Integrations:** PDF generation service. **Priority:** Low.

### F-3.5 — Path progress
- **Endpoints:** `GET /me/paths/{slug}/progress` — 🔑.
- **Response DTO:** `{ progressPct: number; status: EnrollmentStatus; lessonsDone: number; lessonsTotal: number; currentLessonId: string | null }`.
- **Business Rules:** `progressPct = lessonsDone/lessonsTotal`. `status` computed from velocity & recency (see §10 mentor view): `advanced/active/struggling`. **Priority:** High.

---

# 4. Lessons & Sandbox

**Page/Component:** `PageLesson.jsx` — instructions tab, live code editor, tests panel, console ("بيئة معزولة"), run/submit. **The heart of the platform.**
**Module entities:** `lessons`, `lesson_tests`, `code_submissions`, `submission_test_results`, `lesson_progress`, `xp_ledger`.
**Module integrations:** **Code Runner (sandbox)**, **Grading System** (both confirmed in admin service list). **Real-time:** **WS** required. **Priority:** Critical.

### F-4.1 — Get lesson (instructions, starter, tests)
- **Description:** Loads instructions markdown, hint, starter code, and visible test names for the editor.
- **Endpoints:** `GET /lessons/{id}` — 🔑.
- **Response DTO:**
  ```ts
  interface Lesson { id: string; title: string; type: LessonType;
    instructionsMd: string | null; hintMd: string | null; starterCode: string | null;
    languageCode: string; tests: { id: string; name: string }[];   // hidden assertions NOT exposed
    pathContext: { pathSlug: string; pathTitle: string; moduleTitle: string; index: number; total: number }; }
  ```
- **Validation:** lesson exists.
- **Authorization:** 🔑; must be enrolled in parent path (paid lessons) → else `403 not_enrolled`.
- **Business Rules:** never return hidden test source/expected (only display `name`). Free preview lessons allowed without enrollment if flagged.
- **Relationships:** `lesson → module → path`; `lesson → lesson_tests` 1:N.
- **Events:** `event: lesson.viewed` (activity_log). **Priority:** Critical.

### F-4.2 — Run code (async sandbox job — no XP)
- **Description:** Compile/run user code against tests in an isolated sandbox; returns a job to stream. The UI shows "⟳ جارٍ التشغيل في بيئة معزولة".
- **Endpoints:** `POST /lessons/{id}/run` — 🔑.
- **Request DTO:** `{ sourceCode: string; languageCode: string }` *(unified field names across lessons AND challenges)*.
- **Response DTO:** `202 { submissionId: string; status: "queued" }`.
- **Validation:** `sourceCode` non-empty, ≤ 64 KB; `languageCode` ∈ supported langs.
- **Business Rules:** enqueue job; **no** XP, **no** progress mutation. Per-user concurrency cap (1 running). Resource/time limits enforced by sandbox.
- **Entities:** `code_submissions` (status, kind=`run`), `submission_test_results`.
- **Events:** `event: submission.created`. **Real-time:** stream via F-4.5. **Integrations:** Code Runner, Grading. **Priority:** Critical.

### F-4.3 — Submit code (final — awards XP, advances progress)
- **Endpoints:** `POST /lessons/{id}/submit` — 🔑.
- **Request DTO:** `{ sourceCode: string; languageCode: string }`.
- **Response DTO:**
  ```ts
  interface LessonSubmitResult { submission: Submission; lessonCompleted: boolean;
    xpAwarded: number; newXpTotal: number; level: number; levelUp: boolean; enrollmentProgressPct: number; }
  ```
- **Business Rules:** XP awarded **once** per lesson and **only if all tests pass** ("نجحت كل الاختبارات! +120 XP"). Marks `lesson_progress=done`, advances module/path `current`, may unlock next module. Idempotent: re-submitting a completed lesson awards 0.
- **Events:** `event: lesson.passed` → chain: `xp.awarded` → level recompute → badge check → `notification`. **Priority:** Critical.

### F-4.4 — Get submission (poll fallback)
- **Endpoints:** `GET /submissions/{id}` — 🔑 (owner only → else `403`).
- **Response DTO:**
  ```ts
  interface Submission { id: string; kind: "run" | "submit"; status: SubmissionStatus;
    passed: boolean; testsPassed: number; testsTotal: number; xpAwarded: number; runtimeMs: number | null;
    results: { name: string; ok: boolean; actualOutput: string | null; durationMs: number | null }[];
    error: string | null; }
  ```
- **Priority:** Critical.

### F-4.5 — Submission live stream (WebSocket)
- **Description:** Push run status/results to the editor without polling.
- **Contract:** `WS /ws/v1/submissions/{id}` — 🔑 (token via `?access_token=` or subprotocol). Server → client messages:
  ```ts
  { event: "status"; submissionId: string; status: SubmissionStatus }
  { event: "test_result"; submissionId: string; name: string; ok: boolean; index: number; total: number }
  { event: "completed"; submissionId: string; passed: boolean; xpAwarded: number; summary: Submission }
  ```
- **Authorization:** owner only. **Integrations:** Code Runner pushes to WS gateway. **Priority:** Critical.

### F-4.6 — Supported languages (reference)
- **Endpoints:** `GET /reference/languages` — 🔓 (cacheable).
- **Response DTO:** `{ code: string; name: string; color: string }[]` (flutter, dart, js, python, react, sql).
- **Priority:** Medium.

---

# 5. AI Tutor

**Page/Component:** `PageLesson.jsx → AITutor` (stepped hints, "تلميح إضافي", chat input "اسأل المُرشد"), "اسأل AI" console button, "تحليل AI" in `MentorReviews`.
**Module entities:** `ai_sessions`, `ai_messages`, `ai_usage`.
**Module integrations:** **Anthropic Claude API** (recommend `claude-haiku-4-5` for cheap stepped hints, `claude-opus-4-8` for code analysis). **Real-time:** **SSE** (token streaming). **Priority:** High.

### F-5.1 — Tutor hint / chat (SSE streaming)
- **Description:** Progressive, Socratic hints that **never reveal the full solution** (UI: "يرشدك بالتلميحات — لا يعطيك الحل جاهزاً"). Stepped: hint 1 → 2 → 3.
- **Endpoints:** `POST /ai/tutor` — 🔑 → returns `text/event-stream`.
- **Request DTO:** `{ lessonId: string; code: string; message?: string; hintStep?: number }`.
- **SSE events:** `data: {"type":"token","text":"..."}` … `data: {"type":"done","messageId":"...","hintStep":2}`.
- **Validation:** `lessonId` exists; `code` ≤ 64 KB.
- **Authorization:** 🔑; **Pro/Team plan only** ("مساعد AI لحل الكود") → Free → `403 plan_feature_locked`. Per-user rate/quota → `429 ai_quota_exceeded`.
- **Business Rules:** server-side system prompt enforces "hints, not solutions"; redact direct answers; persist transcript. Track token usage in `ai_usage` for billing/limits.
- **Entities:** `ai_sessions` (user, lesson, started_at), `ai_messages` (role, content, tokens), `ai_usage` (user, period, tokens, requests).
- **Events:** `event: ai.tutor_used`. **Integrations:** Anthropic Claude (streaming). **Priority:** High.

### F-5.2 — Mentor project AI analysis
- **Description:** "تحليل AI" button in code review — summarizes issues, suggests review points.
- **Endpoints:** `POST /projects/{id}/ai-analyze` — 👨‍🏫 mentor → SSE or `200 { analysis, findings[] }`.
- **Request DTO:** `{ focus?: "bugs" | "style" | "structure" }`.
- **Response DTO:** `{ summary: string; findings: { line: number; severity: "info"|"warn"|"error"; note: string }[] }`.
- **Authorization:** mentor assigned to the project.
- **Business Rules:** analysis is advisory; does not auto-post comments (mentor curates).
- **Integrations:** Anthropic Claude. **Priority:** Medium.

### F-5.3 — AI usage / quota status
- **Endpoints:** `GET /me/ai/usage` — 🔑.
- **Response DTO:** `{ planCode: PlanCode; used: number; limit: number | null; resetAt: string }`.
- **Priority:** Low.

---

# 6. Challenges & Hackathons

**Page/Component:** `PageChallenges.jsx` — difficulty filters, problem list, hackathon cards (join/remind), weekly leaderboard; daily challenge on dashboard.
**Module entities:** `challenges`, `challenge_attempts`, `hackathons`, `hackathon_participants`, `plan_quota`, `leaderboard_entries`.
**Module integrations:** Code Runner (reuse §4). **Real-time:** WS leaderboard/hackathon (optional). **Priority:** High.

### F-6.1 — List challenges (filter)
- **Endpoints:** `GET /challenges?difficulty=easy|medium|hard&language=&daily=&tag=&q=` — 🔓.
- **Response DTO:** `Page<Challenge>`:
  ```ts
  interface Challenge { id: string; title: string; difficulty: Difficulty; languageCode: string;
    xpReward: number; solvedCount: number; successRatePct: number; tag: string | null;
    isDaily: boolean; description: string | null; solved: boolean; }
  ```
- **Business Rules:** `solved` reflects caller (false anon). `successRatePct` = solved/attempts over window. Server-side filtering.
- **Priority:** High.

### F-6.2 — Daily challenge
- **Endpoints:** `GET /challenges/daily` — 🔓.
- **Response DTO:** `Challenge` (or `404` if none scheduled today).
- **Business Rules:** exactly one `isDaily` per UTC day. **Priority:** High.

### F-6.3 — Challenge detail
- **Endpoints:** `GET /challenges/{id}` — 🔓. **Response:** `Challenge` + `starterCode`, `tests[]` (names). **Priority:** High.

### F-6.4 — Submit challenge (quota-gated)
- **Endpoints:** `POST /challenges/{id}/submit` — 🔑.
- **Request DTO:** `{ sourceCode: string; languageCode: string }`.
- **Response DTO:** `{ submission: Submission; solved: boolean; xpAwarded: number; remainingToday: number | null }`.
- **Validation:** as §4.2.
- **Business Rules:** **Free plan = 3 challenge submissions/day** → 4th → `429 daily_challenge_limit_reached` with `RateLimit-*` headers; Pro/Team unlimited. XP awarded once per challenge on first solve. Reuses sandbox pipeline + WS stream (F-4.5).
- **Entities:** `challenge_attempts` (user, challenge, submission, solved, attempts), `plan_quota` (user, date, challenges_used).
- **Events:** `event: challenge.solved` → xp + possible badge ("خمسون تحدياً"). **Priority:** High.

### F-6.5 — List hackathons
- **Endpoints:** `GET /hackathons?status=live|scheduled|ended` — 🔓.
- **Response DTO:** `Page<Hackathon>`:
  ```ts
  interface Hackathon { id: string; title: string; sponsorName: string; sponsorEnterpriseId: string | null;
    prize: string; startsAt: string; endsAt: string; durationDays: number; participantsCount: number;
    status: SponsoredStatus; isLive: boolean; color: string; joinedByMe: boolean; }
  ```
- **Priority:** Medium.

### F-6.6 — Join hackathon
- **Endpoints:** `POST /hackathons/{id}/join` — 🔑.
- **Response DTO:** `{ participantId: string; hackathonId: string }`.
- **Business Rules:** only when `status=live` → else `409 hackathon_not_live`; duplicate → `409 already_joined`; increments `participantsCount`.
- **Entities:** `hackathon_participants` (unique). **Events:** `event: hackathon.joined`. **Priority:** Medium.

### F-6.7 — Remind me (scheduled hackathon)
- **Endpoints:** `POST /hackathons/{id}/remind` — 🔑. **Response:** `204`.
- **Business Rules:** schedules a notification at `startsAt`. **Events:** `event: hackathon.reminder_set`. **Real-time/Notif:** triggers `hackathon` notification on start. **Priority:** Low.

---

# 7. Community

**Page/Component:** `PageCommunity.jsx` — post feed, tag tabs (الكل/أسئلة/نقاشات/إنجازات), compose box, "منشور جديد", like/reply/share, "تم الحل", trending topics, active mentors (follow), post solved badge.
**Module entities:** `community_posts`, `post_replies`, `post_likes`, `topics`, `post_topics`, `mentor_follows`.
**Module integrations:** optional content moderation. **Real-time:** WS for new replies/likes (optional). **Priority:** High.

### F-7.1 — List posts (feed, cursor-paginated)
- **Endpoints:** `GET /community/posts?type=question|discussion|achievement&topic=&language=&sort=recent|top&cursor=&limit=` — 🔓.
- **Response DTO:** `Page<Post>`:
  ```ts
  interface Post { id: string; type: PostType; title: string; body: string; languageCode: string | null;
    authorId: string; authorName: string; authorHandle: string | null; authorRole: Role; authorInitials: string;
    likesCount: number; repliesCount: number; isSolved: boolean; isLikedByMe: boolean;
    topics: string[]; createdAt: string; }
  ```
- **Business Rules:** **cursor pagination** (feed grows live). `isLikedByMe` only when 🔑.
- **Priority:** High.

### F-7.2 — Create post
- **Endpoints:** `POST /community/posts` — 🔑.
- **Request DTO:** `{ type: PostType; languageCode?: string; title: string; body: string; topics?: string[] }`.
- **Validation:** `title` 5–140; `body` 1–10 000; `type` enum; `languageCode` valid.
- **Business Rules:** author = caller; mentor posts auto-badged via `authorRole`. Optional moderation queue.
- **Events:** `event: post.created`; updates `topics.postsCount`. **Integrations:** moderation (optional). **Priority:** High.

### F-7.3 — Post detail + replies
- **Endpoints:** `GET /community/posts/{id}` — 🔓; `GET /community/posts/{id}/replies?cursor=` — 🔓.
- **Response DTO:** `Post` + `Page<Reply>`:
  ```ts
  interface Reply { id: string; body: string; authorId: string; authorName: string; authorRole: Role;
    authorInitials: string; isAcceptedAnswer: boolean; likesCount: number; createdAt: string; }
  ```
- **Priority:** High.

### F-7.4 — Reply to post
- **Endpoints:** `POST /community/posts/{id}/replies` — 🔑. **Request:** `{ body: string }` (1–10 000).
- **Business Rules:** increments `repliesCount`. **Events:** `event: reply.created` → **notification to post author** ("ردّت على سؤالك"). **Priority:** High.

### F-7.5 — Like / unlike (toggle)
- **Endpoints:** `POST /community/posts/{id}/like` 🔑 · `DELETE /community/posts/{id}/like` 🔑.
- **Response DTO:** `{ liked: boolean; likesCount: number }`.
- **Business Rules:** one like per user (unique) → double → idempotent. **Real-time:** optional `ws:post.{id}.like`. **Priority:** Medium.

### F-7.6 — Mark solved / accept answer
- **Endpoints:** `POST /community/posts/{id}/solve` 🔑 `{ acceptedReplyId?: string }`.
- **Authorization:** post author or a mentor.
- **Business Rules:** sets `isSolved=true`, optional `isAcceptedAnswer` on a reply. **Events:** `event: post.solved`. **Priority:** Medium.

### F-7.7 — Share post
- **Endpoints:** `POST /community/posts/{id}/share` — 🔑 → `{ shareUrl: string }` (and bumps share metric). **Priority:** Low.

### F-7.8 — Trending topics
- **Endpoints:** `GET /community/topics/trending?limit=` — 🔓.
- **Response DTO:** `{ name: string; postsCount: number }[]` (flutter, javascript, python, مقابلات-عمل, مشاريع, مبتدئين).
- **Entities:** `topics`, `post_topics`. **Priority:** Medium.

### F-7.9 — Active mentors + follow
- **Endpoints:** `GET /community/mentors/active?limit=` 🔓 → `{ id, name, initials, answersCount, color }[]`; `POST /mentors/{id}/follow` 🔑 · `DELETE /mentors/{id}/follow` 🔑 → `{ following: boolean }`.
- **Entities:** `mentor_follows` (unique follower+mentor). **Events:** `event: mentor.followed`. **Priority:** Medium.

---

# 8. Notifications

**Page/Component:** `StudentApp.jsx → NotifPanel`, bell + unread dot + "٣ جديدة", topbar streak; admin infra "!" alert badge.
**Module entities:** `notifications`, `notification_preferences`, `push_tokens`.
**Module integrations:** Email, Web Push (optional). **Real-time:** **WS** (primary). **Priority:** High.

### F-8.1 — List notifications
- **Endpoints:** `GET /me/notifications?status=all|unread&cursor=` — 🔑.
- **Response DTO:** `Page<Notification>`:
  ```ts
  interface Notification { id: string; type: NotificationType; icon: string; text: string;
    color: string | null; isRead: boolean; linkUrl: string | null; createdAt: string; }
  ```
- **Priority:** High.

### F-8.2 — Unread count
- **Endpoints:** `GET /me/notifications/unread-count` — 🔑 → `{ count: number }`. **Priority:** High.

### F-8.3 — Mark read / mark all read
- **Endpoints:** `POST /me/notifications/{id}/read` 🔑 → `204`; `POST /me/notifications/read-all` 🔑 → `{ updated: number }`. **Priority:** High.

### F-8.4 — Real-time push (WebSocket)
- **Contract:** `WS /ws/v1/notifications` — 🔑. Server → client:
  ```ts
  { event: "notification"; data: Notification }
  { event: "unread_count"; count: number }
  { event: "presence"; userId: string; status: "online" | "offline" }   // powers "نشطة الآن"
  ```
- **Business Rules:** Notifications consume domain events from ALL modules (reply.created, lesson.passed→badge, review.submitted, hackathon start, billing, match). Persist + push. **Integrations:** email/push fan-out for offline users. **Priority:** High.

### F-8.5 — Preferences (optional)
- **Endpoints:** `GET/PUT /me/notification-preferences` 🔑 — per-type channel toggles (in_app/email/push).
- **Entities:** `notification_preferences`. **Priority:** Low.

---

# 9. Profile & Certificates

**Page/Component:** `PageProfile.jsx` — header stats, edit profile, certificates (view/download), skills bars, badges grid, contribution heatmap.
**Module entities:** `users`, `skills`, `badges`, `user_badges`, `certificates`, `activity_log`.
**Module integrations:** PDF generation, public certificate verification. **Real-time:** none. **Priority:** Medium-High.

### F-9.1 — Public profile by handle
- **Endpoints:** `GET /users/{handle}` — 🔓.
- **Response DTO:**
  ```ts
  interface PublicProfile { id: string; name: string; handle: string; initials: string;
    level: number; levelTitle: string; xp: number; globalRank: number | null; streakDays: number;
    challengesSolved: number; certificatesCount: number; isAvailableForHire: boolean;
    skills: { name: string; value: number }[]; badges: Badge[]; joinedAt: string; }
  interface Badge { id: string; name: string; icon: string; color: string; unlocked: boolean; unlockedAt: string | null; }
  ```
- **Business Rules:** respects profile visibility; `404` if handle unknown. **Priority:** Medium.

### F-9.2 — Edit profile
- **Endpoints:** `PATCH /me/profile` — 🔑.
- **Request DTO:** `{ name?: string; handle?: string; avatarUrl?: string; accentColor?: string; isAvailableForHire?: boolean }`.
- **Validation:** `handle` unique pattern; `accentColor` hex. **Events:** `event: profile.updated`. **Priority:** Medium.

### F-9.3 — Skills
- **Endpoints:** `GET /me/skills` 🔑 / `GET /users/{handle}/skills` 🔓 → `{ name: string; value: number }[]` (0–100).
- **Business Rules:** skill values derived from lesson/challenge performance per language (recompute job); also surfaced to enterprise talent cards. **Priority:** Medium.

### F-9.4 — Badges
- **Endpoints:** `GET /me/badges` 🔑 → `Badge[]` (locked dimmed). `GET /badges` 🔓 catalog.
- **Entities:** `badges` catalog, `user_badges` (unlocked_at). **Events:** consumes `*.passed`/`challenge.solved` to unlock. **Priority:** Medium.

### F-9.5 — Activity heatmap
- **Endpoints:** reuse `GET /me/activity?range=year` (§2.2) → 26×7 grid, "312 نشاطاً هذا العام". **Priority:** Medium.

### F-9.6 — Certificates list
- **Endpoints:** `GET /me/certificates` 🔑.
- **Response DTO:** `{ id; title; serialCode; issuedAt; pathTitle; color; pdfUrl }[]` (serial `NWH-YYYY-NNNN`). **Priority:** High.

### F-9.7 — Certificate download (PDF)
- **Endpoints:** `GET /certificates/{id}/download` — 🔑 (owner) → `application/pdf`. **Integrations:** PDF. **Priority:** Medium.

### F-9.8 — Certificate public verification
- **Endpoints:** `GET /certificates/verify?code=NWH-2026-0451` — 🔓.
- **Response DTO:** `{ valid: boolean; title?: string; holderName?: string; issuedAt?: string; pathTitle?: string }`.
- **Business Rules:** issued only on path completion (`event: certificate.issued`); revocable. **Priority:** Medium.

---

# 10. Mentor Portal

**Page/Component:** `mentor.jsx` (`MentorDashboard`, `MentorStudents`), `MentorReviews.jsx` — review queue, code viewer w/ line comments, quick rating (3 axes), approve/request-changes, schedule, questions inbox.
**Module entities:** `mentor_profiles`, `mentor_student_assignments`, `projects`, `project_files`, `project_reviews`, `review_comments`, `questions`, `question_answers`, `mentor_sessions`.
**Module integrations:** AI analysis (§5.2), messaging. **Real-time:** WS for new submissions/questions. **Priority:** High.

### F-10.1 — Mentor dashboard aggregate (BFF)
- **Page:** `MentorDashboard`.
- **Endpoints:** `GET /mentor/dashboard` — 👨‍🏫.
- **Response DTO:**
  ```ts
  interface MentorDashboard {
    stats: { activeStudents: number; pendingReviews: number; rating: number; reviewsThisMonth: number };
    pendingReviews: ReviewQueueItem[];
    strugglingStudents: StudentRosterItem[];
    todaySchedule: MentorSession[];
    pendingQuestions: MentorQuestion[];
  }
  ```
- **Authorization:** role mentor; data scoped to assigned students + own queue.
- **Business Rules:** `rating` = avg of received review ratings; `reviewsThisMonth` count; struggling = enrollment status struggling.
- **Relationships:** `mentor ↔ students` M:N via `mentor_student_assignments`. **Priority:** High.

### F-10.2 — Students roster (filter)
- **Page:** `MentorStudents` — filters الكل/متقدّمون/نشطون/متعثّرون.
- **Endpoints:** `GET /mentor/students?status=active|advanced|struggling&q=&cursor=` — 👨‍🏫.
- **Response DTO:** `Page<StudentRosterItem>`:
  ```ts
  interface StudentRosterItem { id: string; name: string; initials: string; languageCode: string;
    pathTitle: string; progressPct: number; lastActiveAt: string; status: EnrollmentStatus; color: string; }
  ```
- **Business Rules:** server-side filter (not client). `status` computed: `struggling` if low progress velocity / inactive ≥N days; `advanced` if ahead of cohort. **Priority:** High.

### F-10.3 — Message a student
- **Endpoints:** `POST /mentor/students/{id}/message` — 👨‍🏫 `{ body: string }`.
- **Authorization:** student must be assigned. **Events:** `event: mentor.messaged` → notification to student. **Integrations:** messaging. **Priority:** Medium.

### F-10.4 — Review queue
- **Endpoints:** `GET /mentor/reviews?status=pending|in_review|approved|changes_requested&cursor=` — 👨‍🏫.
- **Response DTO:** `Page<ReviewQueueItem>`:
  ```ts
  interface ReviewQueueItem { projectId: string; title: string; studentName: string; studentInitials: string;
    languageCode: string; complexity: Difficulty; filesCount: number; linesCount: number;
    submittedAt: string; status: ProjectStatus; }
  ```
- **Priority:** High.

### F-10.5 — Project detail (files + code)
- **Endpoints:** `GET /projects/{id}` — 👨‍🏫 (assigned) → project meta + `files: { filename, languageCode, content }[]` + existing `comments[]`.
- **Authorization:** assigned mentor → else `403 review_not_assigned`.
- **Entities:** `projects`, `project_files`. **Priority:** High.

### F-10.6 — Line comments
- **Endpoints:** `POST /projects/{id}/comments` — 👨‍🏫 `{ fileId?: string; lineNumber: number; text: string }`; `GET /projects/{id}/comments` — 👨‍🏫.
- **Response DTO:** `{ id; lineNumber; text; authorName; createdAt }`.
- **Validation:** `lineNumber` within file bounds; `text` non-empty.
- **Entities:** `review_comments`. **Priority:** High.

### F-10.7 — Submit review (ratings + decision)
- **Endpoints:** `POST /projects/{id}/review` — 👨‍🏫.
- **Request DTO:**
  ```ts
  { ratingStructure: number; ratingCodeQuality: number; ratingFunctionality: number;
    generalNote?: string; decision: ReviewDecision }   // approved | changes_requested
  ```
- **Response DTO:** `{ projectId; reviewId; decision; reviewedAt }`.
- **Validation:** each rating integer 1–5 (all required) → else `422 rating_out_of_range`; `decision` enum.
- **Authorization:** assigned mentor.
- **Business Rules:** sets `project.status` = approved/changes_requested; approval may grant student XP/badge. One active review per submission.
- **Events:** `event: review.submitted` → **notification to student** (review type). **Priority:** High.

### F-10.8 — Questions inbox + answer
- **Page:** dashboard "أسئلة بانتظار ردّك".
- **Endpoints:** `GET /mentor/questions?status=open|answered&cursor=` 👨‍🏫; `POST /questions/{id}/answer` 👨‍🏫 `{ body: string }`.
- **Response DTO (question):** `{ id; studentName; body; languageCode; votes; status; createdAt }`.
- **Business Rules:** answering sets `status=answered`. **Events:** `event: question.answered` → notification to asker. **Entities:** `questions`, `question_answers`. **Priority:** Medium.

### F-10.9 — Schedule / sessions
- **Page:** dashboard "جدول اليوم".
- **Endpoints:** `GET /mentor/schedule?date=` 👨‍🏫; `POST /mentor/sessions` 👨‍🏫; `PATCH /mentor/sessions/{id}` 👨‍🏫; `DELETE /mentor/sessions/{id}` 👨‍🏫.
- **DTO:** `MentorSession { id; type: SessionType; title; studentId?; studentName?; scheduledAt; durationMinutes; color; status }`.
- **Entities:** `mentor_sessions`. **Events:** `event: session.scheduled` → notification to student. **Priority:** Medium.

---

# 11. Enterprise Portal

**Page/Component:** `enterprise.jsx` (`EDashboard`, `ETalent`, `EChallenges`) — talent search/filter, talent cards (match %, skills, badges, certs), shortlist, sponsored challenges + create, hiring funnel.
**Module entities:** `enterprise_accounts`, `enterprise_members`, `shortlists`, `talent_match_scores`, `enterprise_challenges`, `talent_profile_views`.
**Module integrations:** matching engine. **Real-time:** none (optional new-match notif). **Priority:** High.

### F-11.1 — Enterprise dashboard aggregate (BFF)
- **Endpoints:** `GET /enterprise/dashboard` — 🏢.
- **Response DTO:**
  ```ts
  interface EnterpriseDashboard {
    stats: { talentInIncubator: number; matching: number; shortlist: number; activeChallenges: number };
    recommendedTalent: Talent[];
    sponsoredChallenges: SponsoredChallenge[];
    hiringFunnel: { stage: string; count: number; relativeWidthPct: number }[];
  }
  ```
- **Authorization:** role enterprise; scoped to caller's enterprise account.
- **Business Rules:** funnel monotonic decreasing (incubator→matching→shortlist→interviews→offers). `matching` = talent with match ≥ threshold vs enterprise criteria. **Priority:** High.

### F-11.2 — Talent search (paginated, filters)
- **Page:** `ETalent` — search box, skill pills (Flutter/React/Python/Node.js/متاح للعمل), advanced filters.
- **Endpoints:** `GET /enterprise/talent?q=&skill=&level=&available=&minMatch=&cursor=` — 🏢.
- **Response DTO:** `Page<Talent>`:
  ```ts
  interface Talent { id: string; name: string; handle: string; initials: string; title: string;
    level: number; levelTitle: string; xp: number; completionPct: number; matchPct: number;
    isAvailableForHire: boolean; color: string;
    skills: { name: string; value: number }[]; badgesCount: number; certificatesCount: number; }
  ```
- **Validation:** enum filters; `minMatch` 0–100.
- **Authorization:** `talent.search` permission.
- **Business Rules:** only learners with `isAvailableForHire=true` AND consent are returned. `matchPct` from matching engine vs enterprise criteria. Server-side filter + search (backed by search index, §14).
- **Events:** viewing a talent detail logs `event: talent.profile_viewed` (consent/audit). **Integrations:** matching engine, search. **Priority:** High.

### F-11.3 — Talent detail
- **Endpoints:** `GET /enterprise/talent/{id}` — 🏢 (`talent.contact`) → full `Talent` + contact info if available.
- **Business Rules:** writes `talent_profile_views` (who viewed whom — privacy/audit). **Priority:** Medium.

### F-11.4 — Shortlist add / remove / list
- **Page:** nav badge "٤٨".
- **Endpoints:** `POST /enterprise/shortlist` 🏢 `{ talentUserId: string; note?: string }`; `DELETE /enterprise/shortlist/{talentUserId}` 🏢; `GET /enterprise/shortlist?cursor=` 🏢.
- **Business Rules:** unique per enterprise+talent → `409 already_shortlisted`.
- **Entities:** `shortlists`. **Events:** `event: talent.shortlisted`. **Priority:** Medium.

### F-11.5 — Sponsored challenges (list + create)
- **Page:** `EChallenges` — cards + "تحدٍّ جديد".
- **Endpoints:** `GET /enterprise/challenges?cursor=` 🏢; `POST /enterprise/challenges` 🏢.
- **Create Request DTO:** `{ title: string; languageCode: string; description: string; prize: string; deadlineAt: string }`.
- **Response DTO:** `SponsoredChallenge { id; title; participantsCount; submissionsCount; deadlineAt; status; color }`.
- **Validation:** `deadlineAt` future; `challenges.sponsor` permission; `title` 5–120.
- **Business Rules:** new challenge `status=scheduled` until `startsAt`, then `live`. Surfaces in student hackathons/challenges.
- **Entities:** `enterprise_challenges`. **Events:** `event: sponsored_challenge.created`. **Priority:** Medium.

### F-11.6 — Hiring funnel
- **Endpoints:** `GET /enterprise/hiring-funnel` — 🏢 → `{ stage; count; relativeWidthPct }[]`. **Priority:** Low.

### F-11.7 — Seat / member management
- **Description:** Enterprise plan seat limit ("٥ مقاعد").
- **Endpoints:** `GET /enterprise/members` 🏢; `POST /enterprise/members/invite` 🏢 `{ email; seatRole }`; `DELETE /enterprise/members/{id}` 🏢.
- **Business Rules:** invites blocked beyond plan seats → `409 seat_limit_exceeded`.
- **Entities:** `enterprise_members`. **Integrations:** Email (invites). **Priority:** Medium.

---

# 12. Billing & Subscriptions

**Page/Component:** `PageStore.jsx` — plan cards (Free/Pro/Team), monthly/yearly toggle (-20%), upgrade buttons + success toast, standalone course cards + buy; sidebar upsell "الترقية · $15/شهر".
**Module entities:** `plans`, `plan_features`, `subscriptions`, `orders`, `payments`, `invoices`, `payment_webhook_events`.
**Module integrations:** **Stripe** (or local PSP), webhooks, idempotency. **Real-time:** none. **Priority:** Critical.

### F-12.1 — List plans
- **Endpoints:** `GET /plans?billing=monthly|yearly` — 🔓 (cacheable).
- **Response DTO:**
  ```ts
  interface Plan { code: PlanCode; name: string; tagline: string; priceCents: number; currency: string;
    billingCycle: BillingCycle; period: string; isPopular: boolean; isCurrent: boolean; features: string[]; }
  ```
- **Business Rules:** yearly = `round(monthly × 0.8)` (−20%). `isCurrent` only when 🔑. **Entities:** `plans`, `plan_features`. **Priority:** Critical.

### F-12.2 — Create / change subscription (checkout)
- **Endpoints:** `POST /billing/subscriptions` — 🔑 (`Idempotency-Key`).
- **Request DTO:** `{ planCode: PlanCode; billingCycle: BillingCycle; paymentMethodId?: string }`.
- **Response DTO:** `{ subscriptionId: string; status: SubscriptionStatus; clientSecret?: string; checkoutUrl?: string }`.
- **Validation:** valid plan; cannot resubscribe to current → `409 cannot_purchase_current_plan`.
- **Business Rules:** initiate payment via Stripe (return `clientSecret`/`checkoutUrl`); subscription becomes `active` only after webhook confirmation; proration on upgrade. On activation unlock plan features (all paths, unlimited challenges, AI tutor, certificates, ad-free).
- **Events:** `event: subscription.activated` (from webhook) → notification ("تمت ترقيتك إلى باقة …") + content unlock. **Integrations:** Stripe. **Priority:** Critical.

### F-12.3 — Current subscription
- **Endpoints:** `GET /me/subscription` — 🔑 → `{ planCode; status; billingCycle; renewsAt; cancelAtPeriodEnd }`. **Priority:** High.

### F-12.4 — Cancel subscription
- **Endpoints:** `POST /billing/subscriptions/cancel` — 🔑 `{ atPeriodEnd?: boolean }` → updated subscription.
- **Business Rules:** default cancel at period end; downgrade to free on expiry. **Events:** `event: subscription.canceled`. **Priority:** High.

### F-12.5 — Standalone courses (store) + purchase
- **Page:** "كورسات منفصلة" cards.
- **Endpoints:** `GET /store/courses?cursor=` 🔓; `POST /billing/orders` 🔑 (`Idempotency-Key`) `{ courseId: string; paymentMethodId?: string }`.
- **Course DTO:** `{ id; title; languageCode; priceCents; oldPriceCents?; currency; rating; hours; color; badge }`.
- **Order Response:** `{ orderId; status: OrderStatus; clientSecret?; checkoutUrl? }`.
- **Business Rules:** one-time purchase; grants course access on `paid`. **Events:** `event: order.paid` → unlock course + receipt email. **Integrations:** Stripe, Email. **Priority:** High.

### F-12.6 — Orders / invoices history
- **Endpoints:** `GET /me/orders?cursor=` 🔑; `GET /billing/invoices/{id}.pdf` 🔑. **Entities:** `orders`, `invoices`. **Priority:** Medium.

### F-12.7 — Payment provider webhook
- **Endpoints:** `POST /billing/webhooks/stripe` — 🔓 (signature-verified, NOT bearer).
- **Business Rules:** verify signature; idempotent on event id (`payment_webhook_events`); transitions subscriptions/orders to active/paid/failed/refunded; emits domain events. **Integrations:** Stripe. **Priority:** Critical.

---

# 13. Admin Portal

**Page/Component:** `admin.jsx` (`ADashboard`, `AContent`, `AInfra`) + `users` nav — KPIs, revenue chart, plan split, recent signups, service health, content table + "مسار جديد", infra monitor, export report.
**Module entities:** all content tables + `users`, `kpi_snapshots`, `revenue_monthly`, `plan_distribution`, `services`, `infra_metrics`, `audit_log`, `report_exports`.
**Module integrations:** monitoring (Prometheus), analytics warehouse, report export. **Real-time:** **WS** metrics. **Priority:** High.

### F-13.1 — Admin dashboard aggregate (BFF)
- **Endpoints:** `GET /admin/dashboard` — 🛡️ (`analytics.read`).
- **Response DTO:**
  ```ts
  interface AdminDashboard {
    kpis: { mrrCents: number; mrrDeltaPct: number; totalUsers: number; usersDelta: number;
            dau: number; dauDeltaPct: number; churnPct: number; churnDeltaPct: number };
    revenueGrowthPct: number;
    revenueMonthly: { year: number; month: number; mrrCents: number }[];   // last 12
    planSplit: { planCode: PlanCode; name: string; count: number; pct: number }[];
    recentSignups: { id; name; email; planCode; role; joinedAt }[];
    serviceHealth: ServiceHealth[];
  }
  interface ServiceHealth { name: string; status: ServiceStatus; uptimePct: number; latencyMs: number; loadPct: number; }
  ```
- **Business Rules:** read from `kpi_snapshots`/materialized views, not live aggregation. **Priority:** High.

### F-13.2 — Export report
- **Endpoints:** `POST /admin/reports/export` — 🛡️ (`reports.export`) `{ type; range; format: "pdf"|"csv" }` → `{ exportId }`; `GET /admin/reports/{exportId}` → status + `downloadUrl`.
- **Business Rules:** async generation. **Entities:** `report_exports`. **Integrations:** export service. **Priority:** Medium.

### F-13.3 — Content management (paths/courses/modules/lessons CRUD)
- **Page:** `AContent` table + "مسار جديد".
- **Endpoints:**
  | Method | Route | Notes |
  |---|---|---|
  | `GET` | `/admin/paths?status=&cursor=` | incl. drafts |
  | `POST` | `/admin/paths` | create draft |
  | `PATCH` | `/admin/paths/{id}` | edit |
  | `POST` | `/admin/paths/{id}/publish` | draft→published |
  | `POST` | `/admin/paths/{id}/courses` · `PATCH/DELETE …/{courseId}` | courses |
  | `POST` | `/admin/courses/{id}/modules` · `…/lessons` (+PATCH/DELETE) | modules & lessons |
  | `POST` | `/admin/lessons/{id}/tests` | manage test cases |
- **Create Path DTO:** `{ title; languageCode; level; blurb; estimatedHours; color; tags: string[] }`.
- **Validation:** title/language/level required; cannot publish without ≥1 module/lesson; rating is read-only (computed).
- **Authorization:** `content.manage` / `paths.publish`.
- **Business Rules:** drafts hidden from learners; publishing emits `event: content.published`. **Audit:** all writes → `audit_log`. **Priority:** High.

### F-13.4 — Users management
- **Page:** `users` nav.
- **Endpoints:** `GET /admin/users?q=&role=&status=&plan=&page=` 🛡️ (`users.read`); `GET /admin/users/{id}` 🛡️; `PATCH /admin/users/{id}` 🛡️ (`users.manage`) `{ status?; planCode?; role? }`.
- **Business Rules:** suspending bumps `token_version` → immediate session kill (ties to §1 revocation). All changes audited. **Events:** `event: user.suspended` / `user.role_changed`. **Priority:** High.

### F-13.5 — Infrastructure monitoring
- **Page:** `AInfra` — gauges (CPU/RAM/RPS/containers) + microservices table.
- **Endpoints:** `GET /admin/infra/metrics` 🛡️ (`infra.read`) → `{ cpu; ram; rps; containers: {active,total} }`; `GET /admin/services` 🛡️ → `ServiceHealth[]`.
- **Business Rules:** `status=slow` when latency>threshold or load>80% → raises infra "!" nav badge + `system` notification to admins.
- **Integrations:** Prometheus/monitoring. **Priority:** Medium.

### F-13.6 — Real-time metrics (WebSocket)
- **Contract:** `WS /ws/v1/admin/metrics` — 🛡️. Server → client: `{ event: "infra"; data: InfraMetrics }`, `{ event: "service"; data: ServiceHealth }` (live latency/load updates). **Priority:** Medium.

---

# 14. Search

**Page/Component:** topbar global search (⌘K) in both apps, `ETalent` search, `MentorStudents`/`PageCommunity` filters.
**Module entities:** search index (OpenSearch/Elasticsearch) over `learning_paths`, `challenges`, `community_posts`, `users`.
**Module integrations:** OpenSearch/Elasticsearch. **Real-time:** none. **Priority:** Medium.

### F-14.1 — Global search (cross-entity)
- **Endpoints:** `GET /search?q=&types=paths,challenges,posts,users&limit=` — 🔑 (results filtered by role/visibility).
- **Response DTO:**
  ```ts
  interface SearchResults {
    paths: PathListItem[]; challenges: Challenge[]; posts: Post[]; users: { id; name; handle; initials }[];
    tookMs: number;
  }
  ```
- **Business Rules:** Arabic + English analyzers; RTL-aware; respects published/visibility/role scoping (e.g. enterprise can't search beyond consented talent here). **Priority:** Medium.

### F-14.2 — Scoped search / autocomplete
- **Endpoints:** `GET /search/suggest?q=&type=` — 🔑 → `{ suggestions: string[] }`. Backs talent/community/roster typeaheads. **Priority:** Low.

---

# 15. Reporting & Analytics

**Page/Component:** Admin "تصدير تقرير", dashboards, Team plan "تقارير أداء الفريق", mentor/enterprise stats.
**Module entities:** materialized views + `kpi_snapshots`, `revenue_monthly`, `plan_distribution`, `report_exports`, analytics events.
**Module integrations:** analytics warehouse, export service. **Real-time:** none. **Priority:** Medium.

### F-15.1 — Platform report (admin)
- **Endpoints:** `POST /admin/reports/export` (see F-13.2) — types: `platform`, `financial`, `content_performance`, `mentor_activity`, `enterprise_funnel`, `learner_progress`, `leaderboard`, `infra_sla`.
- **Business Rules:** each report has defined columns (see §15.5). `reports.export` permission. **Priority:** Medium.

### F-15.2 — Content performance report
- **Endpoints:** `GET /admin/reports/content-performance?range=` 🛡️ → per path: courses, learners, rating, completion, status. **Priority:** Medium.

### F-15.3 — Team performance report (Team plan)
- **Description:** "لوحة تحكم للمدرب · تقارير أداء الفريق" — for Team subscribers/coaches.
- **Endpoints:** `GET /teams/{teamId}/reports/performance?range=` — 🔑 (team owner/coach) → per-member progress, completion, activity, certs.
- **Authorization:** Team plan + coach role on team. **Priority:** Medium.

### F-15.4 — Mentor & enterprise reports
- **Endpoints:** `GET /mentor/reports/activity?range=` 👨‍🏫 (reviews/mo, avg rating, advanced vs struggling); `GET /enterprise/reports/funnel?range=` 🏢 (conversion, sponsored participation, shortlist analytics). **Priority:** Low.

### §15.5 Dashboard calculation reference (for analytics implementers)
| Metric | Formula |
|---|---|
| MRR growth | `(lastMonthMrr − firstMonthMrr) / firstMonthMrr` (or MoM) |
| Percentile ahead | `1 − rank/totalActiveLearners` |
| Level ring % | `(xp − levelFloor) / (xpToNext − levelFloor)` |
| Path progress | `lessonsDone / lessonsTotal` |
| Module progress | `module.doneCount / module.lessonsCount` |
| Challenge success rate | `solved / attempts` (rolling window) |
| Funnel conversion | `stage[i].count / stage[i−1].count` |
| Service status=slow | `latency > threshold OR load > 80%` |
| Heatmap intensity | bucket daily `activity_log.events` → 0–4 |

---

# Appendix A — Consolidated database schema (entities & relationships)

> Conventions: every table has `id uuid PK`, `created_at`, `updated_at`; editable content has `deleted_at` (soft delete). Money = integer cents. FKs indexed.

**Identity & access:** `users`, `roles`, `permissions`, `role_permissions`, `refresh_tokens`(family_id, replaced_by, revoked_at), `oauth_accounts`, `password_resets`, `email_verifications`, `audit_log`.

**Learning:** `languages`(ref), `learning_paths`, `path_tags`, `courses`, `modules`, `lessons`, `lesson_tests`, `enrollments`(uniq user+path), `lesson_progress`(uniq user+lesson).

**Assessment:** `code_submissions`, `submission_test_results`, `challenges`, `challenge_attempts`, `plan_quota`(user+date).

**Gamification:** `xp_ledger`, `streaks`, `levels`(ref), `badges`, `user_badges`, `skills`, `activity_log`, `leaderboard_entries`(materialized), `certificates`.

**Community:** `community_posts`, `post_replies`, `post_likes`, `topics`, `post_topics`, `mentor_follows`, `questions`, `question_answers`.

**Mentorship:** `mentor_profiles`, `mentor_student_assignments`(M:N), `projects`, `project_files`, `project_reviews`, `review_comments`, `mentor_sessions`.

**Hackathons:** `hackathons`, `hackathon_participants`(uniq).

**Enterprise:** `enterprise_accounts`, `enterprise_members`, `shortlists`(uniq), `talent_match_scores`, `talent_profile_views`, `enterprise_challenges`.

**Billing:** `plans`, `plan_features`, `subscriptions`, `orders`, `payments`, `invoices`, `payment_webhook_events`(uniq provider_event_id).

**Notifications:** `notifications`, `notification_preferences`, `push_tokens`.

**Admin/analytics:** `kpi_snapshots`, `revenue_monthly`, `plan_distribution`, `services`, `infra_metrics`, `report_exports`.

**AI:** `ai_sessions`, `ai_messages`, `ai_usage`.

**Key relationships (ERD summary):**
- `users 1—N enrollments N—1 learning_paths`; `learning_paths 1—N modules 1—N lessons 1—N lesson_tests`.
- `users 1—N lesson_progress N—1 lessons`; `users 1—N code_submissions`; `code_submissions 1—N submission_test_results`.
- `mentor_profiles N—M users (students)` via `mentor_student_assignments`; `projects N—1 users(student)`, `projects N—1 users(mentor)`, `projects 1—N project_files / review_comments`, `projects 1—1 project_reviews`.
- `enterprise_accounts 1—N enterprise_members N—1 users`; `enterprise_accounts 1—N shortlists N—1 users(talent)`; `enterprise_accounts 1—N enterprise_challenges`.
- `users 1—1 subscriptions N—1 plans`; `users 1—N orders N—1 courses`.
- `community_posts 1—N post_replies`, `N—M topics` via `post_topics`, `1—N post_likes`.
- `users 1—N notifications`, `1—N user_badges N—1 badges`, `1—N certificates N—1 learning_paths`.

# Appendix B — Module / backend architecture

**Style:** modular monolith, bounded contexts as independently-deployable-ready modules; shared kernel for cross-cutting (auth, errors, eventing). Each module owns its tables and exposes a public interface; cross-module calls go through interfaces or the event bus — never direct table access.

```
Identity ── Learning ── Assessment ── Gamification
   │           │             │             │
   └────────── Event Bus (outbox) ─────────┘
   │           │             │             │
Community   Mentorship    Challenges    Notifications
   │           │             │             │
 Talent     Billing        Search       Analytics/Admin
```

**Suggested backend folder structure (per module, framework-agnostic; ASP.NET Core / NestJS both map cleanly):**
```
src/
  BuildingBlocks/            # shared kernel
    Auth/                    # jwt, refresh rotation, permission resolver
    Errors/                  # ProblemDetails + error code catalog
    Eventing/                # outbox, bus, integration events
    Pagination/  Realtime/   # cursor envelope; WS/SSE gateway
  Modules/
    Identity/                # Api/ Application/ Domain/ Infrastructure/
    Learning/
    Assessment/              # + SandboxRunner client, Grading client
    Gamification/
    Community/
    Mentorship/
    Challenges/
    Notifications/           # WS hub + email/push fan-out
    Talent/                  # enterprise + matching engine client
    Billing/                 # Stripe client + webhook handler
    Search/                  # OpenSearch indexer + query
    Analytics/               # read-models, report export
  Host/                      # composition root, /api/v1 routing, /ws/v1, swagger
```
Each module folder: `Api/` (controllers/DTOs), `Application/` (use-cases/handlers/validators), `Domain/` (entities/rules/events), `Infrastructure/` (EF/ORM, external clients, repositories).

# Appendix C — Authentication flow (sequence)

```
register/login ─► AuthResult{ accessToken(15m), user } + Set-Cookie refresh(30d, httpOnly,Secure,SameSite=strict)
every request  ─► Authorization: Bearer <access>;  server resolves permissions live (token carries role + tv only)
access expired ─► POST /auth/refresh (cookie) ─► new access + ROTATED refresh; old refresh invalidated
reuse detected ─► revoke whole family ─► 401 refresh_reuse_detected ─► client must re-login
logout         ─► revoke family + clear cookie
admin suspend  ─► bump users.token_version (tv) ─► all existing access tokens rejected on next call
```

# Appendix D — WebSocket / SSE contracts (consolidated)

| Channel | Type | Auth | Direction | Messages |
|---|---|---|---|---|
| `/ws/v1/submissions/{id}` | WS | owner | S→C | `status`, `test_result`, `completed` |
| `/ws/v1/notifications` | WS | user | S→C | `notification`, `unread_count`, `presence` |
| `/ws/v1/leaderboard/{period}` | WS | user | S→C | `rank_update` (optional) |
| `/ws/v1/admin/metrics` | WS | admin | S→C | `infra`, `service` |
| `POST /api/v1/ai/tutor` | SSE | user (Pro) | S→C | `token`, `done` |
| `POST /api/v1/projects/{id}/ai-analyze` | SSE | mentor | S→C | `token`, `done` |

Auth for WS: pass access token via `Sec-WebSocket-Protocol` or `?access_token=`; server validates on upgrade and on `tv`.

# Appendix E — TypeScript client structure for React

```
src/api/
  generated/            # openapi-typescript output from /api/v1/openapi.json — SOURCE OF TRUTH
    schema.d.ts
  client.ts             # fetch wrapper: base URL, bearer, problem+json parsing,
                        #   401→silent refresh (single-flight)→retry, X-Correlation-Id
  realtime.ts           # WS/SSE helpers (reconnect, backoff, auth)
  queryKeys.ts          # stable TanStack Query keys per module
  modules/
    auth.ts  paths.ts  lessons.ts  challenges.ts  community.ts
    notifications.ts  profile.ts  mentor.ts  enterprise.ts  billing.ts  admin.ts  search.ts
  hooks/                # useDashboard(), usePaths(), useSubmissionStream(id), useNotifications()...
```
- Generate types: `npx openapi-typescript http://localhost:5197/api/v1/openapi.json -o src/api/generated/schema.d.ts`.
- Wrap every endpoint in a **TanStack Query** hook (cache, retries, dedupe, optimistic for like/enroll).
- Error handling: read `problem.code` (never `detail`) → map to UX; `429` codes drive quota banners.
- Realtime: `useSubmissionStream` subscribes to `/ws/v1/submissions/{id}` and falls back to `GET /submissions/{id}` polling.

# Appendix F — Frontend → backend coverage matrix (no feature left unmapped)

| Frontend feature | Module · Feature ID |
|---|---|
| Logout / role-gated nav / avatar | 1 · F-1.4/F-1.5 |
| Student dashboard, streak, weekly bars, leaderboard peek | 2 · F-2.1/2.2/2.3 |
| Paths list + filters / detail / enroll / module lock / syllabus | 3 · F-3.1–3.5 |
| Code editor, run, submit, tests, console sandbox | 4 · F-4.1–4.6 |
| AI tutor stepped hints, ask-AI, mentor AI analysis | 5 · F-5.1–5.3 |
| Challenges list/filter, daily, submit (3/day free), hackathons join/remind, leaderboard | 6 · F-6.1–6.7 |
| Community feed/tabs, post, reply, like, solve, share, topics, follow mentor | 7 · F-7.1–7.9 |
| Notification panel, unread dot, real-time, presence | 8 · F-8.1–8.5 |
| Profile stats/edit, skills, badges, heatmap, certificates view/download/verify | 9 · F-9.1–9.8 |
| Mentor dashboard, roster filters, message, reviews, line comments, ratings, questions, schedule | 10 · F-10.1–10.9 |
| Enterprise dashboard, talent search/filter, shortlist, sponsored challenge create, funnel, seats | 11 · F-11.1–11.7 |
| Store plans, monthly/yearly, upgrade, buy course, orders, webhooks | 12 · F-12.1–12.7 |
| Admin KPIs/revenue/plan split/signups/health, export, content CRUD, users, infra, live metrics | 13 · F-13.1–13.6 |
| Global ⌘K search, talent/roster/community typeaheads | 14 · F-14.1–14.2 |
| Report export, content/team/mentor/enterprise reports, dashboard calc reference | 15 · F-15.1–15.5 |

**End of document.**
