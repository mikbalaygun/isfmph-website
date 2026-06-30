/**
 * Preservation Property Tests — PublicApiClient
 *
 * **Validates: Requirements 3.1, 3.2, 3.3, 3.4, 3.5**
 *
 * These tests establish a baseline of EXISTING behavior on unfixed code.
 * They should PASS before the fix and STILL PASS after the fix (no regression).
 *
 * Observation-first methodology:
 * - Observation: File-less application submission works successfully
 * - Observation: PublicApiClient.post() sends JSON body with Content-Type: application/json
 * - Observation: PublicApiClient.get() and PublicApiClient.getPaginated() preserve existing behavior
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import * as fc from 'fast-check';
import { PublicApiClient } from '../publicApiClient';

// --- Arbitraries ---

/** Valid JSON-serializable payloads (no undefined, no functions, no symbols) */
const jsonPayloadArb = fc.dictionary(
  fc.stringMatching(/^[a-zA-Z][a-zA-Z0-9]{0,14}$/),
  fc.oneof(
    fc.string({ maxLength: 50 }),
    fc.integer(),
    fc.boolean(),
    fc.constant(null),
  ),
  { minKeys: 1, maxKeys: 8 },
);

/** Valid API path segments */
const apiPathArb = fc
  .array(fc.stringMatching(/^[a-z][a-z0-9-]{0,15}$/), { minLength: 1, maxLength: 4 })
  .map((segments) => `/api/${segments.join('/')}`);

/** Valid query params */
const queryParamsArb = fc.dictionary(
  fc.stringMatching(/^[a-z][a-zA-Z0-9]{0,10}$/),
  fc.stringMatching(/^[a-zA-Z0-9]{1,20}$/),
  { minKeys: 0, maxKeys: 4 },
);

/** Membership type enum matching backend expectations */
const membershipTypeArb = fc.constantFrom('FULL', 'UNDERGRADUATE', 'CORPORATE');

/** Valid membership application payload (file-less) */
const applicationPayloadArb = fc.record({
  fullName: fc.stringMatching(/^[A-Z][a-z]{1,14} [A-Z][a-z]{1,14}$/),
  email: fc.stringMatching(/^[a-z]{2,8}@[a-z]{3,8}\.[a-z]{2,4}$/),
  institution: fc.stringMatching(/^[A-Z][a-zA-Z ]{2,30}$/),
  membershipType: membershipTypeArb,
  gdprConsent: fc.constant(true),
});

// --- Tests ---

