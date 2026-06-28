# Nawah — Backend Requirements (what the frontend needs)

**Purpose:** the exact contract the **current** React frontend depends on. This is generated from the
implemented client layer — the **source of truth is `nawah-dashboard/src/api/`** (`modules/*.ts` for
routes, `types.ts` for every DTO). If anything here is ambiguous, `types.ts` wins.

**Legend:** 🔓 anonymous · 🔑 authenticated · 👨‍🏫 role `mentor` · 🏢 role `enterprise` · 🛡️ role `admin/super_admin`.
Permission keys (resolved from `/me`) are noted as `[perm]`.

---

## 0. Conventions (normative — apply to every endpoint)

### 0.1 Transport
- Base origin (dev): `http://localhost:5197`. All routes prefixed **`/api/v1`**. WS base **`/ws/v1`**.
- JSON in/out, **camelCase** field names. Bodies require `Content-Type: application/json` (except multipart upload).

### 0.2 CORS (CRITICAL — the frontend sends credentials)
The client sends `credentials: "include"` on **every** request (needed for the refresh cookie). Therefore the API **must**:
- `Access-Control-Allow-Origin: http://localhost:5173` (the exact origin — **never `*`**)
- `Access-Control-Allow-Credentials: true`
- Allow methods `GET,POST,PATCH,PUT,DELETE,OPTIONS`, allow headers `Authorization, Content-Type, X-Correlation-Id, Idempotency-Key`
- Answer `OPTIONS` preflight with `204`.

ASP.NET Core: `AddCors(p => p.WithOrigins("http://localhost:5173").AllowAnyHeader().AllowAnyMethod().AllowCredentials())` + `app.UseCors(...)` before auth.

### 0.3 Auth flow
- `register`/`login` → `{ user, accessToken, expiresAt, tokenType:"bearer" }` **and** `Set-Cookie nawah_refresh` (httpOnly, Secure, SameSite=strict; non-Secure allowed in dev over http).
- Access token (~15 min) sent as `Authorization: Bearer <token>` on protected calls.
- On `401`, the client calls `POST /auth/refresh` **once** (cookie) → `{ accessToken, expiresAt, tokenType }`, rotates the cookie, retries the original request. Reuse of a rotated refresh token → `401 refresh_reuse_detected` (revoke family).
- Suspending a user must invalidate their tokens immediately (token-version bump) — JWT carries `role` + token-version only; **permissions are resolved server-side** and returned by `GET /me`.

### 0.4 Enums — lowercase `snake_case`, identical in requests and responses
`role`: `student mentor enterprise admin super_admin` · `user.status`: `active inactive suspended` ·
`level`: `beginner intermediate advanced` · `lesson.type`: `video code` · `lesson.status`: `not_started in_progress done` ·
`submission.status`: `queued running passed failed error` · `difficulty`: `easy medium hard` ·
`project.complexity`: `easy medium advanced` · `post.type`: `question discussion achievement` ·
`project.status` / `content.status`: `pending in_review approved changes_requested` **and** authoring `draft pending_approval published` ·
`review.decision`: `approved changes_requested` · `enrollment.status`: `active advanced struggling` ·
`session.type`: `mentoring project_review group` · `service.status`: `operational slow down` · `trend`: `up down flat` ·
`billing_cycle`: `monthly yearly` · `subscription.status`: `active canceled past_due incomplete` ·
`order.status`: `pending paid refunded failed` · `plan_code`: `free pro team enterprise` · `course.badge`: `none best_seller new` ·
`notification.type`: `streak badge reply review hackathon billing system match`.

### 0.5 Error model (RFC 7807 + machine `code`)
`application/problem+json`, always with a stable `code` the client branches on:
```json
{ "type":"…", "title":"…", "status":429, "code":"daily_challenge_limit_reached",
  "detail":"<localized>", "traceId":"…", "errors": { "email": ["…"] } }
```
`errors` (camelCase field → messages) only on **422**. Codes used by the client: `validation_failed, unauthorized,
forbidden, not_found, conflict, email_taken, handle_taken, invalid_credentials, account_suspended, token_revoked,
token_expired, refresh_reuse_detected, already_enrolled, not_enrolled, daily_challenge_limit_reached,
plan_feature_locked, ai_quota_exceeded, already_shortlisted, seat_limit_exceeded, hackathon_not_live, already_joined,
review_not_assigned, cannot_purchase_current_plan, invalid_signature, internal_error`. Network failure → client
synthesizes `network_error`.

