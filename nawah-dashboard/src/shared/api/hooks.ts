/**
 * TanStack Query hooks — the ergonomic layer over `api` (contract-wide).
 *
 * Reads use useQuery / useInfiniteQuery (cursor feeds); writes use useMutation
 * with targeted cache invalidation. Real-time hooks wrap the WS/SSE helpers.
 *
 * Any endpoint not wrapped here is still callable directly via api.<module>.<fn>().
 */
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import {
  useQuery, useInfiniteQuery, useMutation, useQueryClient,
  type UseQueryOptions,
} from '@tanstack/react-query';
import { api } from './index';
import { qk } from './query-keys';
import { authStore } from './auth-store';
import {
  openSubmissionStream, openNotificationStream, openAdminMetricsStream, streamAiTutor,
} from './realtime';
import type {
  Page, SubmissionTestResult, Notification, InfraMetrics, ServiceHealth,
  AiTutorRequest, CodeRequest, ReviewRequest, CreatePostRequest, SubscriptionRequest, OrderRequest,
} from './types';

/* React's hooks are named imports above to keep this file framework-explicit. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Q<T> = Omit<UseQueryOptions<T, any, T, any>, 'queryKey' | 'queryFn'>;

/**
 * Reactive auth flag. Subscribes to the access-token store so any query gated on
 * it re-evaluates `enabled` the moment the user logs in or out — no manual refetch.
 */
export function useIsAuthenticated(): boolean {
  return useSyncExternalStore(authStore.subscribe, () => authStore.isAuthenticated(), () => false);
}

/* helper for cursor-paginated feeds */
function cursorPage<T>() {
  return {
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last: Page<T>) => last.pageInfo.nextCursor ?? undefined,
  };
}

/* ───────────────────────── Auth / me ───────────────────────── */
export function useCurrentUser(opts?: Q<Awaited<ReturnType<typeof api.me.current>>>) {
  const authed = useIsAuthenticated();
  return useQuery({ queryKey: qk.me, queryFn: api.me.current, enabled: authed, staleTime: 60_000, ...opts });
}

export function useLogin() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { email: string; password: string }) => api.auth.login(v),
    onSuccess: () => qc.invalidateQueries(),
  });
}
export function useRegister() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: api.auth.register,
    onSuccess: () => qc.invalidateQueries(),
  });
}
export function useLogout() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: api.auth.logout, onSuccess: () => qc.clear() });
}

export function useDashboard() {
  const authed = useIsAuthenticated();
  return useQuery({ queryKey: qk.dashboard, queryFn: api.me.dashboard, enabled: authed });
}
export const useMyActivity = (range: 'week' | 'year' = 'week') =>
  useQuery({ queryKey: qk.myActivity(range), queryFn: () => api.me.activity(range) });
export const useMySkills = () => useQuery({ queryKey: qk.mySkills, queryFn: api.me.skills });
export const useMyBadges = () => useQuery({ queryKey: qk.myBadges, queryFn: api.me.badges });
export const useMyCertificates = () => useQuery({ queryKey: qk.myCertificates, queryFn: api.me.certificates });
export const useMySubscription = () => useQuery({ queryKey: qk.mySubscription, queryFn: api.me.subscription });
export const useUserProfile = (handle: string) =>
  useQuery({ queryKey: qk.userProfile(handle), queryFn: () => api.users.profile(handle), enabled: !!handle });

export function useUpdateProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: api.me.updateProfile,
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.me }),
  });
}

/* ───────────────────────── Notifications ───────────────────────── */
export const useNotifications = (status: 'all' | 'unread' = 'all') =>
  useInfiniteQuery({
    queryKey: qk.notifications(status),
    queryFn: ({ pageParam }) => api.me.notifications(status, pageParam),
    ...cursorPage<Notification>(),
  });

export function useUnreadCount() {
  const authed = useIsAuthenticated();
  return useQuery({ queryKey: qk.unreadCount, queryFn: api.me.unreadCount, enabled: authed });
}

