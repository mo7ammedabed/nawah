/**
 * Nawah API — domain types (contract v1).
 *
 * Hand-authored to mirror the frozen v1 integration reference. Once the backend
 * is live, you can replace/augment these with generated types:
 *   npm run api:gen   ->   src/api/generated/schema.d.ts
 * and import from there. Until then, this file is the single source of truth on
 * the client and matches §8/§11 of the v1 contract exactly (snake_case enums).
 */

/* ───────────────────────── Enums (§8) ───────────────────────── */
export type Role = 'student' | 'mentor' | 'enterprise' | 'admin' | 'super_admin';
export type UserStatus = 'active' | 'inactive' | 'suspended';
export type Level = 'beginner' | 'intermediate' | 'advanced';
export type LessonType = 'video' | 'code';
export type LessonStatus = 'not_started' | 'in_progress' | 'done';
export type SubmissionStatus = 'queued' | 'running' | 'passed' | 'failed' | 'error';
export type Difficulty = 'easy' | 'medium' | 'hard';
export type ProjectComplexity = 'easy' | 'medium' | 'advanced';
export type PostType = 'question' | 'discussion' | 'achievement';
export type ProjectStatus = 'pending' | 'in_review' | 'approved' | 'changes_requested';
export type ReviewDecision = 'approved' | 'changes_requested';
export type EnrollmentStatus = 'active' | 'advanced' | 'struggling';
export type SessionType = 'mentoring' | 'project_review' | 'group';
export type ServiceStatus = 'operational' | 'slow' | 'down';
export type Trend = 'up' | 'down' | 'flat';
export type BillingCycle = 'monthly' | 'yearly';
export type SubscriptionStatus = 'active' | 'canceled' | 'past_due' | 'incomplete';
export type OrderStatus = 'pending' | 'paid' | 'refunded' | 'failed';
export type PlanCode = 'free' | 'pro' | 'team' | 'enterprise';
export type CourseBadge = 'none' | 'best_seller' | 'new';
export type NotificationType =
  | 'streak' | 'badge' | 'reply' | 'review' | 'hackathon' | 'billing' | 'system' | 'match';
export type SponsoredStatus = 'live' | 'scheduled' | 'ended';

/* ───────────────────────── Core (§3, §6, §5) ───────────────────────── */
export interface User {
  id: string;
  name: string;
  handle: string | null;
  email: string;
  role: Role;
  status: UserStatus;
  planCode: PlanCode | null; // null for mentor/enterprise/admin (no learner plan)
  level: number;
  levelTitle: string | null;
  xp: number;
  xpToNext: number;
  streakDays: number;
  globalRank: number | null;
  isAvailableForHire: boolean;
  emailVerified: boolean;
  avatarUrl: string | null;
  initials: string | null;
  accentColor: string | null;
  joinedAt: string;
}

export interface AuthResult {
  user: User;
  accessToken: string;
  expiresAt: string;
  tokenType: 'bearer';
}

export interface RefreshResult {
  accessToken: string;
  expiresAt: string;
  tokenType: 'bearer';
}

export interface CurrentUser {
  user: User;
  permissions: string[];
}

export interface PageInfo {
  cursor: string | null;
  nextCursor: string | null;
  hasNext: boolean;
  // offset mode (admin tables) only:
  page?: number | null;
  pageSize?: number | null;
  totalCount?: number | null;
  totalPages?: number | null;
}

export interface Page<T> {
  items: T[];
  pageInfo: PageInfo;
}

/* ───────────────────────── Student dashboard (§9 /me/dashboard) ───────── */
export interface ContinueCard {
  pathSlug: string;
  pathTitle: string;
  moduleTitle: string;
  lessonId: string;
  lessonTitle: string;
  languageCode: string;
  progressPct: number;
  durationMinutes: number;
}

export interface LeaderboardRow {
  rank: number;
  userId: string;
  name: string;
  initials: string;
  xp: number;
  trend: Trend;
  isCurrentUser: boolean;
}

export interface ActivityDay {
  date: string;
  lessons: number;
  events?: number;
}

