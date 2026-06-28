/** Admin portal: dashboard, users, content authoring, infra, reports (contract §9 Admin). */
import { http } from '../client';
import type {
  AdminDashboard, Page, AdminUser, AdminPath, ServiceHealth, InfraMetrics, ReportExport,
  AdminUserUpdateRequest, CreatePathRequest, ReportExportRequest,
} from '../types';

export const adminApi = {
  dashboard: () => http.get<AdminDashboard>('/admin/dashboard'),

  // Users (offset-paginated)
  users: (params?: { q?: string; role?: string; status?: string; plan?: string; page?: number; pageSize?: number }) =>
    http.get<Page<AdminUser>>('/admin/users', { query: params }),
  user: (id: string) => http.get<AdminUser>(`/admin/users/${id}`),
  updateUser: (id: string, body: AdminUserUpdateRequest) => http.patch<AdminUser>(`/admin/users/${id}`, body),

  // Content authoring: path → modules → lessons → tests (no course entity)
  paths: (status?: 'draft' | 'published') => http.get<AdminPath[]>('/admin/paths', { query: { status } }),
  createPath: (body: CreatePathRequest) => http.post<AdminPath>('/admin/paths', body),
  updatePath: (id: string, body: Partial<CreatePathRequest>) => http.patch<AdminPath>(`/admin/paths/${id}`, body),
  publishPath: (id: string) => http.post<AdminPath>(`/admin/paths/${id}/publish`),
  createModule: (pathId: string, body: { title: string; sort?: number }) =>
    http.post<{ id: string }>(`/admin/paths/${pathId}/modules`, body),
  updateModule: (id: string, body: { title?: string; sort?: number }) => http.patch<void>(`/admin/modules/${id}`, body),
  deleteModule: (id: string) => http.del<void>(`/admin/modules/${id}`),
  createLesson: (moduleId: string, body: Record<string, unknown>) =>
    http.post<{ id: string }>(`/admin/modules/${moduleId}/lessons`, body),
  updateLesson: (id: string, body: Record<string, unknown>) => http.patch<void>(`/admin/lessons/${id}`, body),
  deleteLesson: (id: string) => http.del<void>(`/admin/lessons/${id}`),
  createTest: (lessonId: string, body: Record<string, unknown>) =>
    http.post<{ id: string }>(`/admin/lessons/${lessonId}/tests`, body),
  deleteTest: (id: string) => http.del<void>(`/admin/tests/${id}`),

  // Infra & reports
  infraMetrics: () => http.get<InfraMetrics>('/admin/infra/metrics'),
  services: () => http.get<ServiceHealth[]>('/admin/services'),
  exportReport: (body: ReportExportRequest) => http.post<ReportExport>('/admin/reports/export', body),
  reportStatus: (exportId: string) => http.get<ReportExport>(`/admin/reports/${exportId}`),
};
