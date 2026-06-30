/**
 * Feature: admin-panel, Property 22: API İstemcisi Hata Kodu Eşleme
 *
 * For any 403 Forbidden API yanıtı, istemci kullanıcıya yetki hatası mesajı
 * göstermelidir. Ayrıca 429 Too Many Requests yanıtı için de uygun mesaj
 * gösterilmelidir.
 *
 * **Validates: Requirements 18.4**
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import * as fc from 'fast-check';
import { ApiClient, ApiRequestError } from './apiClient';
import { toast } from './toast';

vi.mock('./toast', () => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn(), info: vi.fn() },
}));

// Arbitrary: API path starting with /
const pathArb = fc.stringMatching(/^\/[a-z0-9\/_-]{1,64}$/);

// Arbitrary: optional server error message body
const serverMessageArb = fc.oneof(
  fc.constant(undefined),
  fc.string({ minLength: 1, maxLength: 100 }),
);

function createClient(): ApiClient {
  return new ApiClient({
    baseUrl: 'http://localhost:3000',
    timeout: 30_000,
    getAccessToken: () => 'test-token',
    onTokenRefresh: () => Promise.resolve(null),
    onAuthFailure: vi.fn(),
  });
}

function stubFetch(status: number, body?: Record<string, unknown>): void {
  const rawBody = JSON.stringify(body ?? {});

  vi.stubGlobal(
    'fetch',
    vi.fn<(input: RequestInfo | URL, init?: RequestInit) => Promise<Response>>().mockResolvedValue({
      ok: false,
      status,
      text: () => Promise.resolve(rawBody),
      json: () => Promise.resolve(body ?? {}),
    } as unknown as Response),
  );
}

describe('Property 22: API client error code mapping', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.mock('./toast', () => ({
      toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn(), info: vi.fn() },
    }));
  });

  it('should show a permission toast for any 403 response', async () => {
    await fc.assert(
      fc.asyncProperty(
        pathArb,
        serverMessageArb,
        async (path, serverMsg) => {
          vi.mocked(toast.error).mockClear();

          const body = serverMsg ? { message: serverMsg } : {};
          stubFetch(403, body);

          const client = createClient();

          await expect(client.get(path)).rejects.toThrow(ApiRequestError);

          expect(toast.error).toHaveBeenCalledWith(
            'You do not have permission to perform this action.',
          );
        },
      ),
      { numRuns: 100 },
    );
  });

  it('should show a rate-limit toast for any 429 response', async () => {
    await fc.assert(
      fc.asyncProperty(
        pathArb,
        serverMessageArb,
        async (path, serverMsg) => {
          vi.mocked(toast.error).mockClear();

          const body = serverMsg ? { message: serverMsg } : {};
          stubFetch(429, body);

          const client = createClient();

          await expect(client.get(path)).rejects.toThrow(ApiRequestError);

          expect(toast.error).toHaveBeenCalledWith(
            'Too many requests. Please wait and try again.',
          );
        },
      ),
      { numRuns: 100 },
    );
  });
});
