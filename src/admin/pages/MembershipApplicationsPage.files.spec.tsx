import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, cleanup } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';

import MembershipApplicationsPage from './MembershipApplicationsPage';
import type { ApiResponse } from '../lib/apiClient';

const mockGet = vi.fn();
const mockPatch = vi.fn();
const mockDownloadFile = vi.fn().mockResolvedValue(undefined);

vi.mock('../hooks/useAdminApi', () => ({
  useAdminApi: () => ({
    get: mockGet,
    post: vi.fn(),
    patch: mockPatch,
    delete: vi.fn(),
    upload: vi.fn(),
    downloadFile: mockDownloadFile,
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

interface FileMetadata {
  id: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  createdAt: string;
}

interface MembershipApplication {
  id: string;
  fullName: string;
  email: string;
  institution: string;
  membershipType: 'FULL' | 'UNDERGRADUATE' | 'CORPORATE' | 'HONORARY';
  identificationDocumentType: 'PASSPORT' | null;
  identificationDocumentNumber: string | null;
  address: string | null;
  phoneNumber: string | null;
  profession: string | null;
  sourceOfFunds: string | null;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  paymentStatus: 'UNPAID' | 'PAID';
  paymentConfirmedById: string | null;
  paymentConfirmedAt: string | null;
  paymentNote: string | null;
  gdprConsent: boolean;
  interests: string[];
  reviewedById: string | null;
  reviewedAt: string | null;
  reviewNote: string | null;
  createdAt: string;
  updatedAt: string;
  reviewer: { fullName: string } | null;
  paymentConfirmer: { fullName: string } | null;
  files?: FileMetadata[];
  fileCount?: number;
}

const BASE_APP: MembershipApplication = {
  id: 'app-001',
  fullName: 'Jane Doe',
  email: 'jane@example.com',
  institution: 'Test University',
  membershipType: 'FULL',
  identificationDocumentType: 'PASSPORT',
  identificationDocumentNumber: 'P1234567',
  address: 'Example Street 1',
  phoneNumber: '+32 555 123 456',
  profession: 'Physician',
  sourceOfFunds: 'Employment income',
  status: 'PENDING',
  paymentStatus: 'UNPAID',
  paymentConfirmedById: null,
  paymentConfirmedAt: null,
  paymentNote: null,
  gdprConsent: true,
  interests: [],
  reviewedById: null,
  reviewedAt: null,
  reviewNote: null,
  createdAt: '2025-01-15T10:00:00.000Z',
  updatedAt: '2025-01-15T10:00:00.000Z',
  reviewer: null,
  paymentConfirmer: null,
};

const SAMPLE_FILES: FileMetadata[] = [
  {
    id: 'file-001',
    originalName: 'resume.pdf',
    mimeType: 'application/pdf',
    sizeBytes: 204800,
    createdAt: '2025-01-15T10:01:00.000Z',
  },
  {
    id: 'file-002',
    originalName: 'diploma.jpg',
    mimeType: 'image/jpeg',
    sizeBytes: 1048576,
    createdAt: '2025-01-15T10:02:00.000Z',
  },
];

function buildListResponse(apps: MembershipApplication[]): ApiResponse<MembershipApplication[]> {
  return {
    success: true,
    data: apps,
    meta: { total: apps.length, page: 1, limit: 10, totalPages: 1 },
  };
}

function buildDetailResponse(app: MembershipApplication): ApiResponse<MembershipApplication> {
  return { success: true, data: app };
}

function buildSettingsResponse(): ApiResponse<{
  bankName: string;
  accountHolder: string;
  iban: string;
  bic: string;
  paymentInstructions: string;
}> {
  return {
    success: true,
    data: {
      bankName: 'ING Belgium',
      accountHolder: 'ISFMPh',
      iban: 'BE68 3631 5765 7018',
      bic: 'BBRUBEBB',
      paymentInstructions: 'Use the applicant full name as reference.',
    },
  };
}

function setupMockGet(detailApp: MembershipApplication) {
  mockGet.mockImplementation((path: string) => {
    if (path === '/admin/membership-payment-settings') {
      return Promise.resolve(buildSettingsResponse());
    }
    if (path.includes(`/${BASE_APP.id}`)) {
      return Promise.resolve(buildDetailResponse(detailApp));
    }
    return Promise.resolve(buildListResponse([BASE_APP]));
  });
}

function renderPage() {
  return render(
    <MemoryRouter>
      <MembershipApplicationsPage />
    </MemoryRouter>,
  );
}

async function openDetailModal() {
  await waitFor(() => {
    expect(screen.getByText('Jane Doe')).toBeDefined();
  });
  await userEvent.click(screen.getByText('View details'));
}

describe('Admin membership application detail files', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    cleanup();
  });

  it('should display file names, types, sizes, and timestamps in the detail modal', async () => {
    setupMockGet({ ...BASE_APP, files: SAMPLE_FILES, fileCount: 2 });

    renderPage();
    await openDetailModal();

    await waitFor(() => {
      expect(screen.getByText('resume.pdf')).toBeDefined();
    });

    expect(screen.getByText('resume.pdf')).toBeDefined();
    expect(screen.getByText('diploma.jpg')).toBeDefined();
    expect(screen.getByText(/application\/pdf/)).toBeDefined();
    expect(screen.getByText(/200\.0 KB/)).toBeDefined();
    expect(screen.getByText(/image\/jpeg/)).toBeDefined();
    expect(screen.getByText(/1\.0 MB/)).toBeDefined();
  });

  it('should display "No files uploaded" when files array is empty', async () => {
    setupMockGet({ ...BASE_APP, files: [], fileCount: 0 });

    renderPage();
    await openDetailModal();

    await waitFor(() => {
      expect(screen.getByText('No files uploaded')).toBeDefined();
    });
  });

  it('should display "No files uploaded" when files field is undefined', async () => {
    const appWithoutFiles = { ...BASE_APP };
    delete (appWithoutFiles as Partial<Pick<MembershipApplication, 'files'>>).files;
    setupMockGet(appWithoutFiles);

    renderPage();
    await openDetailModal();

    await waitFor(() => {
      expect(screen.getByText('No files uploaded')).toBeDefined();
    });
  });

  it('should trigger authenticated download for a selected file', async () => {
    setupMockGet({ ...BASE_APP, files: SAMPLE_FILES, fileCount: 2 });

    renderPage();
    await openDetailModal();

    await waitFor(() => {
      expect(screen.getByText('resume.pdf')).toBeDefined();
    });

    const downloadButtons = screen.getAllByText('Download');
    expect(downloadButtons).toHaveLength(2);

    await userEvent.click(downloadButtons[0]);

    expect(mockDownloadFile).toHaveBeenCalledWith(
      `/admin/membership-applications/${BASE_APP.id}/files/file-001`,
      'resume.pdf',
    );
  });
});