export function useMarkNotificationRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.me.markRead(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['notifications'] });
      qc.invalidateQueries({ queryKey: qk.unreadCount });
    },
  });
}
export function useMarkAllRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: api.me.markAllRead,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['notifications'] });
      qc.invalidateQueries({ queryKey: qk.unreadCount });
    },
  });
}

/** Live notifications: pushes refresh the unread badge + feed. */
export function useNotificationStream(onNotification?: (n: Notification) => void) {
  const qc = useQueryClient();
  const authed = useIsAuthenticated();
  useEffect(() => {
    if (!authed) return;
    const sock = openNotificationStream({
      onUnreadCount: (count) => qc.setQueryData(qk.unreadCount, { count }),
      onNotification: (n) => {
        qc.invalidateQueries({ queryKey: ['notifications'] });
        onNotification?.(n);
      },
    });
    return () => sock.close();
  }, [qc, authed, onNotification]);
}

/* ───────────────────────── Paths ───────────────────────── */
export const usePaths = (filter?: 'enrolled', level?: 'beginner' | 'intermediate' | 'advanced') =>
  useQuery({ queryKey: qk.paths(filter, level), queryFn: () => api.paths.list(filter, level) });
export const usePath = (slug: string) =>
  useQuery({ queryKey: qk.path(slug), queryFn: () => api.paths.detail(slug), enabled: !!slug });

export function useEnroll() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (slug: string) => api.paths.enroll(slug),
    onSuccess: (_d, slug) => {
      qc.invalidateQueries({ queryKey: qk.path(slug) });
      qc.invalidateQueries({ queryKey: ['paths'] });
      qc.invalidateQueries({ queryKey: qk.dashboard });
    },
  });
}

/* ───────────────────────── Lessons & submissions ───────────────────────── */
export const useLesson = (id: string) =>
  useQuery({ queryKey: qk.lesson(id), queryFn: () => api.lessons.get(id), enabled: !!id });

export const useRunCode = (lessonId: string) =>
  useMutation({ mutationFn: (body: CodeRequest) => api.lessons.run(lessonId, body) });

export function useSubmitLesson(lessonId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: CodeRequest) => api.lessons.submit(lessonId, body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.me });
      qc.invalidateQueries({ queryKey: qk.dashboard });
    },
  });
}

/**
 * Subscribe to a sandbox run's WS stream. Pass the submissionId returned by run();
 * pass null to stay idle. Returns accumulated status/results/completion.
 */
export function useSubmissionStream(submissionId: string | null) {
  const [status, setStatus] = useState<string>('idle');
  const [results, setResults] = useState<Pick<SubmissionTestResult, 'name' | 'ok'>[]>([]);
  const [completed, setCompleted] = useState<{ passed: boolean; xpAwarded: number } | null>(null);

  useEffect(() => {
    if (!submissionId) return;
    setStatus('queued');
    setResults([]);
    setCompleted(null);
    const sock = openSubmissionStream(submissionId, {
      onStatus: setStatus,
      onTestResult: (r) => setResults((prev) => [...prev, { name: r.name, ok: r.ok }]),
      onCompleted: (c) => {
        setStatus(c.status);
        setCompleted({ passed: c.passed, xpAwarded: c.xpAwarded });
      },
    });
    return () => sock.close();
  }, [submissionId]);

  return { status, results, completed, isRunning: status === 'queued' || status === 'running' };
}

/* ───────────────────────── Challenges / leaderboard / hackathons ───────── */
export const useChallenges = (params?: { difficulty?: 'easy' | 'medium' | 'hard'; languageCode?: string; daily?: boolean }) =>
  useQuery({ queryKey: qk.challenges(params?.difficulty, params?.languageCode, params?.daily), queryFn: () => api.challenges.list(params) });
export const useDailyChallenge = () =>
  useQuery({ queryKey: qk.dailyChallenge, queryFn: api.challenges.daily });
