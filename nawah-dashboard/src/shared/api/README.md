# `src/api` — Nawah API client (contract v1)

Typed client + TanStack Query hooks + WS/SSE helpers for the **Nawah API v1** contract.
The v1 "Frontend Integration Reference" is the source of truth; this layer mirrors it 1:1.

## Install (one-time)

```bash
npm install            # pulls @tanstack/react-query + TS toolchain (already in package.json)
echo "VITE_API_BASE_URL=http://localhost:5197" > .env.local
```

Wrap each entry root with the providers (boots QueryClient + silent refresh):

```tsx
// main-student.jsx / main-roles.jsx
import { AppProviders } from './app/providers';
root.render(<AppProviders><StudentApp /></AppProviders>);
```

## Layout

| File | Role |
|---|---|
| `types.ts` | All DTOs + enums (snake_case, §8/§11). Swap for generated types via `npm run api:gen`. |
| `problem.ts` | `ApiError` + `ErrorCode` — branch on `error.code`, never `error.detail`. |
| `auth-store.ts` | In-memory access token (refresh lives in an httpOnly cookie). |
| `client.ts` | `http.get/post/patch/del`, query/headers, **401 → single-flight refresh → retry**, idempotency. |
| `realtime.ts` | WS (submissions, notifications, admin metrics) + SSE (AI tutor). |
| `query-keys.ts` | `qk.*` — centralized TanStack Query keys. |
| `modules/*.ts` | `api.<module>` — every endpoint, grouped by domain. |
| `hooks.ts` | `use*` — query/mutation/realtime hooks. |
| `index.ts` | Barrel: `import { api, useDashboard, ApiError } from '@/api'`. |

## Usage

```tsx
import { useDashboard, useEnroll, useSubmissionStream, useAiTutor, api, ApiError } from '@/api';

// query
const { data, isLoading } = useDashboard();

// mutation with error code handling
const enroll = useEnroll();
try { await enroll.mutateAsync('flutter'); }
catch (e) { if (e instanceof ApiError && e.is('already_enrolled')) toast('مسجّل بالفعل'); }

// sandbox: run, then stream results over WS
const { submissionId } = await api.lessons.run(lessonId, { sourceCode, languageCode: 'dart' });
const { status, results, completed } = useSubmissionStream(submissionId);

// AI tutor (SSE)
const tutor = useAiTutor();
tutor.start({ lessonId, sourceCode });   // tutor.text streams in; tutor.isStreaming flips
```

## Conventions honored
- `/api/v1` prefix, camelCase JSON, **snake_case enums**, integer cents.
- Cursor feeds via `useInfiniteQuery`; bounded lists via `useQuery`; admin tables offset.
- Access token in memory only; refresh via httpOnly cookie + `credentials:"include"`.
- Every request carries `X-Correlation-Id`; billing carries `Idempotency-Key`.

## Notes / next steps
- Endpoints not yet wrapped as hooks are still callable via `api.<module>.<fn>()`.
- When the backend is live, run `npm run api:gen` and migrate `types.ts` imports to
  `generated/schema.d.ts` to keep types auto-synced with Swagger.
- As features grow, this can be split feature-sliced (`features/<x>/api`, `features/<x>/hooks`).
