/**
 * Feature: admin-panel, Property 24: İşlenmiş Başvuru Butonları Devre Dışı
 *
 * For any APPROVED veya REJECTED durumundaki üyelik başvurusu,
 * onayla ve reddet butonları devre dışı (disabled) olmalıdır.
 *
 * **Validates: Requirements 14.6**
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import * as fc from 'fast-check';
import { render, screen, within, cleanup, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

import MembershipApplicationsPage from './MembershipApplicationsPage';
import type { ApiResponse } from '../lib/apiClient';

// --- Mocks ---

const mockGet = vi.fn();

vi.mock('../hooks/useAdminApi', () => ({
  useAdminApi: () => ({
    get: mockGet,
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
    upload: vi.fn(),
  }),
}));

vi.mock('../hooks/useAuth', () => ({
  useAuth: () => ({
    user: { id: '1', email: 'admin@test.com', fullName: 'Admin', roles: ['ADMIN'] },
    accessToken: 'test-token',
    isAuthenticated: true,
    isLoading: false,
    login: vi.fn(),
    logout: vi.fn(),
    refreshToken: vi.fn(),
  }),
}));

// --- Types ---

type MembershipType = 'FULL' | 'UNDERGRADUATE' | 'CORPORATE' | 'HONORARY';
type ApplicationStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

interface MembershipApplication {
  id: string;
  fullName: string;
  email: string;
  institution: string;
  membershipType: MembershipType;
  status: ApplicationStatus;
  gdprConsent: boolean;
  reviewedById: string | null;
  reviewedAt: string | null;
  reviewNote: string | null;
  createdAt: string;
  updatedAt: string;
  reviewer: { fullName: string } | null;
}

// --- Arbitraries ---

const membershipTypeArb: fc.Arbitrary<MembershipType> = fc.constantFrom(
  'FULL',
  'UNDERGRADUATE',
  'CORPORATE',
  'HONORARY',
);

const processedStatusArb: fc.Arbitrary<ApplicationStatus> = fc.constantFrom(
  'APPROVED',
  'REJECTED',
);

/** Generates realistic names: at least 3 alpha chars, no trailing spaces. */
const safeNameArb = fc
  .stringMatching(/^[A-Z][a-z]{2,10} [A-Z][a-z]{2,10}$/)
  .filter((s) => s.length >= 5);

const applicationArb = (
  statusArb: fc.Arbitrary<ApplicationStatus>,
): fc.Arbitrary<MembershipApplication> =>
  fc.record({
    id: fc.uuid(),
    fullName: safeNameArb,
    email: fc.constant('user@example.com'),
    institution: fc.constant('Test University'),
    membershipType: membershipTypeArb,
    status: statusArb,
    gdprConsent: fc.constant(true),
    reviewedById: fc.constant(null),
    reviewedAt: fc.constant(null),
    reviewNote: fc.constant(null),
    createdAt: fc.constant('2025-01-15T10:00:00.000Z'),
    updatedAt: fc.constant('2025-01-15T10:00:00.000Z'),
    reviewer: fc.constant(null),
  });

// --- Helpers ---

function buildApiResponse(apps: MembershipApplication[]): ApiResponse<MembershipApplication[]> {
  return {
    success: true,
    data: apps,
    meta: { total: apps.length, page: 1, limit: 10, totalPages: 1 },
  };
}

// --- Tests ---

describe('Property 24: İşlenmiş Başvuru Butonları Devre Dışı', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    cleanup();
  });

  it('should disable approve and reject buttons for APPROVED or REJECTED applications', async () => {
    await fc.assert(
      fc.asyncProperty(
        applicationArb(processedStatusArb),
        async (app) => {
          cleanup();
          mockGet.mockResolvedValue(buildApiResponse([app]));

          const { unmount } = render(
            <MemoryRouter>
              <MembershipApplicationsPage />
            </MemoryRouter>,
          );

          // Wait for the application name to appear in the DOM
          await waitFor(
            () => {
              expect(screen.getByText(app.fullName)).toBeDefined();
            },
            { timeout: 2000 },
          );

          const row = screen.getByText(app.fullName).closest('tr')!;
          const approveBtn = within(row).queryByText('Approve');
          const rejectBtn = within(row).queryByText('Reject');

          expect(approveBtn).toBeNull();
          expect(rejectBtn).toBeNull();

          unmount();
        },
      ),
      { numRuns: 100 },
    );
  }, 120_000);

  it('should enable approve and reject buttons for PENDING applications', async () => {
    await fc.assert(
      fc.asyncProperty(
        applicationArb(fc.constant('PENDING' as ApplicationStatus)),
        async (app) => {
          cleanup();
          mockGet.mockResolvedValue(buildApiResponse([app]));

          const { unmount } = render(
            <MemoryRouter>
              <MembershipApplicationsPage />
            </MemoryRouter>,
          );

          await waitFor(
            () => {
              expect(screen.getByText(app.fullName)).toBeDefined();
            },
            { timeout: 2000 },
          );

          const row = screen.getByText(app.fullName).closest('tr')!;
          const approveBtn = within(row).getByText('Approve');
          const rejectBtn = within(row).getByText('Reject');

          expect(approveBtn).not.toBeDisabled();
          expect(rejectBtn).not.toBeDisabled();

          unmount();
        },
      ),
      { numRuns: 100 },
    );
  }, 120_000);
});
