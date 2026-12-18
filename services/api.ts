import { tokenStorage } from '../utils/tokenStorage';
import { logger } from '../utils/logger';
import { ApiError } from './apiError';

export { ApiError, isApiError, isSessionExpired, getErrorMessage } from './apiError';

export const BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'https://fixzone-backend.onrender.com/api';

// Global session expiration listener callback
type UnauthorizedListener = () => void;
let unauthorizedListener: UnauthorizedListener | null = null;

export function setUnauthorizedListener(listener: UnauthorizedListener | null) {
  unauthorizedListener = listener;
}

/**
 * Performs an API request. Responses are not cached here: read caching,
 * de-duplication and refetching are handled by React Query (see hooks/).
 */
export async function request<T>(endpoint: string, fetchOptions: RequestInit = {}): Promise<T> {
  const url = `${BASE_URL}${endpoint}`;
  const method = (fetchOptions.method || 'GET').toUpperCase();

  logger.debug(`[API Request] ${method} ${url}`);

  const token = await tokenStorage.get();

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((fetchOptions.headers as Record<string, string>) || {}),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  let response: Response;
  try {
    response = await fetch(url, {
      ...fetchOptions,
      headers,
    });
  } catch (err) {
    logger.error(`[API Network Error] ${url}:`, err);
    throw new ApiError(
      `Network error connecting to backend: ${(err as Error)?.message || 'Unable to reach server'}`,
      'NETWORK'
    );
  }

  const text = await response.text();
  let data: any;
  try {
    data = JSON.parse(text);
  } catch {
    data = { message: text };
  }

  if (!response.ok) {
    const errorMsg = data?.message || data?.error || `Server error: ${response.status}`;
    const details = data?.details ? ` — ${data.details}` : '';
    const fullErrorMsg = `${errorMsg}${details}`;

    // Check for 401/403 or invalid deleted user token. Only applies to authenticated
    // requests, so e.g. a wrong password on /auth/login shows the server's message
    // instead of a "Session Expired" alert.
    const isSessionInvalid =
      !!token &&
      (response.status === 401 ||
        response.status === 403 ||
        fullErrorMsg.includes('User not found') ||
        fullErrorMsg.includes('Customer not found'));

    if (isSessionInvalid) {
      logger.warn(`Invalid session detected (${fullErrorMsg}). Clearing token...`);
      await tokenStorage.clear();

      if (unauthorizedListener) {
        unauthorizedListener();
      }

      throw new ApiError('SESSION_EXPIRED', 'SESSION_EXPIRED', response.status, data);
    }

    throw new ApiError(fullErrorMsg, 'HTTP', response.status, data);
  }

  return data as T;
}
