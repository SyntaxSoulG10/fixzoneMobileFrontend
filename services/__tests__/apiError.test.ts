import { ApiError, getErrorMessage, isApiError, isSessionExpired } from '../apiError';

describe('ApiError helpers', () => {
  it('isApiError narrows ApiError instances only', () => {
    expect(isApiError(new ApiError('boom', 'HTTP', 500))).toBe(true);
    expect(isApiError(new Error('boom'))).toBe(false);
  });

  it('isSessionExpired detects both ApiError and legacy errors', () => {
    expect(isSessionExpired(new ApiError('SESSION_EXPIRED', 'SESSION_EXPIRED', 401))).toBe(true);
    expect(isSessionExpired(new Error('SESSION_EXPIRED'))).toBe(true);
    expect(isSessionExpired(new ApiError('Not found', 'HTTP', 404))).toBe(false);
    expect(isSessionExpired(undefined)).toBe(false);
  });

  it('getErrorMessage prefers the error message and falls back otherwise', () => {
    expect(getErrorMessage(new Error('Network down'))).toBe('Network down');
    expect(getErrorMessage('plain string')).toBe('plain string');
    expect(getErrorMessage({}, 'Fallback')).toBe('Fallback');
  });
});
