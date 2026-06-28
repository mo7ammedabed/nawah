/** Content authoring & approval (contract: Dashboard authoring guide). */
import { http, uploadMultipart } from '../client';
import type { AuthoredPath, UploadedVideo, CreatePathTree, AdminPath } from '../types';

export const contentApi = {
  // Mentor / author (permission: content.author)
  myPaths: () => http.get<AuthoredPath[]>('/content/paths/mine'),
  createPath: (tree: CreatePathTree) => http.post<AuthoredPath>('/content/paths', tree),
  submitPath: (id: string) => http.post<AuthoredPath>(`/content/paths/${id}/submit`),
  uploadVideo: (file: File) => {
    const form = new FormData();
    form.append('file', file);
    return uploadMultipart<UploadedVideo>('/content/media/videos', form);
  },

  // Admin reviewer (permission: paths.publish)
  approvalQueue: () => http.get<AdminPath[]>('/admin/paths', { query: { status: 'pending_approval' } }),
  approve: (id: string) => http.post<AdminPath>(`/admin/paths/${id}/publish`),
  reject: (id: string, note: string) => http.post<AuthoredPath>(`/admin/paths/${id}/reject`, { note }),
};
