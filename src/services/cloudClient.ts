import { API_BASE_URL, normalizeApiBaseUrl } from '../config/env';

export class CloudApiError extends Error {
  status: number;
  code: string;
  isOffline: boolean;
  isTimeout: boolean;
  details?: unknown;

  constructor(
    message: string,
    options: {
      status?: number;
      code?: string;
      isOffline?: boolean;
      isTimeout?: boolean;
      details?: unknown;
    } = {}
  ) {
    super(message);
    this.name = 'CloudApiError';
    this.status = options.status ?? 0;
    this.code = options.code ?? 'CLOUD_ERROR';
    this.isOffline = Boolean(options.isOffline);
    this.isTimeout = Boolean(options.isTimeout);
    this.details = options.details;
  }
}

export interface CloudRequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
  timeoutMs?: number;
  baseUrlOverride?: string;
}

export function isNavigatorOnline(): boolean {
  if (typeof navigator === 'undefined') {
    return true;
  }
  return navigator.onLine !== false;
}

export function assertOnlineOrReject(): void {
  if (!isNavigatorOnline()) {
    throw new CloudApiError('No internet connection. Please reconnect and try again.', {
      status: 0,
      code: 'OFFLINE',
      isOffline: true,
    });
  }
}

export async function cloudRequest<T>(
  path: string,
  options: CloudRequestOptions = {}
): Promise<T> {
  assertOnlineOrReject();

  const baseUrl = normalizeApiBaseUrl(options.baseUrlOverride ?? API_BASE_URL);
  if (!baseUrl) {
    throw new CloudApiError('Cloud backend endpoint is not configured.', {
      status: 0,
      code: 'NO_API_BASE_URL',
    });
  }

  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = `${baseUrl}${normalizedPath}`;
  const timeoutMs = options.timeoutMs ?? 12000;
  const controller = new AbortController();
  const timeoutId =
    typeof globalThis.setTimeout === 'function'
      ? globalThis.setTimeout(() => controller.abort(), timeoutMs)
      : null;

  try {
    const {
      body,
      headers: customHeaders,
      timeoutMs: _timeoutMs,
      baseUrlOverride: _baseOverride,
      signal: externalSignal,
      ...restInit
    } = options;

    if (externalSignal) {
      if (externalSignal.aborted) {
        controller.abort();
      } else {
        externalSignal.addEventListener('abort', () => controller.abort(), {
          once: true,
        });
      }
    }

    const headers: Record<string, string> = {
      Accept: 'application/json',
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(customHeaders as Record<string, string> | undefined),
    };

    const res = await fetch(url, {
      ...restInit,
      credentials: 'include',
      headers,
      signal: controller.signal,
      body:
        body === undefined
          ? undefined
          : typeof body === 'string'
            ? body
            : JSON.stringify(body),
    });

    const contentType = res.headers.get('content-type') ?? '';
    const isJson = contentType.includes('application/json');
    const payload = isJson ? await res.json().catch(() => null) : await res.text().catch(() => null);

    if (!res.ok) {
      const errObj =
        payload && typeof payload === 'object'
          ? (payload as Record<string, unknown>)
          : null;
      const message =
        (errObj && typeof errObj.message === 'string' && errObj.message) ||
        (errObj && typeof errObj.error === 'string' && errObj.error) ||
        `Request failed (${res.status})`;
      const code =
        (errObj && typeof errObj.code === 'string' && errObj.code) ||
        `HTTP_${res.status}`;
      throw new CloudApiError(message, {
        status: res.status,
        code,
        details: payload,
      });
    }

    return payload as T;
  } catch (err) {
    if (err instanceof CloudApiError) {
      throw err;
    }
    if (!isNavigatorOnline()) {
      throw new CloudApiError('No internet connection. Please reconnect and try again.', {
        status: 0,
        code: 'OFFLINE',
        isOffline: true,
      });
    }
    if (err instanceof Error && err.name === 'AbortError') {
      throw new CloudApiError('Request timed out. Please try again.', {
        status: 408,
        code: 'TIMEOUT',
        isTimeout: true,
      });
    }
    throw new CloudApiError(
      err instanceof Error ? err.message : 'Unable to reach Koma Cloud.',
      {
        status: 0,
        code: 'NETWORK_ERROR',
      }
    );
  } finally {
    if (timeoutId !== null && typeof globalThis.clearTimeout === 'function') {
      globalThis.clearTimeout(timeoutId);
    }
  }
}

export const cloudClient = {
  request: cloudRequest,
  get: <T>(path: string, options?: CloudRequestOptions) =>
    cloudRequest<T>(path, { ...options, method: 'GET' }),
  post: <T>(path: string, body?: unknown, options?: CloudRequestOptions) =>
    cloudRequest<T>(path, { ...options, method: 'POST', body }),
  put: <T>(path: string, body?: unknown, options?: CloudRequestOptions) =>
    cloudRequest<T>(path, { ...options, method: 'PUT', body }),
  patch: <T>(path: string, body?: unknown, options?: CloudRequestOptions) =>
    cloudRequest<T>(path, { ...options, method: 'PATCH', body }),
  delete: <T>(path: string, options?: CloudRequestOptions) =>
    cloudRequest<T>(path, { ...options, method: 'DELETE' }),
};
