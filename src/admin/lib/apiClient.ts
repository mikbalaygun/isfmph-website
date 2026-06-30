import { toast } from './toast';

// --- Types ---

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  meta?: Record<string, unknown>;
}

export interface ApiClientConfig {
  baseUrl: string;
  timeout: number;
  getAccessToken: () => string | null;
  onTokenRefresh: () => Promise<string | null>;
  onAuthFailure: () => void;
}

export class ApiRequestError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiRequestError';
    this.status = status;
  }
}

// --- Error messages ---

const ERROR_MESSAGES: Record<number, string> = {
  403: 'You do not have permission to perform this action.',
  429: 'Too many requests. Please wait and try again.',
};

const TIMEOUT_MESSAGE = 'The request timed out.';
const GENERIC_ERROR = 'An error occurred. Please try again.';

// --- Client ---

export class ApiClient {
  private readonly config: ApiClientConfig;
  private refreshPromise: Promise<string | null> | null = null;

  constructor(config: ApiClientConfig) {
    this.config = config;
  }

  async get<T>(
    path: string,
    params?: Record<string, string>,
  ): Promise<ApiResponse<T>> {
    const url = this.buildUrl(path, params);
    return this.request<T>(url, { method: 'GET' });
  }

  async post<T>(path: string, body?: unknown): Promise<ApiResponse<T>> {
    const url = this.buildUrl(path);
    return this.request<T>(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: body != null ? JSON.stringify(body) : undefined,
    });
  }

  async patch<T>(path: string, body?: unknown): Promise<ApiResponse<T>> {
    const url = this.buildUrl(path);
    return this.request<T>(url, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: body != null ? JSON.stringify(body) : undefined,
    });
  }

  async delete<T>(path: string): Promise<ApiResponse<T>> {
    const url = this.buildUrl(path);
    return this.request<T>(url, { method: 'DELETE' });
  }

  async upload<T>(path: string, file: File): Promise<ApiResponse<T>> {
    const url = this.buildUrl(path);
    const formData = new FormData();
    formData.append('file', file);

    // Don't set Content-Type — browser sets it with boundary automatically
    return this.request<T>(url, {
      method: 'POST',
      body: formData,
    });
  }

  /**
   * Downloads a file via authenticated GET request and triggers a browser save dialog.
   */
  async downloadFile(path: string, fallbackFilename = 'download'): Promise<void> {
    const url = this.buildUrl(path);
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.config.timeout);

    try {
      const headers = this.buildHeaders();
      const response = await fetch(url, {
        method: 'GET',
        headers,
        signal: controller.signal,
      });

      if (!response.ok) {
        if (response.status === 401) {
          const newToken = await this.handleTokenRefresh();
          if (newToken) {
            clearTimeout(timeoutId);
            return this.downloadFile(path, fallbackFilename);
          }
          this.config.onAuthFailure();
          throw new ApiRequestError('Unauthorized', 401);
        }
        const knownMessage = ERROR_MESSAGES[response.status];
        if (knownMessage) toast.error(knownMessage);
        else toast.error(GENERIC_ERROR);
        throw new ApiRequestError(`Download failed: ${response.status}`, response.status);
      }

      const blob = await response.blob();

      // Extract filename from Content-Disposition header if available
      const disposition = response.headers.get('Content-Disposition');
      let filename = fallbackFilename;
      if (disposition) {
        const match = disposition.match(/filename\*?=['"]?(?:UTF-8'')?([^;'"\n]+)/i);
        if (match?.[1]) filename = decodeURIComponent(match[1]);
      }

      const objectUrl = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = objectUrl;
      anchor.download = filename;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      URL.revokeObjectURL(objectUrl);
    } catch (error) {
      if (error instanceof ApiRequestError) throw error;
      if (error instanceof DOMException && error.name === 'AbortError') {
        toast.error(TIMEOUT_MESSAGE);
        throw new ApiRequestError(TIMEOUT_MESSAGE, 0);
      }
      toast.error(GENERIC_ERROR);
      throw error;
    } finally {
      clearTimeout(timeoutId);
    }
  }

  // --- Internal ---

  private buildUrl(path: string, params?: Record<string, string>): string {
    const base = `${this.config.baseUrl}${path}`;
    if (!params || Object.keys(params).length === 0) return base;

    const searchParams = new URLSearchParams(params);
    return `${base}?${searchParams.toString()}`;
  }

  private buildHeaders(extra?: Record<string, string>): Record<string, string> {
    const headers: Record<string, string> = { ...extra };
    const token = this.config.getAccessToken();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    return headers;
  }

  private parseJsonBody<T>(rawBody: string, url: string, status: number): T {
    try {
      return JSON.parse(rawBody) as T;
    } catch (error) {
      console.error('Admin API returned non-JSON response', {
        url,
        status,
        preview: rawBody.slice(0, 200),
      });
      throw new ApiRequestError(
        'Server returned an unexpected response. Check reverse proxy routing.',
        status,
      );
    }
  }

  private async request<T>(
    url: string,
    init: RequestInit,
    isRetry = false,
  ): Promise<ApiResponse<T>> {
    const controller = new AbortController();
    const timeoutId = setTimeout(
      () => controller.abort(),
      this.config.timeout,
    );

    try {
      const headers = this.buildHeaders(
        init.headers as Record<string, string> | undefined,
      );

      const response = await fetch(url, {
        ...init,
        headers,
        signal: controller.signal,
      });

      const rawBody = await response.text();

      if (response.ok) {
        if (!rawBody.trim()) {
          return {
            success: true,
            data: undefined as T,
          };
        }

        return this.parseJsonBody<ApiResponse<T>>(
          rawBody,
          url,
          response.status,
        );
      }

      // 401 — attempt token refresh once
      if (response.status === 401 && !isRetry) {
        const newToken = await this.handleTokenRefresh();
        if (newToken) {
          return this.request<T>(url, init, true);
        }
        this.config.onAuthFailure();
        throw new ApiRequestError('Unauthorized', 401);
      }

      // 401 on retry — auth failure
      if (response.status === 401 && isRetry) {
        this.config.onAuthFailure();
        throw new ApiRequestError('Unauthorized', 401);
      }

      // Extract error message from response body
      let serverMessage: string | undefined;

      if (rawBody.trim()) {
        try {
          const body = JSON.parse(rawBody) as Record<string, unknown>;
          serverMessage = body.message as string | undefined;
        } catch {
          serverMessage = response.status >= 500
            ? 'Server returned a non-JSON error response.'
            : rawBody.slice(0, 200);
          console.error('Admin API error response was not JSON', {
            url,
            status: response.status,
            preview: rawBody.slice(0, 200),
          });
        }
      }

      // Known status codes with specific toast messages
      const knownMessage = ERROR_MESSAGES[response.status];
      if (knownMessage) {
        toast.error(knownMessage);
      } else {
        toast.error(serverMessage ?? GENERIC_ERROR);
      }

      throw new ApiRequestError(
        serverMessage ?? `Request failed with status ${response.status}`,
        response.status,
      );
    } catch (error) {
      clearTimeout(timeoutId);

      if (error instanceof ApiRequestError) {
        throw error;
      }

      // AbortError = timeout
      if (error instanceof DOMException && error.name === 'AbortError') {
        toast.error(TIMEOUT_MESSAGE);
        throw new ApiRequestError(TIMEOUT_MESSAGE, 0);
      }

      // Network or other unexpected errors
      toast.error(GENERIC_ERROR);
      throw error;
    } finally {
      clearTimeout(timeoutId);
    }
  }

  /**
   * Coalesces concurrent refresh attempts into a single request.
   */
  private async handleTokenRefresh(): Promise<string | null> {
    if (!this.refreshPromise) {
      this.refreshPromise = this.config
        .onTokenRefresh()
        .finally(() => {
          this.refreshPromise = null;
        });
    }
    return this.refreshPromise;
  }
}

// --- Default singleton ---

const DEFAULT_BASE_URL =
  import.meta.env.VITE_API_URL ?? 'http://localhost:3000';

/**
 * Creates an ApiClient wired to the AuthContext callbacks.
 * Call this from a component/hook that has access to auth state.
 */
export function createApiClient(deps: {
  getAccessToken: () => string | null;
  onTokenRefresh: () => Promise<string | null>;
  onAuthFailure: () => void;
}): ApiClient {
  return new ApiClient({
    baseUrl: DEFAULT_BASE_URL,
    timeout: 30_000,
    ...deps,
  });
}