export interface StudentDashboard {
  stats: {
    streakDays: number;
    xp: number;
    xpToNext: number;
    level: number;
    globalRank: number | null;
    challengesSolved: number;
    lessonsThisWeek: number;
    percentileAhead: number;
  };
  continue: ContinueCard | null;
  dailyChallenge: Challenge | null;
  weeklyActivity: ActivityDay[];
  weeklyDelta: number;
  leaderboardPreview: LeaderboardRow[];
  recommendedPaths: PathListItem[];
}

export interface ActivityResponse {
  range: 'week' | 'year';
  days: ActivityDay[];
  total: number;
  streakDays: number;
}

/* ───────────────────────── Paths (§9 /paths) ───────────────────────── */
export interface PathListItem {
  id: string;
  slug: string;
  title: string;
  languageCode: string;
  level: Level;
  estimatedHours: number;
  coursesCount: number;
  learnersCount: number;
  rating: number | null;
  color: string;
  tags: string[];
  isEnrolled: boolean;
  progressPct: number;
}

export interface LessonSummary {
  id: string;
  title: string;
  type: LessonType;
  durationMinutes: number;
  sort: number;
  status: LessonStatus;
  isCurrent: boolean;
}

export interface ModuleDetail {
  id: string;
  title: string;
  sort: number;
  lessonsCount: number;
  doneCount: number;
  isLocked: boolean;
  isDone: boolean;
  isCurrent: boolean;
  lessons: LessonSummary[];
}

export interface PathDetail extends PathListItem {
  blurb: string;
  modules: ModuleDetail[];
  totals: { lessonsDone: number; lessonsTotal: number };
}

export interface EnrollmentResult {
  enrollmentId: string;
  pathId: string;
  progressPct: number;
  status: EnrollmentStatus;
}

/* ───────────────────────── Lessons & submissions (§9, §10) ───────────── */
export interface LessonTest {
  id: string;
  name: string;
}

export interface Lesson {
  id: string;
  title: string;
  type: LessonType;
  instructionsMd: string | null;
  hintMd: string | null;
  starterCode: string | null;
  videoUrl: string | null;
  videoProvider: 'file' | 'youtube' | 'vimeo' | 'hls' | null;
  languageCode: string;
  tests: LessonTest[];
  pathContext: {
    pathSlug: string;
    pathTitle: string;
    moduleTitle: string;
    index: number;
    total: number;
  };
}

export interface SubmissionTestResult {
  name: string;
  ok: boolean;
  actualOutput: string | null;
  durationMs: number | null;
}

export interface Submission {
  id: string;
  status: SubmissionStatus;
  passed: boolean;
  testsPassed: number;
  testsTotal: number;
  xpAwarded: number;
  runtimeMs: number | null;
  results: SubmissionTestResult[];
}

export interface RunAccepted {
  submissionId: string;
  status: 'queued';
}

export interface LessonSubmitResult {
  submission: Submission;
  lessonCompleted: boolean;
  xpAwarded: number;
  newXpTotal: number;
  level: number;
  enrollmentProgressPct: number;
}

/** WS /ws/v1/submissions/{id} server→client frames. */
export interface SubmissionEvent {
  event: 'status' | 'test_result' | 'completed';
  submissionId: string;
  status?: SubmissionStatus;
  name?: string;
  index?: number;
  total?: number;
  ok?: boolean;
  passed?: boolean;
  xpAwarded?: number;
}

/* ───────────────────────── Challenges (§9) ───────────────────────── */
export interface Challenge {
  id: string;
  title: string;
  difficulty: Difficulty;
  languageCode: string;
  xpReward: number;
  solvedCount: number;
  successRatePct: number;
  tag: string | null;
  isDaily: boolean;
  description: string | null;
  solved: boolean;
}

export interface ChallengeSubmitResult {
  submission: Submission;
  solved: boolean;
  xpAwarded: number;
  remainingToday: number | null;
}

/* ───────────────────────── Community (§9) ───────────────────────── */
export interface Post {
  id: string;
  type: PostType;
  title: string;
  body: string;
  languageCode: string | null;
  authorId: string;
  authorName: string;
  authorHandle: string | null;
  authorRole: Role;
  authorInitials: string;
  likesCount: number;
  repliesCount: number;
  isSolved: boolean;
  isLikedByMe: boolean;
  topics: string[];
  createdAt: string;
}

export interface Reply {
  id: string;
  body: string;
  authorId: string;
  authorName: string;
  authorRole: Role;
  authorInitials: string;
  isAcceptedAnswer: boolean;
  likesCount: number;
  createdAt: string;
}

