/** Auth & session service (contract §9 Auth). */
import { http, refreshAccessToken } from '../client';
import { authStore } from '../auth-store';
import type { AuthResult, LoginRequest, RegisterRequest } from '../types';

export const authApi = {
  async register(body: RegisterRequest): Promise<AuthResult> {
    const res = await http.post<AuthResult>('/auth/register', body, { auth: false });
    authStore.set(res.accessToken);
    return res;
  },

  async login(body: LoginRequest): Promise<AuthResult> {
    const res = await http.post<AuthResult>('/auth/login', body, { auth: false });
    authStore.set(res.accessToken);
    return res;
  },

  /** Server revokes the refresh family + clears the cookie; we drop the in-memory token. */
  async logout(): Promise<void> {
    try {
      await http.post<void>('/auth/logout');
    } finally {
      authStore.clear();
    }
  },

  /** Manual refresh (the client also does this automatically on 401). */
  refresh: refreshAccessToken,

  oauthStartUrl(provider: 'google' | 'github', redirect?: string): string {
    const q = redirect ? `?redirect=${encodeURIComponent(redirect)}` : '';
    return `/api/v1/auth/oauth/${provider}/start${q}`;
  },

  verifyRequest: () => http.post<{ token?: string }>('/auth/verify/request'),
  verifyConfirm: (token: string) => http.post<void>('/auth/verify/confirm', { token }, { auth: false }),
  passwordForgot: (email: string) => http.post<{ token?: string }>('/auth/password/forgot', { email }, { auth: false }),
  passwordReset: (token: string, password: string) =>
    http.post<void>('/auth/password/reset', { token, password }, { auth: false }),
};
