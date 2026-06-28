import { describe, it, expect } from 'vitest';
import { ApiError, isApiError, networkError, toApiError } from './problem';

describe('ApiError', () => {
  it('exposes status/code and is()/fieldError()', () => {
    const e = new ApiError({ type: '', title: '', status: 422, code: 'validation_failed', detail: 'bad', traceId: 't', errors: { email: ['must be valid'] } });
    expect(e.status).toBe(422);
    expect(e.is('validation_failed')).toBe(true);
    expect(e.is('not_found')).toBe(false);
    expect(e.fieldError('email')).toBe('must be valid');
    expect(isApiError(e)).toBe(true);
  });

  it('networkError has code network_error and status 0', () => {
    const e = networkError();
    expect(e.code).toBe('network_error');
    expect(e.status).toBe(0);
    expect(isApiError(e)).toBe(true);
  });

  it('toApiError maps a problem+json body', async () => {
    const res = new Response(JSON.stringify({ code: 'conflict', status: 409, detail: 'dup' }), { status: 409, headers: { 'content-type': 'application/json' } });
    const e = await toApiError(res);
    expect(e.code).toBe('conflict');
    expect(e.status).toBe(409);
    expect(e.detail).toBe('dup');
  });

  it('toApiError falls back when body is not JSON', async () => {
    const res = new Response('oops', { status: 500 });
    const e = await toApiError(res);
    expect(e.status).toBe(500);
    expect(e.code).toBe('internal_error');
  });

  it('toApiError maps status → code when code is absent', async () => {
    const res = new Response('{}', { status: 403, headers: { 'content-type': 'application/json' } });
    const e = await toApiError(res);
    expect(e.code).toBe('forbidden');
  });
});