export const useChallenge = (id: string) =>
  useQuery({ queryKey: qk.challenge(id), queryFn: () => api.challenges.detail(id), enabled: !!id });

export function useSubmitChallenge(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: CodeRequest) => api.challenges.submit(id, body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['challenges'] });
      qc.invalidateQueries({ queryKey: ['leaderboard'] });
    },
  });
}

export const useLeaderboard = (period: 'weekly' | 'all_time' = 'weekly') =>
  useInfiniteQuery({
    queryKey: qk.leaderboard(period),
    queryFn: ({ pageParam }) => api.leaderboard.list(period, 'me', pageParam),
    ...cursorPage(),
  });

export const useHackathons = (status?: 'scheduled' | 'live' | 'ended') =>
  useQuery({ queryKey: qk.hackathons(status), queryFn: () => api.hackathons.list(status) });

export function useJoinHackathon() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.hackathons.join(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['hackathons'] }),
  });
}
export const useRemindHackathon = () => useMutation({ mutationFn: (id: string) => api.hackathons.remind(id) });

/* ───────────────────────── Community ───────────────────────── */
export const usePosts = (type?: string, sort: 'recent' | 'top' = 'recent') =>
  useInfiniteQuery({
    queryKey: qk.posts(type, sort),
    queryFn: ({ pageParam }) => api.community.posts({ type, sort, cursor: pageParam }),
    ...cursorPage(),
  });
export const usePost = (id: string) =>
  useQuery({ queryKey: qk.post(id), queryFn: () => api.community.post(id), enabled: !!id });
export const useReplies = (postId: string) =>
  useInfiniteQuery({
    queryKey: qk.replies(postId),
    queryFn: ({ pageParam }) => api.community.replies(postId, pageParam),
    ...cursorPage(),
    enabled: !!postId,
  });
export const useTrendingTopics = () => useQuery({ queryKey: qk.trendingTopics, queryFn: () => api.community.trendingTopics() });
export const useActiveMentors = () => useQuery({ queryKey: qk.activeMentors, queryFn: () => api.community.activeMentors() });

export function useCreatePost() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: CreatePostRequest) => api.community.createPost(body),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['community', 'posts'] }),
  });
}
export function useReply(postId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: string) => api.community.reply(postId, { body }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.replies(postId) });
      qc.invalidateQueries({ queryKey: qk.post(postId) });
    },
  });
}
export function useToggleLike(postId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (liked: boolean) => (liked ? api.community.unlike(postId) : api.community.like(postId)),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.post(postId) }),
  });
}
export function useToggleFollow(mentorId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (following: boolean) => (following ? api.community.unfollow(mentorId) : api.community.follow(mentorId)),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.activeMentors }),
  });
}

/* ───────────────────────── Mentor ───────────────────────── */
export const useMentorDashboard = () => useQuery({ queryKey: qk.mentorDashboard, queryFn: api.mentor.dashboard });
export const useMentorStudents = (status?: 'active' | 'advanced' | 'struggling', q?: string) =>
  useInfiniteQuery({
    queryKey: qk.mentorStudents(status, q),
    queryFn: ({ pageParam }) => api.mentor.students({ status, q, cursor: pageParam }),
    ...cursorPage(),
  });
export const useMentorReviews = (status?: string) =>
  useQuery({ queryKey: qk.mentorReviews(status), queryFn: () => api.mentor.reviews(status) });
export const useProject = (id: string) =>
  useQuery({ queryKey: qk.project(id), queryFn: () => api.mentor.project(id), enabled: !!id });
export const useProjectComments = (id: string) =>
  useQuery({ queryKey: qk.projectComments(id), queryFn: () => api.mentor.comments(id), enabled: !!id });
export const useMentorQuestions = (status?: 'open' | 'answered') =>
  useInfiniteQuery({
    queryKey: qk.mentorQuestions(status),
    queryFn: ({ pageParam }) => api.mentor.questions(status, pageParam),
    ...cursorPage(),
  });
