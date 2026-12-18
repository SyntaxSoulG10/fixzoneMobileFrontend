export type ApiErrorCode = 'NETWORK' | 'SESSION_EXPIRED' | 'HTTP';

/**
 * Error thrown by `request()` for every failed API call.
 * `message` is kept human-readable (and equals 'SESSION_EXPIRED' for expired
 * sessions) so existing `e.message` checks keep working.
 */
export class ApiError extends Error {
  readonly code: ApiErrorCode;
  /** HTTP status, or 0 for network failures. */
  readonly status: number;
  /** Parsed response body, if any. */
  readonly body?: unknown;

  constructor(message: string, code: ApiErrorCode, status = 0, body?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
    this.body = body;
  }
}

export function isApiError(e: unknown): e is ApiError {
  return e instanceof ApiError;
}

export function isSessionExpired(e: unknown): boolean {
  return isApiError(e) ? e.code === 'SESSION_EXPIRED' : (e as Error | undefined)?.message === 'SESSION_EXPIRED';
}

/** Best-effort user-facing message for any thrown value. */
export function getErrorMessage(e: unknown, fallback = 'Something went wrong'): string {
  if (e instanceof Error && e.message) return e.message;
  if (typeof e === 'string' && e) return e;
  return fallback;
}