### 0.6 Pagination (cursor envelope)
Paginated lists return:
```json
{ "items":[…], "pageInfo": { "cursor":null, "nextCursor":"…|null", "hasNext":true,
  "page":null, "pageSize":null, "totalCount":null, "totalPages":null } }
```
Query: `?cursor=&limit=` (admin tables use `?page=&pageSize=` and fill the offset fields). **Cursor lists:**
`me/orders, me/notifications, community/posts, community/posts/{id}/replies, leaderboard, enterprise/talent,
store/courses, mentor/students, mentor/questions`. **Bare arrays (bounded):** `paths, challenges, hackathons,
badges, topics/trending, mentors/active, mentor/reviews, enterprise/challenges|shortlist|members, services, plans,
content/paths/mine, admin/paths`. **Offset:** `admin/users`. Single resources return the object bare.

### 0.7 Headers
- `X-Correlation-Id` accepted/echoed on all.
- `Idempotency-Key` on `POST /billing/subscriptions` and `POST /billing/orders` (replay → same response).
- `RateLimit-Limit/Remaining/Reset` on `POST /challenges/{id}/submit` for free-plan callers (and on the `429`).

---

## 1. Auth & identity

| Method | Route | Auth | Request | Response |
|---|---|---|---|---|
| POST | `/auth/register` | 🔓 | `{name,email,password,handle?}` | `AuthResult` · err `email_taken,handle_taken,422` |
| POST | `/auth/login` | 🔓 | `{email,password}` | `AuthResult` · err `invalid_credentials,account_suspended` |
| POST | `/auth/refresh` | 🔓 (cookie) | — | `{accessToken,expiresAt,tokenType}` · err `token_revoked,token_expired,refresh_reuse_detected` |
| POST | `/auth/logout` | 🔑 | — | `204` (revoke family + clear cookie) |
| GET | `/auth/oauth/{provider}/start` · `/callback` | 🔓 | `provider=google\|github` | 302 / `AuthResult` |
| POST | `/auth/verify/request` · `/auth/verify/confirm` | 🔑 / 🔓 | `{token}` | `204` |
| POST | `/auth/password/forgot` · `/auth/password/reset` | 🔓 | `{email}` / `{token,password}` | `200` / `204` |
| GET | `/me` | 🔑 | — | `{ user: User, permissions: string[] }` |

---

## 2. Student — self (`/me/*`)

| Method | Route | Request | Response |
|---|---|---|---|
| GET | `/me/dashboard` | — | `StudentDashboard` |
| GET | `/me/activity?range=week\|year` | — | `ActivityResponse` |
| GET | `/me/skills` | — | `Skill[]` |
| GET | `/me/badges` | — | `Badge[]` |
| GET | `/me/certificates` | — | `Certificate[]` |
| GET | `/me/subscription` | — | `SubscriptionInfo` |
| GET | `/me/orders?cursor=` | — | `Page<Order>` |
| GET | `/me/sessions` · POST `/me/sessions/revoke-all` | — | `Session[]` · `{revoked}` |
| PATCH | `/me/profile` | `{name?,handle?,avatarUrl?,accentColor?,isAvailableForHire?}` | `User` · err `handle_taken` |
| GET | `/me/notifications?status=all\|unread&cursor=` | — | `Page<Notification>` |
| GET | `/me/notifications/unread-count` | — | `{count}` |
| POST | `/me/notifications/{id}/read` · `/me/notifications/read-all` | — | `204` · `{updated}` |

All 🔑.

---

## 3. Public profile & certificates

| Method | Route | Auth | Response |
|---|---|---|---|
| GET | `/users/{handle}` | 🔓 | `PublicProfile` · `404` if unknown |
| GET | `/users/{handle}/skills` | 🔓 | `Skill[]` |
| GET | `/badges` | 🔓 | `Badge[]` (catalog) |
| GET | `/certificates/{id}/download` | 🔑 (owner) | `application/pdf` |
| GET | `/certificates/verify?code=NWH-…` | 🔓 | `CertificateVerification` |