export interface LikeToggle {
  liked: boolean;
  likesCount: number;
}

export interface FollowToggle {
  following: boolean;
}

export interface TrendingTopic {
  name: string;
  postsCount: number;
}

export interface ActiveMentor {
  id: string;
  name: string;
  initials: string;
  answersCount: number;
  color: string;
  followedByMe: boolean;
}

/* ───────────────────────── Hackathons (§9) ───────────────────────── */
export interface Hackathon {
  id: string;
  title: string;
  sponsorName: string;
  sponsorEnterpriseId: string | null;
  prize: string;
  startsAt: string;
  endsAt: string;
  durationDays: number;
  participantsCount: number;
  status: SponsoredStatus;
  isLive: boolean;
  color: string;
  joinedByMe: boolean;
}

export interface JoinHackathonResult {
  participantId: string;
  hackathonId: string;
}

/* ───────────────────────── Notifications (§9, §10) ───────────────────── */
export interface Notification {
  id: string;
  type: NotificationType;
  icon: string;
  text: string;
  color: string | null;
  isRead: boolean;
  linkUrl: string | null;
  createdAt: string;
}

/* ───────────────────────── Profile & certificates (§9) ───────────────── */
export interface Skill {
  name: string;
  value: number;
}

export interface Badge {
  id: string;
  name: string;
  icon: string;
  color: string;
  unlocked: boolean;
  unlockedAt: string | null;
}

export interface PublicProfile {
  id: string;
  name: string;
  handle: string;
  initials: string;
  level: number;
  levelTitle: string;
  xp: number;
  globalRank: number | null;
  streakDays: number;
  challengesSolved: number;
  certificatesCount: number;
  isAvailableForHire: boolean;
  skills: Skill[];
  badges: Badge[];
  joinedAt: string;
}

export interface Certificate {
  id: string;
  title: string;
  serialCode: string;
  issuedAt: string;
  pathTitle: string;
  color: string;
  pdfUrl: string | null;
}

export interface CertificateVerification {
  valid: boolean;
  title?: string;
  holderName?: string;
  issuedAt?: string;
  pathTitle?: string;
}

export interface Session {
  id: string;
  device: string | null;
  ip: string | null;
  createdAt: string;
  current: boolean;
}

/* ───────────────────────── Mentor (§9) ───────────────────────── */
export interface StudentRosterItem {
  id: string;
  name: string;
  initials: string;
  languageCode: string;
  pathTitle: string;
  progressPct: number;
  lastActiveAt: string;
  status: EnrollmentStatus;
  color: string;
}

export interface ReviewQueueItem {
  projectId: string;
  title: string;
  studentName: string;
  studentInitials: string;
  languageCode: string;
  complexity: ProjectComplexity;
  filesCount: number;
  linesCount: number;
  submittedAt: string;
  status: ProjectStatus;
}

export interface MentorSession {
  id: string;
  type: SessionType;
  title: string;
  studentId: string | null;
  studentName: string | null;
  scheduledAt: string;
  durationMinutes: number;
  color: string;
  status: string;
}

export interface MentorQuestion {
  id: string;
  studentName: string;
  body: string;
  languageCode: string;
  votes: number;
  status: 'open' | 'answered';
  createdAt: string;
}

export interface MentorDashboard {
  stats: { activeStudents: number; pendingReviews: number; rating: number; reviewsThisMonth: number };
  pendingReviews: ReviewQueueItem[];
  strugglingStudents: StudentRosterItem[];
  todaySchedule: MentorSession[];
  pendingQuestions: MentorQuestion[];
}

export interface ProjectFile {
  id: string;
  filename: string;
  languageCode: string;
  content: string;
}

export interface ReviewComment {
  id: string;
  fileId: string | null;
  lineNumber: number;
  text: string;
  authorName: string;
  createdAt: string;
}

export interface ProjectDetail {
  id: string;
  title: string;
  studentName: string;
  languageCode: string;
  complexity: ProjectComplexity;
  status: ProjectStatus;
  submittedAt: string;
  files: ProjectFile[];
  comments: ReviewComment[];
}

export interface ReviewResult {
  projectId: string;
  reviewId: string;
  decision: ReviewDecision;
  reviewedAt: string;
}

