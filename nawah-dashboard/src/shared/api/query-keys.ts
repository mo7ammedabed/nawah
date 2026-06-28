/**
 * Stable TanStack Query keys. Centralizing them keeps invalidation correct and
 * refactors cheap. Each factory returns a readonly tuple usable as a queryKey.
 */
export const qk = {
  me: ['me'] as const,
  dashboard: ['me', 'dashboard'] as const,
  myActivity: (range: 'week' | 'year') => ['me', 'activity', range] as const,
  mySkills: ['me', 'skills'] as const,
  myBadges: ['me', 'badges'] as const,
  myCertificates: ['me', 'certificates'] as const,
  mySubscription: ['me', 'subscription'] as const,
  myOrders: ['me', 'orders'] as const,
  mySessions: ['me', 'sessions'] as const,
  notifications: (status: 'all' | 'unread') => ['notifications', status] as const,
  unreadCount: ['notifications', 'unread-count'] as const,

  userProfile: (handle: string) => ['users', handle] as const,
  badgeCatalog: ['badges'] as const,

  paths: (filter?: string, level?: string) => ['paths', { filter, level }] as const,
  path: (slug: string) => ['paths', slug] as const,
  lesson: (id: string) => ['lessons', id] as const,
  submission: (id: string) => ['submissions', id] as const,

  challenges: (difficulty?: string, languageCode?: string, daily?: boolean) =>
    ['challenges', { difficulty, languageCode, daily }] as const,
  challenge: (id: string) => ['challenges', id] as const,
  dailyChallenge: ['challenges', 'daily'] as const,
  leaderboard: (period: 'weekly' | 'all_time') => ['leaderboard', period] as const,

  posts: (type?: string, sort?: string) => ['community', 'posts', { type, sort }] as const,
  post: (id: string) => ['community', 'posts', id] as const,
  replies: (postId: string) => ['community', 'posts', postId, 'replies'] as const,
  trendingTopics: ['community', 'topics', 'trending'] as const,
  activeMentors: ['community', 'mentors', 'active'] as const,

  hackathons: (status?: string) => ['hackathons', { status }] as const,

  mentorDashboard: ['mentor', 'dashboard'] as const,
  mentorStudents: (status?: string, q?: string) => ['mentor', 'students', { status, q }] as const,
  mentorReviews: (status?: string) => ['mentor', 'reviews', { status }] as const,
  project: (id: string) => ['projects', id] as const,
  projectComments: (id: string) => ['projects', id, 'comments'] as const,
  mentorQuestions: (status?: string) => ['mentor', 'questions', { status }] as const,
  mentorSchedule: (date?: string) => ['mentor', 'schedule', { date }] as const,

  enterpriseDashboard: ['enterprise', 'dashboard'] as const,
  talent: (q?: string, skill?: string) => ['enterprise', 'talent', { q, skill }] as const,
  talentDetail: (id: string) => ['enterprise', 'talent', id] as const,
  shortlist: ['enterprise', 'shortlist'] as const,
  sponsoredChallenges: ['enterprise', 'challenges'] as const,
  enterpriseMembers: ['enterprise', 'members'] as const,
  hiringFunnel: ['enterprise', 'hiring-funnel'] as const,
  teamReport: (teamId: string) => ['teams', teamId, 'reports', 'performance'] as const,

  adminDashboard: ['admin', 'dashboard'] as const,
  adminUsers: (q?: string, role?: string, status?: string, plan?: string, page?: number) =>
    ['admin', 'users', { q, role, status, plan, page }] as const,
  adminUser: (id: string) => ['admin', 'users', id] as const,
  adminPaths: (status?: string) => ['admin', 'paths', { status }] as const,
  myPaths: ['content', 'paths', 'mine'] as const,
  approvalQueue: ['content', 'paths', 'pending'] as const,
  infraMetrics: ['admin', 'infra', 'metrics'] as const,
  services: ['admin', 'services'] as const,

  plans: (billing: 'monthly' | 'yearly') => ['plans', billing] as const,
  storeCourses: ['store', 'courses'] as const,

  search: (q: string, types?: string) => ['search', { q, types }] as const,
} as const;