export const useMentorSchedule = (date?: string) =>
  useQuery({ queryKey: qk.mentorSchedule(date), queryFn: () => api.mentor.schedule(date) });

export function useSubmitReview(projectId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: ReviewRequest) => api.mentor.submitReview(projectId, body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.project(projectId) });
      qc.invalidateQueries({ queryKey: ['mentor', 'reviews'] });
      qc.invalidateQueries({ queryKey: qk.mentorDashboard });
    },
  });
}
export function useAddComment(projectId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: api.mentor.addComment.bind(null, projectId),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.projectComments(projectId) }),
  });
}
export function useMessageStudent(studentId: string) {
  return useMutation({ mutationFn: (body: string) => api.mentor.messageStudent(studentId, body) });
}
export function useAnswerQuestion() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: string; body: string }) => api.mentor.answerQuestion(v.id, { body: v.body }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['mentor', 'questions'] }),
  });
}
export function useAnalyzeProject(projectId: string) {
  return useMutation({ mutationFn: (focus?: string) => api.mentor.analyze(projectId, focus) });
}

/* ───────────────────────── Enterprise / teams ───────────────────────── */
export const useEnterpriseDashboard = () => useQuery({ queryKey: qk.enterpriseDashboard, queryFn: api.enterprise.dashboard });
export const useTalent = (q?: string, skill?: string) =>
  useInfiniteQuery({
    queryKey: qk.talent(q, skill),
    queryFn: ({ pageParam }) => api.enterprise.talent({ q, skill, cursor: pageParam }),
    ...cursorPage(),
  });
export const useTalentDetail = (id: string) =>
  useQuery({ queryKey: qk.talentDetail(id), queryFn: () => api.enterprise.talentDetail(id), enabled: !!id });
export const useShortlist = () => useQuery({ queryKey: qk.shortlist, queryFn: api.enterprise.shortlist });
export const useSponsoredChallenges = () => useQuery({ queryKey: qk.sponsoredChallenges, queryFn: api.enterprise.challenges });
export const useEnterpriseMembers = () => useQuery({ queryKey: qk.enterpriseMembers, queryFn: api.enterprise.members });
export const useHiringFunnel = () => useQuery({ queryKey: qk.hiringFunnel, queryFn: api.enterprise.hiringFunnel });
export const useTeamReport = (teamId: string) =>
  useQuery({ queryKey: qk.teamReport(teamId), queryFn: () => api.teams.performanceReport(teamId), enabled: !!teamId });

export function useAddToShortlist() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: api.enterprise.addToShortlist,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.shortlist });
      qc.invalidateQueries({ queryKey: qk.enterpriseDashboard });
    },
  });
}
export function useRemoveFromShortlist() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (talentUserId: string) => api.enterprise.removeFromShortlist(talentUserId),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.shortlist }),
  });
}
export function useCreateSponsoredChallenge() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: api.enterprise.createChallenge,
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.sponsoredChallenges }),
  });
}

/* ───────────────────────── Billing ───────────────────────── */
export const usePlans = (billing: 'monthly' | 'yearly' = 'monthly') =>
  useQuery({ queryKey: qk.plans(billing), queryFn: () => api.billing.plans(billing) });
export const useStoreCourses = () =>
  useInfiniteQuery({
    queryKey: qk.storeCourses,
    queryFn: ({ pageParam }) => api.billing.storeCourses(pageParam),
    ...cursorPage(),
  });

export function useSubscribe() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: SubscriptionRequest) => api.billing.subscribe(body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.mySubscription });
      qc.invalidateQueries({ queryKey: qk.me });
    },
  });
}
export function useCancelSubscription() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => api.billing.cancel(),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.mySubscription }),
  });
}
export const useBuyCourse = () => useMutation({ mutationFn: (body: OrderRequest) => api.billing.buyCourse(body) });