---

## 4. Learning paths, lessons, sandbox

| Method | Route | Auth | Request | Response |
|---|---|---|---|---|
| GET | `/paths?filter=enrolled&level=` | 🔓 | — | `PathListItem[]` |
| GET | `/paths/{slug}` | 🔓 | — | `PathDetail` (per-user state when 🔑) |
| POST | `/paths/{slug}/enroll` | 🔑 | — | `EnrollmentResult` · err `already_enrolled,plan_feature_locked` |
| GET | `/lessons/{id}` | 🔑 | — | `Lesson` · err `not_enrolled` |
| POST | `/lessons/{id}/run` | 🔑 | `{sourceCode,languageCode}` | **202** `{submissionId,status:"queued"}` |
| POST | `/lessons/{id}/submit` | 🔑 | `{sourceCode,languageCode}` | `LessonSubmitResult` |
| GET | `/submissions/{id}` | 🔑 (owner) | — | `Submission` |

**Sandbox stream:** `WS /ws/v1/submissions/{id}?access_token=<jwt>` (owner). Server→client frames:
`{event:"status",status}`, `{event:"test_result",name,ok,index,total}`, `{event:"completed",passed,xpAwarded,status}` (then close).

---

## 5. Challenges, leaderboard, hackathons

| Method | Route | Auth | Request | Response |
|---|---|---|---|---|
| GET | `/challenges?difficulty=&languageCode=&daily=` | 🔓 | — | `Challenge[]` |
| GET | `/challenges/daily` | 🔓 | — | `Challenge` |
| GET | `/challenges/{id}` | 🔓 | — | `Challenge` **+ `starterCode` + `tests[]`** (see Gaps #5) |
| POST | `/challenges/{id}/submit` | 🔑 | `{sourceCode,languageCode}` | `ChallengeSubmitResult` · `429 daily_challenge_limit_reached` (free >3/day) |
| GET | `/leaderboard?period=weekly\|all_time&around=me&cursor=` | 🔑 | — | `Page<LeaderboardRow>` |
| GET | `/hackathons?status=scheduled\|live\|ended` | 🔓 | — | `Hackathon[]` |
| POST | `/hackathons/{id}/join` | 🔑 | — | `JoinHackathonResult` · err `hackathon_not_live,already_joined` |
| POST | `/hackathons/{id}/remind` | 🔑 | — | `204` |

---

## 6. Community

| Method | Route | Auth | Request | Response |
|---|---|---|---|---|
| GET | `/community/posts?type=&sort=recent\|top&cursor=&limit=` | 🔓 | — | `Page<Post>` |
| POST | `/community/posts` | 🔑 | `{type,languageCode?,title,body,topics?}` | `Post` |
| GET | `/community/posts/{id}` | 🔓 | — | `Post` |
| GET | `/community/posts/{id}/replies?cursor=` | 🔓 | — | `Page<Reply>` |
| POST | `/community/posts/{id}/replies` | 🔑 | `{body}` | `Reply` (notify author) |
| POST·DELETE | `/community/posts/{id}/like` | 🔑 | — | `LikeToggle` |
| POST | `/community/posts/{id}/solve` | 🔑 (author/mentor) | `{acceptedReplyId?}` | `Post` |
| POST | `/community/posts/{id}/share` | 🔑 | — | `{shareUrl}` |
| GET | `/community/topics/trending?limit=` | 🔓 | — | `TrendingTopic[]` |
| GET | `/community/mentors/active?limit=` | 🔓 | — | `ActiveMentor[]` |
| POST·DELETE | `/mentors/{id}/follow` | 🔑 | — | `FollowToggle` |

---

## 7. Mentor 👨‍🏫

| Method | Route | Request | Response |
|---|---|---|---|
| GET | `/mentor/dashboard` | — | `MentorDashboard` |
| GET | `/mentor/students?status=&q=&cursor=` | — | `Page<StudentRosterItem>` |
| POST | `/mentor/students/{id}/message` | `{body}` | `{sent}` (notify student) |
| GET | `/mentor/reviews?status=pending\|…` | — | `ReviewQueueItem[]` |
| GET | `/projects/{id}` | — | `ProjectDetail` (files+comments) · err `review_not_assigned` |
| POST | `/projects/{id}/review` | `{ratingStructure,ratingCodeQuality,ratingFunctionality,generalNote?,decision}` | `ReviewResult` (ratings 1–5) |
| GET·POST | `/projects/{id}/comments` | `{fileId?,lineNumber,text}` | `ReviewComment[]` · `ReviewComment` |
| POST | `/projects/{id}/ai-analyze` | `{focus?}` | `AiAnalysis` (see AI) |
| GET | `/mentor/questions?status=open\|answered&cursor=` | — | `Page<MentorQuestion>` |
| POST | `/questions/{id}/answer` | `{body}` | `{answered}` (notify asker) |
| GET·POST | `/mentor/schedule?date=` · `/mentor/sessions` | `{type,title,studentId?,scheduledAt,durationMinutes}` | `MentorSession[]` · `MentorSession` |

---

## 8. Enterprise 🏢 + Teams

| Method | Route | Request | Response |
|---|---|---|---|
| GET | `/enterprise/dashboard` | — | `EnterpriseDashboard` |
| GET | `/enterprise/talent?q=&skill=&cursor=` | — | `Page<Talent>` (consented only) |
| GET | `/enterprise/talent/{id}` | — | `Talent` (access audited) |
| GET·POST | `/enterprise/shortlist` · `…` | `{talentUserId,note?}` | `ShortlistItem[]` · `ShortlistResult` · err `already_shortlisted` |
| DELETE | `/enterprise/shortlist/{talentUserId}` | — | `204` |
| GET·POST | `/enterprise/challenges` | `{title,languageCode?,description,prize?,deadlineAt}` | `SponsoredChallenge[]` · `SponsoredChallenge` |
| GET·POST·DELETE | `/enterprise/members` · `/members/invite` · `/members/{id}` | `{email,seatRole?}` | `EnterpriseMember[]` · … · err `seat_limit_exceeded` |
| GET | `/enterprise/hiring-funnel` | — | `FunnelStage[]` |
| GET | `/teams/{teamId}/reports/performance` | — | `TeamPerformanceReport` (Team plan) |

---

## 9. Billing

| Method | Route | Auth | Request | Response |
|---|---|---|---|---|
| GET | `/plans?billing=monthly\|yearly` | 🔓 | — | `Plan[]` (yearly = monthly×0.8) |
| GET | `/store/courses?cursor=` | 🔓 | — | `Page<StoreCourse>` |
| POST | `/billing/subscriptions` | 🔑 +Idempotency-Key | `{planCode,billingCycle,paymentMethodId?}` | `SubscriptionResult` · err `cannot_purchase_current_plan` |
| POST | `/billing/subscriptions/cancel` | 🔑 | `{atPeriodEnd?}` | `SubscriptionInfo` |
| POST | `/billing/orders` | 🔑 +Idempotency-Key | `{courseId,paymentMethodId?}` | `OrderResult` |
| POST | `/billing/webhooks/stripe` | 🔓 (signature) | raw + `Stripe-Signature` | `{received,processed}` — **activation source of truth** |

---

## 10. Admin 🛡️

| Method | Route | Perm | Request | Response |
|---|---|---|---|---|
| GET | `/admin/dashboard` | `analytics.read` | — | `AdminDashboard` |
| GET | `/admin/users?q=&role=&status=&plan=&page=&pageSize=` | `users.read` | — | `Page<AdminUser>` (offset) |
| GET·PATCH | `/admin/users/{id}` | `users.manage` | `{status?,planCode?,role?}` | `AdminUser` (suspend revokes sessions) |
| GET | `/admin/paths?status=draft\|pending_approval\|published` | `content.manage` | — | `AdminPath[]` |
| POST·PATCH | `/admin/paths` · `/admin/paths/{id}` | `content.manage` | `{title,languageCode,level,slug?,blurb?,estimatedHours,color?,tags?}` | `AdminPath` |
| POST | `/admin/paths/{id}/publish` | `paths.publish` | — | `AdminPath` (publish needs ≥1 module) |
| POST/PATCH/DELETE | `/admin/{paths/{id}/modules, modules/{id}, modules/{id}/lessons, lessons/{id}, lessons/{id}/tests, tests/{id}}` | `content.manage` | authoring CRUD | — |
| GET | `/admin/infra/metrics` · `/admin/services` | `infra.read` | — | `InfraMetrics` · `ServiceHealth[]` |
| POST·GET | `/admin/reports/export` · `/admin/reports/{exportId}` | `reports.export` | `{type,range?,format}` | `ReportExport` |

---

## 11. Content authoring & approval (mentor/admin)

| Method | Route | Perm | Request | Response |
|---|---|---|---|---|
| GET | `/content/paths/mine` | `content.author` | — | `AuthoredPath[]` |
| POST | `/content/paths` | `content.author` | `CreatePathTree` (path→modules→lessons→tests) | `AuthoredPath` (`draft`) · err `409` dup slug, `422` |
| POST | `/content/paths/{id}/submit` | `content.author` | — | `AuthoredPath` (`pending_approval`) · err `403` not yours, `400` not draft / no module |
| POST | `/content/media/videos` | `content.author` | **multipart/form-data**, field `file` (`video/*`) | `UploadedVideo` · err `400` empty, `422` not video, `413` too big (dev 500 MB) |
| POST | `/admin/paths/{id}/publish` | `paths.publish` | — | `AdminPath` (`published`) |
| POST | `/admin/paths/{id}/reject` | `paths.publish` | `{note}` | `AuthoredPath` (`draft`, `reviewNote` set) → notify author |

A **video** lesson requires `videoUrl`; a **code** lesson uses `starterCode`+`instructionsMd`+`tests[]`. Dev serves
uploads at `/media/{file}`; the upload returns an **absolute** URL (swap storage for S3/CDN in prod, surface unchanged).

---

## 12. Search & AI

| Method | Route | Auth | Request | Response |
|---|---|---|---|---|
| GET | `/search?q=&types=paths,challenges,posts,users&limit=` | 🔑 | — | `SearchResults` |
| GET | `/search/suggest?q=&type=` | 🔑 | — | `SearchSuggestions` |
| POST | `/ai/tutor` | 🔑 (Pro/Team) | `{lessonId,sourceCode,message?,hintStep?}` | **SSE** `text/event-stream`: `data:{type:"token",text}` … `data:{type:"done",hintStep}` · err `plan_feature_locked,ai_quota_exceeded` |
| POST | `/projects/{id}/ai-analyze` | 👨‍🏫 | `{focus?}` | `{summary, findings:[{line,severity,note}]}` |

---

## 13. Real-time channels (consolidated)

| Channel | Auth | Direction | Frames |
|---|---|---|---|
| `WS /ws/v1/submissions/{id}?access_token=` | owner | S→C | `status`, `test_result`, `completed` (then close) |
| `WS /ws/v1/notifications?access_token=` | user | S→C | `{event:"unread_count",count}`, `{event:"notification",data:Notification}`, `{event:"presence",userId,status}` |
| `WS /ws/v1/admin/metrics?access_token=` | admin | S→C | `{event:"infra",data:InfraMetrics}`, `{event:"service",data:ServiceHealth[]}` (~2 s) |
| `POST /api/v1/ai/tutor` (SSE) | user(Pro) | S→C | `token`, `done` |

Auth on WS rides the `?access_token=` query (browsers can't set WS headers). Validate on upgrade + token-version.

---

## 14. Core DTOs (exact shapes — full catalog in `src/api/types.ts`)

```ts
// envelopes
AuthResult { user:User; accessToken:string; expiresAt:string; tokenType:"bearer" }   // + Set-Cookie nawah_refresh
Page<T>    { items:T[]; pageInfo:{ cursor,nextCursor,hasNext, page?,pageSize?,totalCount?,totalPages? } }
ProblemDetails { type,title,status,code,detail,traceId, errors?:Record<string,string[]> }

User { id,name,handle:string|null,email,role,status,planCode:PlanCode|null,
       level,levelTitle:string|null,xp,xpToNext,streakDays,globalRank:number|null,
       isAvailableForHire,emailVerified,avatarUrl,initials,accentColor,joinedAt }

StudentDashboard {
  stats:{ streakDays,xp,xpToNext,level,globalRank:number|null,challengesSolved,lessonsThisWeek,percentileAhead },
  continue:{ pathSlug,pathTitle,moduleTitle,lessonId,lessonTitle,languageCode,progressPct,durationMinutes }|null,
  dailyChallenge:Challenge|null, weeklyActivity:{date,lessons}[], weeklyDelta:number,
  leaderboardPreview:{rank,userId,name,initials,xp,trend,isCurrentUser}[], recommendedPaths:PathListItem[] }

PathListItem { id,slug,title,languageCode,level,estimatedHours,coursesCount,learnersCount,rating:number|null,
               color,tags:string[],isEnrolled,progressPct }
PathDetail   = PathListItem + { blurb, totals:{lessonsDone,lessonsTotal},
               modules:{ id,title,sort,lessonsCount,doneCount,isLocked,isDone,isCurrent,
                         lessons:{id,title,type,durationMinutes,sort,status,isCurrent}[] }[] }
Lesson { id,title,type,instructionsMd,hintMd,starterCode,languageCode,tests:{id,name}[],
         pathContext:{pathSlug,pathTitle,moduleTitle,index,total}|null }
Submission { id,status,passed,testsPassed,testsTotal,xpAwarded,runtimeMs,
             results:{name,ok,actualOutput,durationMs}[] }
LessonSubmitResult { submission,lessonCompleted,xpAwarded,newXpTotal,level,enrollmentProgressPct }

Challenge { id,title,difficulty,languageCode,xpReward,solvedCount,successRatePct,tag:string|null,isDaily,description:string|null,solved }
ChallengeSubmitResult { submission,solved,xpAwarded,remainingToday:number|null }
Hackathon { id,title,sponsorName,sponsorEnterpriseId:string|null,prize,startsAt,endsAt,durationDays,participantsCount,status,isLive,color,joinedByMe }

Post { id,type,title,body,languageCode:string|null,authorId,authorName,authorHandle,authorRole,authorInitials,
       likesCount,repliesCount,isSolved,isLikedByMe,topics:string[],createdAt }
Reply { id,body,authorId,authorName,authorRole,authorInitials,isAcceptedAnswer,likesCount,createdAt }
Notification { id,type,icon,text,color:string|null,isRead,linkUrl:string|null,createdAt }

PublicProfile { id,name,handle,initials,level,levelTitle,xp,globalRank,streakDays,challengesSolved,
                certificatesCount,isAvailableForHire,skills:{name,value}[],badges:Badge[],joinedAt }
Badge { id,name,icon,color,unlocked,unlockedAt:string|null }
Certificate { id,title,serialCode,issuedAt,pathTitle,color,pdfUrl:string|null }
ActivityResponse { range, days:{date,lessons,events?}[], total, streakDays }

MentorDashboard { stats:{activeStudents,pendingReviews,rating,reviewsThisMonth},
  pendingReviews:ReviewQueueItem[], strugglingStudents:StudentRosterItem[], todaySchedule:MentorSession[], pendingQuestions:MentorQuestion[] }
ReviewQueueItem { projectId,title,studentName,studentInitials,languageCode,complexity,filesCount,linesCount,submittedAt,status }
StudentRosterItem { id,name,initials,languageCode,pathTitle,progressPct,lastActiveAt,status,color }
ProjectDetail { id,title,studentName,languageCode,complexity,status,submittedAt,
  files:{id,filename,languageCode,content}[], comments:{id,fileId,lineNumber,text,authorName,createdAt}[] }

EnterpriseDashboard { stats:{talentInIncubator,matching,shortlist,activeChallenges},
  recommendedTalent:Talent[], sponsoredChallenges:SponsoredChallenge[], hiringFunnel:{stage,count,relativeWidthPct}[] }
Talent { id,name,handle,initials,title,level,levelTitle,xp,completionPct,matchPct,isAvailableForHire,color,
         skills:{name,value}[],badgesCount,certificatesCount }
SponsoredChallenge { id,title,participantsCount,submissionsCount,deadlineAt,status,color }

Plan { code,name,tagline:string|null,priceCents,currency,billingCycle,period,isPopular,isCurrent,features:string[] }
StoreCourse { id,title,languageCode,priceCents,oldPriceCents:number|null,currency,rating,hours,color,badge }
SubscriptionInfo { planCode,status,billingCycle,renewsAt:string|null,cancelAtPeriodEnd }
Order { id,courseId,courseTitle,amountCents,currency,status,createdAt }

AdminDashboard { kpis:{mrrCents,mrrDeltaPct,totalUsers,usersDelta,dau,dauDeltaPct,churnPct,churnDeltaPct},
  revenueGrowthPct, revenueMonthly:{year,month,mrrCents}[], planSplit:{planCode,name,count,pct}[],
  recentSignups:{id,name,email,planCode,role,joinedAt}[], serviceHealth:ServiceHealth[] }
AdminUser { id,name,email,role,status,planCode:PlanCode|null,joinedAt,lastActiveAt:string|null }
AdminPath { id,slug,title,languageCode,level,status:ContentStatus,coursesCount,learnersCount,rating:number|null,modulesCount? }
ServiceHealth { name,status,uptimePct,latencyMs,loadPct }
InfraMetrics { cpu,ram,rps,containers:{active,total} }

// authoring
AuthoredPath { id,slug,title,status:"draft"|"pending_approval"|"published",modulesCount,lessonsCount,reviewNote:string|null }
UploadedVideo { url,assetId,sizeBytes,provider:"file" }
CreatePathTree { title,languageCode,level,slug?,blurb?,estimatedHours,color?,tags?:string[],
  modules:{ title,sort,isLockedByDefault,
    lessons:{ title,type,durationMinutes,sort, videoUrl?,videoProvider?, starterCode?,instructionsMd?,hintMd?,
              tests?:{name,matcher?,weight?,sort?}[] }[] }[] }
SearchResults { paths:PathListItem[],challenges:Challenge[],posts:Post[],users:{id,name,handle,initials}[],tookMs }
```

---

## 15. ⚠ Gaps the frontend is blocked/degraded on (priority for the backend)

| # | What | Where it shows | Action needed |
|---|---|---|---|
| 1 | `GET /me/dashboard` returns **without** `stats.lessonsThisWeek`, `stats.percentileAhead`, `weeklyDelta` | Student dashboard renders blanks in the greeting + weekly card | Populate these 3 fields |
| 2 | `GET /admin/dashboard` returns **partial** `kpis`/arrays | Admin dashboard shows 0/— (client null-safes to avoid crash) | Return the full `AdminDashboard` shape (§14) |
| 3 | `GET /challenges/{id}` lacks `starterCode` + `tests[]` | Challenge opened in the editor has no starter/visible tests | Add both to the detail response |
| 4 | `PathListItem` has no `blurb`/`summary` | Path cards fall back to tags | Add a short `blurb` (or `summary`) to `/paths` items |
| 5 | `GET /paths/{slug}/syllabus.pdf` | "تحميل المنهج" button (inert) | Implement the PDF endpoint |
| 6 | `GET /search` / `/search/suggest` | ⌘K search box not wired (no backend confirmed live) | Confirm endpoints exist & shapes match `SearchResults` |
| 7 | Mentor `/mentor/questions`, `/mentor/schedule`; Admin `/admin/users`; Enterprise `/enterprise/shortlist` | Hooks exist but pages unbuilt; endpoints must return the §7/§8/§10 shapes | Confirm these list endpoints exist & paginate as noted |
| 8 | Reports: `POST /admin/reports/export` (+ `GET /admin/reports/{id}`) | "تصدير تقرير" not wired | Implement async export → `ReportExport{exportId,status,downloadUrl}` |
| 9 | Billing provider (Stripe) + webhook | Subscribe/buy return `clientSecret`/`checkoutUrl`; webhook activates | Wire the PSP + `POST /billing/webhooks/stripe` |

> These are **requirements, not mocks** — the frontend deliberately leaves them empty/inert until the backend provides them.

---

## 16. Seed accounts (for local testing)

Password `Passw0rd!`: `sara@nawah.dev`, `omar@nawah.dev` (student) · `mentor@nawah.dev` (mentor, has `content.author`) ·
`talent@misar.dev` (enterprise) · `admin@nawah.dev` (super admin). The mentor & admin accounts must carry the
permissions in §10–§11 so the permission-gated nav appears.

---

**Canonical types:** `nawah-dashboard/src/api/types.ts`. **Canonical routes:** `nawah-dashboard/src/api/modules/*.ts`.
Regenerate a typed client any time from `GET /api/v1/openapi.json` (or `/swagger/v1/swagger.json`).
