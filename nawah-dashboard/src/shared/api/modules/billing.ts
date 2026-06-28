/** Billing & store (contract §9 Billing). */
import { http, newUuid } from '../client';
import type {
  Plan, Page, StoreCourse, SubscriptionResult, SubscriptionInfo, OrderResult,
  SubscriptionRequest, CancelSubscriptionRequest, OrderRequest,
} from '../types';

export const billingApi = {
  plans: (billing: 'monthly' | 'yearly' = 'monthly') =>
    http.get<Plan[]>('/plans', { auth: false, query: { billing } }),
  storeCourses: (cursor?: string) =>
    http.get<Page<StoreCourse>>('/store/courses', { auth: false, query: { cursor } }),

  /** Subscribe/upgrade. Idempotency-Key prevents double-charge on retry (§7). */
  subscribe: (body: SubscriptionRequest, idempotencyKey: string = newUuid()) =>
    http.post<SubscriptionResult>('/billing/subscriptions', body, { idempotencyKey }),
  cancel: (body: CancelSubscriptionRequest = {}) =>
    http.post<SubscriptionInfo>('/billing/subscriptions/cancel', body),

  /** One-time course purchase. */
  buyCourse: (body: OrderRequest, idempotencyKey: string = newUuid()) =>
    http.post<OrderResult>('/billing/orders', body, { idempotencyKey }),
};
