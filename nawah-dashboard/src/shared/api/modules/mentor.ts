/** Mentor portal: dashboard, roster, reviews, comments, questions, schedule (contract §9 Mentor). */
import { http } from '../client';
import type {
  MentorDashboard, Page, StudentRosterItem, ReviewQueueItem, ProjectDetail, ReviewComment,
  ReviewResult, MentorQuestion, MentorSession, AiAnalysis,
  ReviewRequest, CommentRequest, AnswerRequest, CreateSessionRequest,
} from '../types';

export const mentorApi = {
  dashboard: () => http.get<MentorDashboard>('/mentor/dashboard'),

  students: (params?: { status?: 'active' | 'advanced' | 'struggling'; q?: string; cursor?: string }) =>
    http.get<Page<StudentRosterItem>>('/mentor/students', { query: params }),
  messageStudent: (id: string, body: string) =>
    http.post<{ sent: boolean }>(`/mentor/students/${id}/message`, { body }),

  reviews: (status?: string) => http.get<ReviewQueueItem[]>('/mentor/reviews', { query: { status } }),
  project: (id: string) => http.get<ProjectDetail>(`/projects/${id}`),
  submitReview: (id: string, body: ReviewRequest) => http.post<ReviewResult>(`/projects/${id}/review`, body),
  comments: (id: string) => http.get<ReviewComment[]>(`/projects/${id}/comments`),
  addComment: (id: string, body: CommentRequest) => http.post<ReviewComment>(`/projects/${id}/comments`, body),
  analyze: (id: string, focus?: string) => http.post<AiAnalysis>(`/projects/${id}/ai-analyze`, { focus }),

  questions: (status?: 'open' | 'answered', cursor?: string) =>
    http.get<Page<MentorQuestion>>('/mentor/questions', { query: { status, cursor } }),
  answerQuestion: (id: string, body: AnswerRequest) => http.post<{ answered: boolean }>(`/questions/${id}/answer`, body),

  schedule: (date?: string) => http.get<MentorSession[]>('/mentor/schedule', { query: { date } }),
  createSession: (body: CreateSessionRequest) => http.post<MentorSession>('/mentor/sessions', body),
};