/* ───────────────────────── Admin ───────────────────────── */
export const useAdminDashboard = () => useQuery({ queryKey: qk.adminDashboard, queryFn: api.admin.dashboard });
export const useAdminUsers = (params?: { q?: string; role?: string; status?: string; plan?: string; page?: number }) =>
  useQuery({ queryKey: qk.adminUsers(params?.q, params?.role, params?.status, params?.plan, params?.page), queryFn: () => api.admin.users(params) });
export const useAdminPaths = (status?: 'draft' | 'published') =>
  useQuery({ queryKey: qk.adminPaths(status), queryFn: () => api.admin.paths(status) });
export const useInfraMetrics = () => useQuery({ queryKey: qk.infraMetrics, queryFn: api.admin.infraMetrics });
export const useServices = () => useQuery({ queryKey: qk.services, queryFn: api.admin.services });

export function useUpdateAdminUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: string; body: Parameters<typeof api.admin.updateUser>[1] }) => api.admin.updateUser(v.id, v.body),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'users'] }),
  });
}
// (removed useCreatePath — superseded by useCreateAuthoredPath in the content-authoring flow)
export const useExportReport = () => useMutation({ mutationFn: api.admin.exportReport });

/** Live infra metrics for the admin monitor (pushes every ~2s). */
export function useAdminMetricsStream() {
  const [infra, setInfra] = useState<InfraMetrics | null>(null);
  const [services, setServices] = useState<ServiceHealth[] | null>(null);
  const authed = useIsAuthenticated();
  useEffect(() => {
    if (!authed) return;
    const sock = openAdminMetricsStream({ onInfra: setInfra, onServices: setServices });
    return () => sock.close();
  }, [authed]);
  return { infra, services };
}

/* ───────────────────────── Content authoring & approval ───────────────── */
export const useMyPaths = () => useQuery({ queryKey: qk.myPaths, queryFn: api.content.myPaths });
export const useApprovalQueue = () => useQuery({ queryKey: qk.approvalQueue, queryFn: api.content.approvalQueue });

export const useUploadVideo = () => useMutation({ mutationFn: (file: File) => api.content.uploadVideo(file) });

export function useCreateAuthoredPath() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: api.content.createPath,
    onSuccess: () => { qc.invalidateQueries({ queryKey: qk.myPaths }); qc.invalidateQueries({ queryKey: ['admin', 'paths'] }); },
  });
}
export function useSubmitPath() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.content.submitPath(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.myPaths }),
  });
}
export function useApprovePath() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.content.approve(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: qk.approvalQueue }); qc.invalidateQueries({ queryKey: ['admin', 'paths'] }); },
  });
}
export function useRejectPath() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: string; note: string }) => api.content.reject(v.id, v.note),
    onSuccess: () => { qc.invalidateQueries({ queryKey: qk.approvalQueue }); qc.invalidateQueries({ queryKey: ['admin', 'paths'] }); },
  });
}

/* ───────────────────────── Search ───────────────────────── */
export const useSearch = (q: string, types?: string) =>
  useQuery({ queryKey: qk.search(q, types), queryFn: () => api.search.global(q, types), enabled: q.trim().length > 1 });

/* ───────────────────────── AI tutor (SSE) ───────────────────────── */
/** Streams hints into `text`. Call start() with the lesson context; stop() aborts. */
export function useAiTutor() {
  const [text, setText] = useState('');
  const [isStreaming, setStreaming] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const abortRef = useRef<(() => void) | null>(null);

  const start = useCallback((body: AiTutorRequest) => {
    setText('');
    setError(null);
    setStreaming(true);
    abortRef.current = streamAiTutor(body, {
      onToken: (t) => setText((prev) => prev + t),
      onDone: () => setStreaming(false),
      onError: (e) => { setError(e); setStreaming(false); },
    });
  }, []);

  const stop = useCallback(() => {
    abortRef.current?.();
    abortRef.current = null;
    setStreaming(false);
  }, []);

  useEffect(() => () => abortRef.current?.(), []);
  return { text, isStreaming, error, start, stop };
}
