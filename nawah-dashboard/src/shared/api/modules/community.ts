/** Community feed, posts, replies, topics, mentor follow (contract §9 Community). */
import { http } from '../client';
import type {
  Page, Post, Reply, LikeToggle, FollowToggle, TrendingTopic, ActiveMentor,
  CreatePostRequest, ReplyRequest, SolveRequest,
} from '../types';

export const communityApi = {
  posts: (params?: { type?: string; sort?: 'recent' | 'top'; cursor?: string; limit?: number }) =>
    http.get<Page<Post>>('/community/posts', { auth: false, query: params }),
  createPost: (body: CreatePostRequest) => http.post<Post>('/community/posts', body),
  post: (id: string) => http.get<Post>(`/community/posts/${id}`, { auth: false }),
  replies: (id: string, cursor?: string) =>
    http.get<Page<Reply>>(`/community/posts/${id}/replies`, { auth: false, query: { cursor } }),
  reply: (id: string, body: ReplyRequest) => http.post<Reply>(`/community/posts/${id}/replies`, body),
  like: (id: string) => http.post<LikeToggle>(`/community/posts/${id}/like`),
  unlike: (id: string) => http.del<LikeToggle>(`/community/posts/${id}/like`),
  solve: (id: string, body: SolveRequest = {}) => http.post<Post>(`/community/posts/${id}/solve`, body),
  share: (id: string) => http.post<{ shareUrl: string }>(`/community/posts/${id}/share`),
  trendingTopics: (limit?: number) =>
    http.get<TrendingTopic[]>('/community/topics/trending', { auth: false, query: { limit } }),
  activeMentors: (limit?: number) =>
    http.get<ActiveMentor[]>('/community/mentors/active', { auth: false, query: { limit } }),
  follow: (mentorId: string) => http.post<FollowToggle>(`/mentors/${mentorId}/follow`),
  unfollow: (mentorId: string) => http.del<FollowToggle>(`/mentors/${mentorId}/follow`),
};
