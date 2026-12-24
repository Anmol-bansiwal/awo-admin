import { API_CONFIG } from '../config/api';
import { getStoredAdminLanguage } from '../store/useLanguageStore';
import { translate } from '../i18n';

const TOKEN_KEY = 'awo_admin_token';

/**
 * Returns common HTTP headers, automatically attaching Bearer token, `Accept-Language`, and ngrok bypass headers.
 */
const getHeaders = (skipAuth = false): Record<string, string> => {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'Accept-Language': getStoredAdminLanguage(),
    'ngrok-skip-browser-warning': 'true',
  };
  const token = localStorage.getItem(TOKEN_KEY);
  if (token && !skipAuth) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
};

const REFRESH_TOKEN_KEY = 'awo_admin_refresh_token';
const USER_KEY = 'awo_admin_user';

type AuthExpiredCallback = () => void;
let onAuthExpired: AuthExpiredCallback | null = null;

/**
 * Structured HTTP error thrown by `apiFetch`, preserving status, backend `error.code`, and `error.details`.
 */
export class ApiError extends Error {
  status: number;
  code?: string;
  details?: unknown;

  constructor(message: string, status: number, code?: string, details?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

/**
 * Safely extracts the machine-readable backend `error.code` from an error object.
 */
export function getApiErrorCode(err: unknown): string | undefined {
  if (err && typeof err === 'object' && 'code' in err && typeof (err as { code?: unknown }).code === 'string') {
    return (err as { code: string }).code;
  }
  return undefined;
}

/**
 * Registers an external callback (e.g. from auth store) to be notified when a 401 session expiry occurs.
 */
export const registerAuthExpiredHandler = (callback: AuthExpiredCallback) => {
  onAuthExpired = callback;
};

let isRedirectingToLogin = false;

/**
 * Purges expired session tokens and redirects user to the login route with an expired status indicator.
 */
function handleSessionExpired(): void {
  if (isRedirectingToLogin) return;
  isRedirectingToLogin = true;

  try {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  } catch {
    // ignore storage access errors
  }

  if (onAuthExpired) {
    try {
      onAuthExpired();
    } catch {
      // ignore callback errors
    }
  }

  if (typeof window !== 'undefined' && !window.location.pathname.includes('/login')) {
    window.location.href = '/login?sessionExpired=true';
  }
}

/**
 * Parses and verifies HTTP response, throwing clean formatted Error on non-2xx status or HTML error pages.
 */
async function handleResponse<T>(response: Response, skipAuth = false): Promise<T> {
  let data: any;
  const contentType = response.headers.get('content-type') || '';

  if (contentType.includes('application/json')) {
    data = await response.json().catch(() => ({}));
  } else {
    data = await response.text().catch(() => '');
  }

  // Handle HTML error pages (e.g. ngrok offline ERR_NGROK_3200, 502/504 gateways)
  if (typeof data === 'string' && (data.includes('<!DOCTYPE') || data.includes('<html') || data.includes('ngrok'))) {
    const lang = getStoredAdminLanguage();
    if (data.includes('ERR_NGROK_3200') || data.includes('is offline')) {
      throw new Error(translate(lang, 'common.errors.backendOffline'));
    }
    throw new Error(translate(lang, 'common.errors.htmlError'));
  }

  if (!response.ok) {
    const lang = getStoredAdminLanguage();
    // Intercept 401 Unauthorized for authenticated endpoints
    if (response.status === 401 && !skipAuth) {
      handleSessionExpired();
      throw new ApiError(translate(lang, 'common.errors.sessionExpired'), 401);
    }

    let extractedMessage: string | null = null;
    let extractedCode: string | undefined;
    let extractedDetails: unknown;

    if (typeof data === 'object' && data !== null) {
      if (typeof data.error === 'object' && data.error !== null) {
        extractedCode = typeof data.error.code === 'string' ? data.error.code : undefined;
        extractedDetails = data.error.details;
      } else if (typeof data.code === 'string') {
        extractedCode = data.code;
        extractedDetails = data.details;
      }

      extractedMessage =
        data.message ||
        (typeof data.error === 'object' ? data.error?.message : null) ||
        (typeof data.error === 'string' ? data.error : null) ||
        (Array.isArray(data.errors) ? (data.errors[0]?.message || data.errors[0]) : null) ||
        data.msg;
    } else if (typeof data === 'string' && data && !data.includes('<')) {
      extractedMessage = data;
    }

    // Sanitize any remaining bearer/token technical jargon from backend error responses
    if (extractedMessage && /bearer|access token|jwt/i.test(extractedMessage)) {
      extractedMessage = translate(lang, 'common.errors.authRequired');
    }

    const finalMessage =
      extractedMessage || translate(lang, 'common.errors.serverError', { status: response.status });
    throw new ApiError(finalMessage, response.status, extractedCode, extractedDetails);
  }

  return data as T;
}

export interface ApiFetchOptions extends RequestInit {
  skipAuth?: boolean;
}

/**
 * Reusable HTTP fetch helper for TanStack Query queryFn and mutationFn.
 */
export async function apiFetch<T>(
  endpoint: string,
  options: ApiFetchOptions = {}
): Promise<T> {
  const { skipAuth = false, headers: customHeaders, ...restOptions } = options;
  const baseUrl = API_CONFIG.BASE_URL || '';
  const url = endpoint.startsWith('http')
    ? endpoint
    : `${baseUrl}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;

  const headers = {
    ...getHeaders(skipAuth),
    ...(customHeaders as Record<string, string>),
  };

  if (restOptions.body instanceof FormData) {
    delete headers['Content-Type'];
  }

  try {
    const response = await fetch(url, { ...restOptions, headers });
    return await handleResponse<T>(response, skipAuth);
  } catch (err: any) {
    if (err.name === 'TypeError' && err.message.includes('fetch')) {
      throw new Error(translate(getStoredAdminLanguage(), 'common.errors.networkError'));
    }
    throw err;
  }
}
