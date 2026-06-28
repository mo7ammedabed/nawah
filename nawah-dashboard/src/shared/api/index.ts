/**
 * Nawah API client — public surface.
 *
 *   import { api, useDashboard, ApiError } from '@/api';
 *
 * `api` groups every endpoint by module; `use*` are the TanStack Query hooks.
 */
import { authApi } from './modules/auth';
import { meApi, usersApi } from './modules/me';
import { pathsApi, lessonsApi } from './modules/learning';
import { challengesApi, leaderboardApi, hackathonsApi } from './modules/challenges';
import { communityApi } from './modules/community';
import { mentorApi } from './modules/mentor';
import { enterpriseApi, teamsApi } from './modules/enterprise';
import { billingApi } from './modules/billing';
import { adminApi } from './modules/admin';
import { searchApi } from './modules/search';
import { contentApi } from './modules/content';

/** All endpoint groups under one namespace. */
export const api = {
  auth: authApi,
  me: meApi,
  users: usersApi,
  paths: pathsApi,
  lessons: lessonsApi,
  challenges: challengesApi,
  leaderboard: leaderboardApi,
  hackathons: hackathonsApi,
  community: communityApi,
  mentor: mentorApi,
  enterprise: enterpriseApi,
  teams: teamsApi,
  billing: billingApi,
  admin: adminApi,
  search: searchApi,
  content: contentApi,
};

// Core
export { http, request, requestBlob, API_BASE, WS_BASE, bootstrapAuth, refreshAccessToken, newUuid } from './client';
export { authStore } from './auth-store';
export { ApiError, isApiError } from './problem';
export type { ProblemDetails, ErrorCode } from './problem';
export { qk } from './query-keys';

// Realtime
export {
  openSocket, openSubmissionStream, openNotificationStream, openAdminMetricsStream, streamAiTutor,
} from './realtime';
export type { SocketHandle, SubmissionStreamHandlers, NotificationStreamHandlers, AdminMetricsHandlers, AiTutorHandlers } from './realtime';

// Hooks
export * from './hooks';

// Types
export type * from './types';
