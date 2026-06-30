/**
 * Feature: admin-panel, Property 21: API İstemcisi JWT Ekleme
 *
 * For any admin API isteği, HTTP istemcisi `Authorization: Bearer <token>`
 * header'ını otomatik olarak eklemelidir.
 *
 * **Validates: Requirements 18.1**
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import * as fc from 'fast-check';
import { ApiClient } from './apiClient';

// Suppress toast side-effects during tests
vi.mock('./toast', () => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn(), info: vi.fn() },
}));

function createMockFetch() {
  return vi.fn<(input: RequestInfo | URL, init?: RequestInit) => Promise<Response>>().mockResolvedValue({
    ok: true,
    status: 200,
    json: () => Promise.resolve({ success: true, data: {} }),
  } as unknown as Response);
}

// Arbitrary: JWT-like token (alphanumeric + dots/dashes, 10-128 chars)
const tokenArb = fc.stringMatching(/^[a-zA-Z0-9._-]{10,128}$/);

// Arbitrary: API path starting with /
const pathArb = fc.stringMatching(/^\/[a-z0-9\/_-]{1,64}$/);

describe('Property 21: API İstemcisi JWT Ekleme', () => {
  let mockFetch: ReturnType<typeof createMockFetch>;

  beforeEach(() => {
    mockFetch = createMockFetch();
    vi.stubGlobal('fetch', mockFetch);
  });

  it('should attach Authorization: Bearer <token> header for every request when token is available', async () => {
    await fc.assert(
      fc.asyncProperty(
        tokenArb,
        pathArb,
        async (token, path) => {
          mockFetch.mockClear();

          const client = new ApiClient({
            baseUrl: 'http://localhost:3000',
            timeout: 30_000,
            getAccessToken: () => token,
            onTokenRefresh: () => Promise.resolve(null),
            onAuthFailure: vi.fn(),
          });

          await client.get(path);

          expect(mockFetch).toHaveBeenCalledOnce();
          const [, init] = mockFetch.mock.calls[0];
          const headers = init?.headers as Record<string, string>;
          expect(headers).toBeDefined();
          expect(headers['Authorization']).toBe(`Bearer ${token}`);
        },
      ),
      { numRuns: 100 },
    );
  });

  it('should NOT attach Authorization header when token is null', async () => {
    await fc.assert(
      fc.asyncProperty(
        pathArb,
        async (path) => {
          mockFetch.mockClear();

          const client = new ApiClient({
            baseUrl: 'http://localhost:3000',
            timeout: 30_000,
            getAccessToken: () => null,
            onTokenRefresh: () => Promise.resolve(null),
            onAuthFailure: vi.fn(),
          });

          await client.get(path);

          expect(mockFetch).toHaveBeenCalledOnce();
          const [, init] = mockFetch.mock.calls[0];
          const headers = init?.headers as Record<string, string>;
          expect(headers['Authorization']).toBeUndefined();
        },
      ),
      { numRuns: 100 },
    );
  });
});
