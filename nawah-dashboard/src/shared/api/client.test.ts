import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { http, request } from './client';
import { authStore } from './auth-store';
import { ApiError } from './problem';

const json = (body: unknown, init: ResponseInit = {}) =>
  new Response(JSON.stringify(body), { status: 200, headers: { 'content-type': 'application/json' }, ...init });

beforeEach(() => authStore.clear());
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

describe('client.request', () => {
  it('GET attaches the bearer token, credentials, and parses JSON', async () => {
    authStore.set('tok');
    const fetchMock = vi.fn().mockResolvedValue(json({ ok: 1 }));
    vi.stubGlobal('fetch', fetchMock);

    const data = await http.get('/me');
    expect(data).toEqual({ ok: 1 });
    const [url, opts] = fetchMock.mock.calls[0];
    expect(url).toMatch(/\/api\/v1\/me$/);
    expect(opts.headers.Authorization).toBe('Bearer tok');
    expect(opts.credentials).toBe('include');
    expect(opts.headers['X-Correlation-Id']).toBeTruthy();
  });

  it('serializes query params and skips undefined/empty', async () => {
    const fetchMock = vi.fn().mockResolvedValue(json([]));
    vi.stubGlobal('fetch', fetchMock);
    await request('/paths', { auth: false, query: { level: 'beginner', filter: undefined, tags: ['a', 'b'] } });
    const url = fetchMock.mock.calls[0][0] as string;
    expect(url).toContain('level=beginner');
    expect(url).not.toContain('filter=');
    expect(url).toContain('tags=a%2Cb');
  });

  it('on 401 refreshes once then retries with the new token', async () => {
    authStore.set('old');
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response('', { status: 401 }))                                  // original
      .mockResolvedValueOnce(json({ accessToken: 'new', expiresAt: '', tokenType: 'bearer' }))   // refresh
      .mockResolvedValueOnce(json({ ok: 2 }));                                                    // retry
    vi.stubGlobal('fetch', fetchMock);

    const data = await http.get('/me');
    expect(data).toEqual({ ok: 2 });
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(authStore.get()).toBe('new');
  });

  it('throws ApiError on 4xx', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ code: 'not_found', status: 404, detail: 'x' }), { status: 404, headers: { 'content-type': 'application/json' } }),
    ));
    await expect(http.get('/x', { auth: false })).rejects.toBeInstanceOf(ApiError);
  });

  it('wraps a network failure as ApiError(network_error)', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    await expect(http.get('/x', { auth: false })).rejects.toMatchObject({ code: 'network_error' });
  });

  it('returns undefined for 204', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 204 })));
    await expect(http.post('/auth/logout')).resolves.toBeUndefined();
  });
});
