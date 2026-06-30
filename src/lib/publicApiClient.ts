// Public API client — simple fetch wrapper for general site pages.
// No JWT/authentication needed.

const BASE_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000';
const TIMEOUT_MS = 30_000;

// --- Types ---

export interface ApiMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

interface ApiEnvelope<T> {
  success: boolean;
  data: T;
  meta?: ApiMeta;
}

export interface PaginatedResult<T> {
  data: T;
  meta: ApiMeta;
}

export class PublicApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'PublicApiError';
    this.status = status;
  }
}

// --- Client ---

export class PublicApiClient {
  private readonly baseUrl: string;

  constructor(baseUrl: string = BASE_URL) {
    this.baseUrl = baseUrl;
  }

  /**
   * GET request that returns only the `data` field from the API envelope.
   */
  async get<T>(path: string, params?: Record<string, string>): Promise<T> {
    const envelope = await this.request<T>('GET', path, params);
    return envelope.data;
  }

  /**
   * POST request that sends a JSON body and returns only the `data` field.
   */
  async post<T>(path: string, body: unknown): Promise<T> {
    const envelope = await this.request<T>('POST', path, undefined, body);
    return envelope.data;
  }

  /**
   * POST request that sends a FormData body (multipart/form-data) and returns only the `data` field.
   * Content-Type is NOT set manually — the browser auto-generates `multipart/form-data; boundary=...`.
   */
  async postFormData<T>(path: string, body: FormData): Promise<T> {
    const envelope = await this.request<T>('POST', path, undefined, body);
    return envelope.data;
  }

  /**
   * GET request that returns both `data` and `meta` for paginated endpoints.
   */
  async getPaginated<T>(
    path: string,
    params?: Record<string, string>,
  ): Promise<PaginatedResult<T>> {
    const envelope = await this.request<T>('GET', path, params);
    return {
      data: envelope.data,
      meta: envelope.meta ?? { total: 0, page: 1, limit: 10, totalPages: 0 },
    };
  }

  // --- Internal ---

  private buildUrl(path: string, params?: Record<string, string>): string {
    const url = `${this.baseUrl}${path}`;
    if (!params || Object.keys(params).length === 0) return url;
    const search = new URLSearchParams(params);
    return `${url}?${search.toString()}`;
  }

  private async request<T>(
    method: 'GET' | 'POST',
    path: string,
    params?: Record<string, string>,
    body?: unknown,
  ): Promise<ApiEnvelope<T>> {
    const url = this.buildUrl(path, params);
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), TIMEOUT_MS);

    try {
      const isFormData = body instanceof FormData;
      const headers: Record<string, string> = { Accept: 'application/json' };
      if (method === 'POST' && body && !isFormData) {
        headers['Content-Type'] = 'application/json';
      }

      const response = await fetch(url, {
        method,
        headers,
        body: body ? (isFormData ? body as BodyInit : JSON.stringify(body)) : undefined,
        signal: controller.signal,
      });

      if (!response.ok) {
        const responseBody = await response.json().catch(() => ({}));
        const message =
          (responseBody as Record<string, unknown>).message as string | undefined;
        throw new PublicApiError(
          message ?? `İstek başarısız: ${response.status}`,
          response.status,
        );
      }

      return (await response.json()) as ApiEnvelope<T>;
    } catch (error) {
      if (error instanceof PublicApiError) throw error;

      if (error instanceof DOMException && error.name === 'AbortError') {
        throw new PublicApiError('İstek zaman aşımına uğradı', 0);
      }

      throw new PublicApiError('Sunucuya bağlanılamadı', 0);
    } finally {
      clearTimeout(timeoutId);
    }
  }
}

// --- Singleton ---

export const publicApi = new PublicApiClient();
