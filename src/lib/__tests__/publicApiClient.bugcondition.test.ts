/**
 * Bug Condition Exploration Test — PublicApiClient FormData Support
 *
 * Validates: Requirements 1.2
 *
 * Bug condition: PublicApiClient.post() always sets Content-Type: application/json
 * and JSON.stringify's the body. When FormData is passed, the binary file data is
 * lost because JSON.stringify(FormData) produces "{}".
 *
 * isBugCondition: hasFiles AND (requestContentType == "application/json")
 *
 * EXPECTED: These tests FAIL on unfixed code — failure confirms the bug exists.
 */
import { describe, it, expect, beforeEach, vi } from 'vitest';
import * as fc from 'fast-check';
import { PublicApiClient } from '../publicApiClient';

// --- Arbitraries ---

const mimeTypeArb = fc.constantFrom(
  'application/pdf',
  'image/jpeg',
  'image/png',
  'application/msword',
);

const fileNameArb = fc.tuple(
  fc.stringMatching(/^[a-z0-9]{1,15}$/),
  fc.constantFrom('.pdf', '.jpg', '.png', '.doc'),
).map(([name, ext]) => `${name}${ext}`);

const fileSizeArb = fc.integer({ min: 1, max: 1024 });

const fileArb = fc.tuple(fileNameArb, fileSizeArb, mimeTypeArb).map(
  ([name, size, mime]) =>
    new File([new ArrayBuffer(Math.min(size, 64))], name, { type: mime }),
);

const fileListArb = fc.array(fileArb, { minLength: 1, maxLength: 5 });

// --- Helpers ---

let capturedRequests: Array<{ url: string; init: RequestInit }> = [];

function setupFetchMock() {
  capturedRequests = [];
  const fetchMock = vi.fn().mockImplementation((url: string, init?: RequestInit) => {
    capturedRequests.push({ url: url.toString(), init: init ?? {} });
    return Promise.resolve({
      ok: true,
      status: 200,
      json: () => Promise.resolve({ success: true, data: { id: 'test-1' } }),
    });
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

// --- Tests ---

describe('Bug Condition Exploration: PublicApiClient FormData handling', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    setupFetchMock();
  });

  /**
   * **Validates: Requirements 1.2**
   *
   * Property: For any non-empty list of valid files, when a FormData body
   * containing those files is sent via PublicApiClient, the request should:
   * 1. NOT set Content-Type to application/json
   * 2. Send the body as FormData (not JSON.stringify'd)
   *
   * In unfixed code: PublicApiClient.post() always uses JSON.stringify and
   * sets Content-Type: application/json, destroying file binary data.
   * This test is EXPECTED TO FAIL on unfixed code.
   */
  it('should support FormData bodies without forcing application/json (property-based)', async () => {
    await fc.assert(
      fc.asyncProperty(fileListArb, async (files) => {
        vi.restoreAllMocks();
        setupFetchMock();

        const client = new PublicApiClient('http://localhost:3000');

        // Build FormData with files and application data
        const formData = new FormData();
        formData.append('fullName', 'John Doe');
        formData.append('email', 'john@example.com');
        formData.append('institution', 'Test University');
        formData.append('membershipType', 'FULL');
        formData.append('gdprConsent', 'true');
        for (const file of files) {
          formData.append('files', file);
        }

        // The client should have a method that supports FormData
        // In unfixed code, only post() exists which JSON.stringify's everything
        const hasFormDataMethod = typeof (client as any).postFormData === 'function';
        expect(hasFormDataMethod).toBe(true);

        if (hasFormDataMethod) {
          await (client as any).postFormData('/api/membership-applications', formData);

          const lastReq = capturedRequests[capturedRequests.length - 1];

          // Body should be FormData, not a JSON string
          expect(lastReq.init.body).toBeInstanceOf(FormData);

          // Content-Type should NOT be application/json
          const headers = lastReq.init.headers as Record<string, string>;
          expect(headers['Content-Type']).not.toBe('application/json');
        }
      }),
      { numRuns: 10, verbose: 2 },
    );
  });
});