export interface AiAnalysis {
  summary: string;
  findings: { line: number; severity: 'info' | 'warn' | 'error'; note: string }[];
}

/* ───────────────────────── Enterprise (§9) ───────────────────────── */
export interface Talent {
  id: string;
  name: string;
  handle: string;
  initials: string;
  title: string;
  level: number;
  levelTitle: string;
  xp: number;
  completionPct: number;
  matchPct: number;
  isAvailableForHire: boolean;
  color: string;
  skills: Skill[];
  badgesCount: number;
  certificatesCount: number;
}

export interface SponsoredChallenge {
  id: string;
  title: string;
  participantsCount: number;
  submissionsCount: number;
  deadlineAt: string;
  status: SponsoredStatus;
  color: string;
}

export interface FunnelStage {
  stage: string;
  count: number;
  relativeWidthPct: number;
}

export interface EnterpriseDashboard {
  stats: { talentInIncubator: number; matching: number; shortlist: number; activeChallenges: number };
  recommendedTalent: Talent[];
  sponsoredChallenges: SponsoredChallenge[];
  hiringFunnel: FunnelStage[];
}

export interface ShortlistItem {
  shortlistId: string;
  talentUserId: string;
  name: string;
  initials: string;
  matchPct: number;
  note: string | null;
  addedAt: string;
}

export interface EnterpriseMember {
  id: string;
  name: string;
  email: string;
  seatRole: string;
  status: string;
}

export interface ShortlistResult {
  shortlistId: string;
  talentUserId: string;
}

/* ───────────────────────── Teams (§9) ───────────────────────── */
export interface TeamPerformanceReport {
  teamId: string;
  membersCount: number;
  members: {
    userId: string;
    name: string;
    enrollments: number;
    avgProgressPct: number;
    completedPaths: number;
    lastActiveAt: string;
  }[];
}

/* ───────────────────────── Billing (§9) ───────────────────────── */
export interface Plan {
  code: PlanCode;
  name: string;
  tagline: string | null;
  priceCents: number;
  currency: string;
  billingCycle: BillingCycle;
  period: string;
  isPopular: boolean;
  isCurrent: boolean;
  features: string[];
}

export interface StoreCourse {
  id: string;
  title: string;
  languageCode: string;
  priceCents: number;
  oldPriceCents: number | null;
  currency: string;
  rating: number;
  hours: number;
  color: string;
  badge: CourseBadge;
}

export interface SubscriptionInfo {
  planCode: PlanCode;
  status: SubscriptionStatus;
  billingCycle: BillingCycle;
  renewsAt: string | null;
  cancelAtPeriodEnd: boolean;
}

export interface SubscriptionResult {
  subscriptionId: string;
  status: SubscriptionStatus;
  clientSecret?: string;
  checkoutUrl?: string;
}

export interface Order {
  id: string;
  courseId: string;
  courseTitle: string;
  amountCents: number;
  currency: string;
  status: OrderStatus;
  createdAt: string;
}

export interface OrderResult {
  orderId: string;
  status: OrderStatus;
  clientSecret?: string;
  checkoutUrl?: string;
}

/* ───────────────────────── Admin (§9, §10) ───────────────────────── */
export interface AdminDashboard {
  kpis: {
    mrrCents: number; mrrDeltaPct: number;
    totalUsers: number; usersDelta: number;
    dau: number; dauDeltaPct: number;
    churnPct: number; churnDeltaPct: number;
  };
  revenueGrowthPct: number;
  revenueMonthly: { year: number; month: number; mrrCents: number }[];
  planSplit: { planCode: PlanCode; name: string; count: number; pct: number }[];
  recentSignups: { id: string; name: string; email: string; planCode: PlanCode | null; role: Role; joinedAt: string }[];
  serviceHealth: ServiceHealth[];
}

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  status: UserStatus;
  planCode: PlanCode | null;
  joinedAt: string;
  lastActiveAt: string | null;
}

export interface AdminPath {
  id: string;
  slug: string;
  title: string;
  languageCode: string;
  level: Level;
  status: ContentStatus;
  coursesCount: number;
  learnersCount: number;
  rating: number | null;
  modulesCount?: number;
}

