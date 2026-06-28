/** Challenges, leaderboard, hackathons (contract §9). */
import { http } from '../client';
import type {
  Challenge, ChallengeSubmitResult, CodeRequest, Page, LeaderboardRow,
  Hackathon, JoinHackathonResult,
} from '../types';

export const challengesApi = {
  list: (params?: { difficulty?: 'easy' | 'medium' | 'hard'; languageCode?: string; daily?: boolean }) =>
    http.get<Challenge[]>('/challenges', { auth: false, query: params }),
  daily: () => http.get<Challenge>('/challenges/daily', { auth: false }),
  detail: (id: string) => http.get<Challenge>(`/challenges/${id}`, { auth: false }),
  submit: (id: string, body: CodeRequest) => http.post<ChallengeSubmitResult>(`/challenges/${id}/submit`, body),
};

export const leaderboardApi = {
  list: (period: 'weekly' | 'all_time' = 'weekly', around: 'me' | undefined = 'me', cursor?: string) =>
    http.get<Page<LeaderboardRow>>('/leaderboard', { query: { period, around, cursor } }),
};

export const hackathonsApi = {
  list: (status?: 'scheduled' | 'live' | 'ended') =>
    http.get<Hackathon[]>('/hackathons', { auth: false, query: { status } }),
  join: (id: string) => http.post<JoinHackathonResult>(`/hackathons/${id}/join`),
  remind: (id: string) => http.post<void>(`/hackathons/${id}/remind`),
};