describe('Preservation: PublicApiClient.post() JSON behavior', () => {
  let fetchCalls: Array<{ url: string; init: RequestInit }>;

  beforeEach(() => {
    fetchCalls = [];
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation((url: string, init?: RequestInit) => {
        fetchCalls.push({ url: url.toString(), init: init ?? {} });
        return Promise.resolve({
          ok: true,
          status: 200,
          json: () => Promise.resolve({ success: true, data: { id: 'test-1' } }),
        });
      }),
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  /**
   * **Validates: Requirements 3.1, 3.5**
   *
   * Property: For any valid JSON payload, PublicApiClient.post() MUST send
   * Content-Type: application/json header and serialize body with JSON.stringify.
   */
  it('post() always sends Content-Type: application/json and JSON.stringify body', async () => {
    await fc.assert(
      fc.asyncProperty(apiPathArb, jsonPayloadArb, async (path, payload) => {
        fetchCalls = [];
        const client = new PublicApiClient('http://localhost:3000');

        await client.post(path, payload);

        expect(fetchCalls).toHaveLength(1);

        const call = fetchCalls[0];
        const headers = call.init.headers as Record<string, string>;
        expect(headers['Content-Type']).toBe('application/json');
        expect(call.init.body).toBe(JSON.stringify(payload));
        expect(call.init.method).toBe('POST');
      }),
      { numRuns: 50 },
    );
  });
});

describe('Preservation: PublicApiClient.get() behavior', () => {
  let fetchCalls: Array<{ url: string; init: RequestInit }>;

  beforeEach(() => {
    fetchCalls = [];
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation((url: string, init?: RequestInit) => {
        fetchCalls.push({ url: url.toString(), init: init ?? {} });
        return Promise.resolve({
          ok: true,
          status: 200,
          json: () =>
            Promise.resolve({
              success: true,
              data: [],
              meta: { total: 0, page: 1, limit: 10, totalPages: 0 },
            }),
        });
      }),
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  /**
   * **Validates: Requirements 3.2, 3.3**
   *
   * Property: For any path and params combination, get() sends a GET request
   * with Accept: application/json header, no body, and correctly built URL.
   */
  it('get() sends GET with Accept header and correct URL construction', async () => {
    await fc.assert(
      fc.asyncProperty(apiPathArb, queryParamsArb, async (path, params) => {
        fetchCalls = [];
        const client = new PublicApiClient('http://localhost:3000');

        await client.get(path, Object.keys(params).length > 0 ? params : undefined);

        expect(fetchCalls).toHaveLength(1);

        const call = fetchCalls[0];
        const headers = call.init.headers as Record<string, string>;
        expect(headers['Accept']).toBe('application/json');
        expect(call.init.method).toBe('GET');
        expect(call.init.body).toBeUndefined();

        // URL should start with base + path
        expect(call.url).toContain(`http://localhost:3000${path}`);

        // If params provided, URL should contain query string
        if (Object.keys(params).length > 0) {
          expect(call.url).toContain('?');
          for (const [key, value] of Object.entries(params)) {
            expect(call.url).toContain(`${key}=${value}`);
          }
        }
      }),
      { numRuns: 50 },
    );
  });

  /**
   * **Validates: Requirements 3.2**
   *
   * Property: getPaginated() returns both data and meta fields,
   * preserving pagination structure for admin panel listing.
   */
  it('getPaginated() returns data and meta with correct structure', async () => {
    await fc.assert(
      fc.asyncProperty(apiPathArb, queryParamsArb, async (path, params) => {
        fetchCalls = [];
        const client = new PublicApiClient('http://localhost:3000');

        const result = await client.getPaginated(
          path,
          Object.keys(params).length > 0 ? params : undefined,
        );

        expect(result).toHaveProperty('data');
        expect(result).toHaveProperty('meta');
        expect(result.meta).toHaveProperty('total');
        expect(result.meta).toHaveProperty('page');
        expect(result.meta).toHaveProperty('limit');
        expect(result.meta).toHaveProperty('totalPages');
      }),
      { numRuns: 30 },
    );
  });
});

describe('Preservation: File-less application submission', () => {
  let fetchCalls: Array<{ url: string; init: RequestInit }>;

  beforeEach(() => {
    fetchCalls = [];
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation((url: string, init?: RequestInit) => {
        fetchCalls.push({ url: url.toString(), init: init ?? {} });
        return Promise.resolve({
          ok: true,
          status: 200,
          json: () =>
            Promise.resolve({ success: true, data: { id: 'app-created' } }),
        });
      }),
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  /**
   * **Validates: Requirements 3.1**
   *
   * Property: For any valid application data (fullName, email, institution,
   * membershipType, gdprConsent), file-less submission via PublicApiClient.post()
   * works successfully — sends JSON with correct Content-Type.
   */
  it('file-less application submission sends correct JSON payload', async () => {
    await fc.assert(
      fc.asyncProperty(applicationPayloadArb, async (payload) => {
        fetchCalls = [];
        const client = new PublicApiClient('http://localhost:3000');

        const result = await client.post<{ id: string }>(
          '/api/membership-applications',
          payload,
        );

        // Submission should succeed
        expect(result).toEqual({ id: 'app-created' });

        // Should send as JSON
        expect(fetchCalls).toHaveLength(1);
        const call = fetchCalls[0];
        expect(call.url).toBe(
          'http://localhost:3000/api/membership-applications',
        );
        expect(call.init.method).toBe('POST');

        const headers = call.init.headers as Record<string, string>;
        expect(headers['Content-Type']).toBe('application/json');

        // Body should be JSON-serialized payload
        const sentBody = JSON.parse(call.init.body as string);
        expect(sentBody.fullName).toBe(payload.fullName);
        expect(sentBody.email).toBe(payload.email);
        expect(sentBody.institution).toBe(payload.institution);
        expect(sentBody.membershipType).toBe(payload.membershipType);
        expect(sentBody.gdprConsent).toBe(true);
      }),
      { numRuns: 50 },
    );
  });
});
