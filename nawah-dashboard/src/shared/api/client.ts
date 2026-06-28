/**
 * Core HTTP client (contract §1, §2, §3, §5, §7).
 *
 * Responsibilities:
 *  - Base URL + /api/v1 prefixing, query serialization.
 *  - Bearer access token, JSON content negotiation.
 *  - X-Correlation-Id on every request; Idempotency-Key on demand (§7).
 *  - problem+json parsing -> throws ApiError (§5).
 *  - 401 -> single-flight refresh (§3) -> retry once.
 *  - credentials: "include" so the httpOnly refresh cookie always flows.
 */
import { authStore } from './auth-store';
import { ApiError, toApiError, networkError } from './problem';
import type { RefreshResult } from './types';

const ORIGIN = (import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:5197').replace(/\/+$/, '');
export const API_BASE = `${ORIGIN}/api/v1`;
/** ws://host or wss://host, used by realtime.ts. */
export const WS_BASE = `${ORIGIN.replace(/^http/, 'ws')}/ws/v1`;

type QueryValue = string | number | boolean | null | undefined | (string | number)[];

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  body?: unknown;
  query?: Record<string, QueryValue>;
  /** Attach the bearer access token. Default: true. Set false for anonymous endpoints. */
  auth?: boolean;
  /** Send an Idempotency-Key (billing). Pass a stable UUID per logical attempt. */
  idempotencyKey?: string;
  signal?: AbortSignal;
  /** Internal: prevents infinite refresh loops. */
  _isRetry?: boolean;
}

function uuid(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

function buildQuery(query?: Record<string, QueryValue>): string {
  if (!query) return '';
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(query)) {
    if (v === undefined || v === null || v === '') continue;
    sp.set(k, Array.isArray(v) ? v.join(',') : String(v));
  }
  const s = sp.toString();
  return s ? `?${s}` : '';
}

/* ── single-flight refresh (§3) ───────────────────────────────────────── */
let refreshInFlight: Promise<string | null> | null = null;

export function refreshAccessToken(): Promise<string | null> {
  if (!refreshInFlight) {
    refreshInFlight = fetch(`${API_BASE}/auth/refresh`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'X-Correlation-Id': uuid() },
    })
      .then(async (res) => {
        if (!res.ok) {
          authStore.clear();
          return null;
        }
        const data = (await res.json()) as RefreshResult;
        authStore.set(data.accessToken);
        return data.accessToken;
      })
      .catch(() => {
        authStore.clear();
        return null;
      })
      .finally(() => {
        refreshInFlight = null;
      });
  }
  return refreshInFlight;
}

/** Mint an access token from the refresh cookie on app start. Returns true if signed in. */
export async function bootstrapAuth(): Promise<boolean> {
  const token = await refreshAccessToken();
  return token !== null;
}

/* ── the request core ─────────────────────────────────────────────────── */
async function raw(path: string, opts: RequestOptions): Promise<Response> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
    'X-Correlation-Id': uuid(),
  };
  if (opts.body !== undefined) headers['Content-Type'] = 'application/json';
  if (opts.idempotencyKey) headers['Idempotency-Key'] = opts.idempotencyKey;

  const useAuth = opts.auth !== false;
  if (useAuth) {
    const token = authStore.get();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  return fetch(`${API_BASE}${path}${buildQuery(opts.query)}`, {
    method: opts.method ?? 'GET',
    headers,
    credentials: 'include',
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
    signal: opts.signal,
  });
}

/**
 * Typed request. Resolves the JSON body (or `undefined` for 204).
 * Throws {@link ApiError} on any non-2xx.
 */
export async function request<T>(path: string, opts: RequestOptions = {}): Promise<T> {
  let res: Response;
  try {
    res = await raw(path, opts);
  } catch {
    throw networkError();
  }

  // 401 -> try a single silent refresh, then retry the original call once.
  if (res.status === 401 && opts.auth !== false && !opts._isRetry) {
    const token = await refreshAccessToken();
    if (token) {
      try {
        res = await raw(path, { ...opts, _isRetry: true });
      } catch {
        throw networkError();
      }
    }
  }

  if (!res.ok) throw await toApiError(res);
  if (res.status === 204) return undefined as T;

  const ct = res.headers.get('content-type') ?? '';
  if (ct.includes('application/json')) return (await res.json()) as T;
  return undefined as T;
}

/** Fetch a binary resource (PDF download etc.) as a Blob, with the same auth/refresh handling. */
export async function requestBlob(path: string, opts: RequestOptions = {}): Promise<Blob> {
  let res: Response;
  try {
    res = await raw(path, opts);
    if (res.status === 401 && opts.auth !== false && !opts._isRetry) {
      const token = await refreshAccessToken();
      if (token) res = await raw(path, { ...opts, _isRetry: true });
    }
  } catch {
    throw networkError();
  }
  if (!res.ok) throw await toApiError(res);
  return res.blob();
}

/**
 * Upload multipart/form-data (file upload). Do NOT set Content-Type — the browser
 * sets the multipart boundary. Same bearer + 401→refresh→retry handling.
 */
export async function uploadMultipart<T>(path: string, form: FormData): Promise<T> {
  const send = (isRetry: boolean) => {
    const headers: Record<string, string> = { Accept: 'application/json', 'X-Correlation-Id': uuid() };
    const token = authStore.get();
    if (token) headers.Authorization = `Bearer ${token}`;
    void isRetry;
    return fetch(`${API_BASE}${path}`, { method: 'POST', headers, credentials: 'include', body: form });
  };
  let res: Response;
  try {
    res = await send(false);
    if (res.status === 401) {
      const token = await refreshAccessToken();
      if (token) res = await send(true);
    }
  } catch {
    throw networkError();
  }
  if (!res.ok) throw await toApiError(res);
  return res.json() as Promise<T>;
}

/** Convenience verbs. */
export const http = {
  get: <T>(path: string, opts?: RequestOptions) => request<T>(path, { ...opts, method: 'GET' }),
  post: <T>(path: string, body?: unknown, opts?: RequestOptions) =>
    request<T>(path, { ...opts, method: 'POST', body }),
  patch: <T>(path: string, body?: unknown, opts?: RequestOptions) =>
    request<T>(path, { ...opts, method: 'PATCH', body }),
  del: <T>(path: string, opts?: RequestOptions) => request<T>(path, { ...opts, method: 'DELETE' }),
};

export { ApiError };
export { uuid as newUuid };
