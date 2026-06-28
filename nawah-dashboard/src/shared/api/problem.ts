/**
 * RFC 7807 problem+json error model (contract §5).
 * Always branch on `code` (stable, machine-readable) — never on `detail` (localized).
 */

export type ErrorCode =
  | 'validation_failed'
  | 'unauthorized'
  | 'forbidden'
  | 'not_found'
  | 'conflict'
  | 'email_taken'
  | 'handle_taken'
  | 'invalid_credentials'
  | 'account_suspended'
  | 'token_revoked'
  | 'token_expired'
  | 'refresh_reuse_detected'
  | 'already_enrolled'
  | 'not_enrolled'
  | 'daily_challenge_limit_reached'
  | 'plan_feature_locked'
  | 'ai_quota_exceeded'
  | 'already_shortlisted'
  | 'seat_limit_exceeded'
  | 'hackathon_not_live'
  | 'already_joined'
  | 'review_not_assigned'
  | 'cannot_purchase_current_plan'
  | 'invalid_signature'
  | 'network_error'
  | 'internal_error'
  // forward-compatible: backend may add codes the client doesn't know yet.
  | (string & {});

export interface ProblemDetails {
  type: string;
  title: string;
  status: number;
  code: ErrorCode;
  detail: string;
  traceId: string;
  /** Present only on 422. Maps camelCase field name -> messages. */
  errors?: Record<string, string[]>;
}

/** Thrown by the client for any non-2xx response. */
export class ApiError extends Error {
  readonly status: number;
  readonly code: ErrorCode;
  readonly detail: string;
  readonly traceId: string;
  readonly errors?: Record<string, string[]>;

  constructor(problem: ProblemDetails) {
    super(problem.detail || problem.title || problem.code);
    this.name = 'ApiError';
    this.status = problem.status;
    this.code = problem.code;
    this.detail = problem.detail;
    this.traceId = problem.traceId;
    this.errors = problem.errors;
  }

  /** True if this error carries the given machine code. */
  is(code: ErrorCode): boolean {
    return this.code === code;
  }

  /** First validation message for a field, if any (422 only). */
  fieldError(field: string): string | undefined {
    return this.errors?.[field]?.[0];
  }
}

export function isApiError(e: unknown): e is ApiError {
  return e instanceof ApiError;
}

/** Build an ApiError for a transport failure (fetch rejected — server unreachable, CORS, offline). */
export function networkError(): ApiError {
  return new ApiError({
    type: 'about:blank',
    title: 'Network error',
    status: 0,
    code: 'network_error',
    detail: 'تعذّر الاتصال بالخادم. تأكّد من تشغيل واجهة الـ API.',
    traceId: '',
  });
}

/** Build an ApiError from a Response, tolerating non-problem bodies. */
export async function toApiError(res: Response): Promise<ApiError> {
  let body: Partial<ProblemDetails> = {};
  try {
    body = await res.json();
  } catch {
    /* non-JSON error body */
  }
  return new ApiError({
    type: body.type ?? 'about:blank',
    title: body.title ?? res.statusText,
    status: body.status ?? res.status,
    code: (body.code as ErrorCode) ?? mapStatusToCode(res.status),
    detail: body.detail ?? res.statusText,
    traceId: body.traceId ?? '',
    errors: body.errors,
  });
}

function mapStatusToCode(status: number): ErrorCode {
  switch (status) {
    case 401: return 'unauthorized';
    case 403: return 'forbidden';
    case 404: return 'not_found';
    case 409: return 'conflict';
    case 422: return 'validation_failed';
    default: return 'internal_error';
  }
}
