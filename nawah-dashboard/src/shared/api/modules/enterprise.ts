/** Enterprise portal + teams (contract §9 Enterprise, Teams). */
import { http } from '../client';
import type {
  EnterpriseDashboard, Page, Talent, ShortlistItem, ShortlistResult, SponsoredChallenge,
  EnterpriseMember, FunnelStage, TeamPerformanceReport, ShortlistRequest,
  SponsoredChallengeRequest, InviteMemberRequest,
} from '../types';

export const enterpriseApi = {
  dashboard: () => http.get<EnterpriseDashboard>('/enterprise/dashboard'),

  talent: (params?: { q?: string; skill?: string; cursor?: string }) =>
    http.get<Page<Talent>>('/enterprise/talent', { query: params }),
  talentDetail: (id: string) => http.get<Talent>(`/enterprise/talent/${id}`),

  shortlist: () => http.get<ShortlistItem[]>('/enterprise/shortlist'),
  addToShortlist: (body: ShortlistRequest) => http.post<ShortlistResult>('/enterprise/shortlist', body),
  removeFromShortlist: (talentUserId: string) => http.del<void>(`/enterprise/shortlist/${talentUserId}`),

  challenges: () => http.get<SponsoredChallenge[]>('/enterprise/challenges'),
  createChallenge: (body: SponsoredChallengeRequest) => http.post<SponsoredChallenge>('/enterprise/challenges', body),

  members: () => http.get<EnterpriseMember[]>('/enterprise/members'),
  inviteMember: (body: InviteMemberRequest) => http.post<EnterpriseMember>('/enterprise/members/invite', body),
  removeMember: (id: string) => http.del<void>(`/enterprise/members/${id}`),

  hiringFunnel: () => http.get<FunnelStage[]>('/enterprise/hiring-funnel'),
};

export const teamsApi = {
  performanceReport: (teamId: string) =>
    http.get<TeamPerformanceReport>(`/teams/${teamId}/reports/performance`),
};
