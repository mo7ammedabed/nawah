/** Current user, profile, notifications, certificates, public users (contract §9 Me/Profile/Users). */
import { http, requestBlob } from '../client';
import type {
  CurrentUser, StudentDashboard, ActivityResponse, Skill, Badge, Certificate,
  SubscriptionInfo, Order, Session, Notification, Page, ProfileUpdateRequest, User,
  PublicProfile, CertificateVerification,
} from '../types';

export const meApi = {
  current: () => http.get<CurrentUser>('/me'),
  dashboard: () => http.get<StudentDashboard>('/me/dashboard'),
  activity: (range: 'week' | 'year' = 'week') => http.get<ActivityResponse>('/me/activity', { query: { range } }),
  skills: () => http.get<Skill[]>('/me/skills'),
  badges: () => http.get<Badge[]>('/me/badges'),
  certificates: () => http.get<Certificate[]>('/me/certificates'),
  subscription: () => http.get<SubscriptionInfo>('/me/subscription'),
  orders: (cursor?: string) => http.get<Page<Order>>('/me/orders', { query: { cursor } }),
  sessions: () => http.get<Session[]>('/me/sessions'),
  revokeAllSessions: () => http.post<{ revoked: number }>('/me/sessions/revoke-all'),
  updateProfile: (body: ProfileUpdateRequest) => http.patch<User>('/me/profile', body),

  notifications: (status: 'all' | 'unread' = 'all', cursor?: string) =>
    http.get<Page<Notification>>('/me/notifications', { query: { status, cursor } }),
  unreadCount: () => http.get<{ count: number }>('/me/notifications/unread-count'),
  markRead: (id: string) => http.post<void>(`/me/notifications/${id}/read`),
  markAllRead: () => http.post<{ updated: number }>('/me/notifications/read-all'),
};

export const usersApi = {
  profile: (handle: string) => http.get<PublicProfile>(`/users/${handle}`, { auth: false }),
  skills: (handle: string) => http.get<Skill[]>(`/users/${handle}/skills`, { auth: false }),
  badgeCatalog: () => http.get<Badge[]>('/badges', { auth: false }),
  certificateDownload: (id: string) => requestBlob(`/certificates/${id}/download`),
  verifyCertificate: (code: string) =>
    http.get<CertificateVerification>('/certificates/verify', { auth: false, query: { code } }),
};
