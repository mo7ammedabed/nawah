/** Paths, lessons, sandbox submissions (contract §9 Paths, Lessons & submissions). */
import { http } from '../client';
import type {
  PathListItem, PathDetail, EnrollmentResult,
  Lesson, RunAccepted, Submission, LessonSubmitResult, CodeRequest,
} from '../types';

export const pathsApi = {
  list: (filter?: 'enrolled', level?: 'beginner' | 'intermediate' | 'advanced') =>
    http.get<PathListItem[]>('/paths', { auth: false, query: { filter, level } }),
  detail: (slug: string) => http.get<PathDetail>(`/paths/${slug}`, { auth: false }),
  enroll: (slug: string) => http.post<EnrollmentResult>(`/paths/${slug}/enroll`),
};

export const lessonsApi = {
  get: (id: string) => http.get<Lesson>(`/lessons/${id}`),
  /** Async sandbox run — returns 202 + submissionId. Stream results via openSubmissionStream(). */
  run: (id: string, body: CodeRequest) => http.post<RunAccepted>(`/lessons/${id}/run`, body),
  /** Final submit — awards XP once when all tests pass. */
  submit: (id: string, body: CodeRequest) => http.post<LessonSubmitResult>(`/lessons/${id}/submit`, body),
  submission: (id: string) => http.get<Submission>(`/submissions/${id}`),
};