/* ───────────────────────── Content authoring & approval ───────────────── */
export type ContentStatus = 'draft' | 'pending_approval' | 'published';

export interface AuthoredPath {
  id: string;
  slug: string;
  title: string;
  status: ContentStatus;
  modulesCount: number;
  lessonsCount: number;
  reviewNote: string | null;
}

export interface UploadedVideo {
  url: string;
  assetId: string;
  sizeBytes: number;
  provider: 'file';
}

export interface LessonTestInput { name: string; matcher?: string; weight?: number; sort?: number; }
export interface LessonInput {
  title: string; type: LessonType; durationMinutes: number; sort: number;
  videoUrl?: string; videoProvider?: 'file' | 'youtube' | 'vimeo' | 'hls';
  starterCode?: string; instructionsMd?: string; hintMd?: string; tests?: LessonTestInput[];
}
export interface ModuleInput { title: string; sort: number; isLockedByDefault: boolean; lessons: LessonInput[]; }
export interface CreatePathTree {
  title: string; languageCode: string; level: Level; slug?: string; blurb?: string;
  estimatedHours: number; color?: string; tags?: string[]; modules: ModuleInput[];
}

export interface ServiceHealth {
  name: string;
  status: ServiceStatus;
  uptimePct: number;
  latencyMs: number;
  loadPct: number;
}

export interface InfraMetrics {
  cpu: number;
  ram: number;
  rps: number;
  containers: { active: number; total: number };
}

export interface ReportExport {
  exportId: string;
  status: 'pending' | 'ready' | 'failed';
  downloadUrl: string | null;
}

/* ───────────────────────── Search (§9) ───────────────────────── */
export interface SearchResults {
  paths: PathListItem[];
  challenges: Challenge[];
  posts: Post[];
  users: { id: string; name: string; handle: string; initials: string }[];
  tookMs: number;
}

export interface SearchSuggestions {
  suggestions: string[];
}

/* ───────────────────────── AI tutor (§9, §10 SSE) ───────────────────── */
export interface AiTutorToken {
  type: 'token';
  text: string;
}
export interface AiTutorDone {
  type: 'done';
  hintStep: number;
  messageId?: string;
}
export type AiTutorEvent = AiTutorToken | AiTutorDone;

/* ───────────────────────── Request DTOs ───────────────────────── */
export interface RegisterRequest { name: string; email: string; password: string; handle?: string }
export interface LoginRequest { email: string; password: string }
export interface CodeRequest { sourceCode: string; languageCode: string }
export interface CreatePostRequest { type: PostType; languageCode?: string; title: string; body: string; topics?: string[] }
export interface ReplyRequest { body: string }
export interface SolveRequest { acceptedReplyId?: string }
export interface ProfileUpdateRequest {
  name?: string; handle?: string; avatarUrl?: string; accentColor?: string; isAvailableForHire?: boolean;
}
export interface ReviewRequest {
  ratingStructure: number; ratingCodeQuality: number; ratingFunctionality: number;
  generalNote?: string; decision: ReviewDecision;
}
export interface CommentRequest { fileId?: string; lineNumber: number; text: string }
export interface AnswerRequest { body: string }
export interface CreateSessionRequest {
  type: SessionType; title: string; studentId?: string; scheduledAt: string; durationMinutes: number;
}
export interface ShortlistRequest { talentUserId: string; note?: string }
export interface SponsoredChallengeRequest {
  title: string; languageCode?: string; description: string; prize?: string; deadlineAt: string;
}
export interface InviteMemberRequest { email: string; seatRole?: string }
export interface SubscriptionRequest { planCode: PlanCode; billingCycle: BillingCycle; paymentMethodId?: string }
export interface CancelSubscriptionRequest { atPeriodEnd?: boolean }
export interface OrderRequest { courseId: string; paymentMethodId?: string }
export interface AiTutorRequest { lessonId: string; sourceCode: string; message?: string; hintStep?: number }
export interface AdminUserUpdateRequest { status?: UserStatus; planCode?: PlanCode; role?: Role }
export interface CreatePathRequest {
  title: string; languageCode: string; level: Level; slug?: string;
  blurb?: string; estimatedHours: number; coursesCount?: number; color?: string; tags?: string[];
}
export interface ReportExportRequest { type: string; range?: string; format: 'pdf' | 'csv' }
