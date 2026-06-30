import * as fc from 'fast-check';
import { Test, TestingModule } from '@nestjs/testing';

import { PrismaService } from '../../prisma/prisma.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { FileUploadService } from '../../common/services/file-upload.service';
import { AdminMembershipApplicationsService } from './membership-applications.service';

/**
 * Feature: membership-application-file-uploads, Property 10: API response includes file metadata
 * Validates: Requirements 3.1, 3.2, 5.5, 6.5
 *
 * For any membership application retrieved via API, the response should include
 * an array of file metadata objects containing id, originalName, mimeType,
 * sizeBytes, and createdAt for each associated file.
 */

// --- Arbitraries ---

const uuidArb = fc.uuid();

const nonEmptyStringArb = fc
  .string({ minLength: 1, maxLength: 100 })
  .filter((s) => s.trim().length > 0);

const membershipTypeArb = fc.constantFrom(
  'FULL',
  'UNDERGRADUATE',
  'CORPORATE',
  'HONORARY',
);

const applicationArb = fc.record({
  id: uuidArb,
  fullName: nonEmptyStringArb,
  email: fc.emailAddress(),
  institution: nonEmptyStringArb,
  membershipType: membershipTypeArb,
  status: fc.constantFrom('PENDING', 'APPROVED', 'REJECTED'),
  gdprConsent: fc.constant(true),
  reviewedById: fc.constant(null),
  reviewedAt: fc.constant(null),
  reviewNote: fc.constant(null),
  createdAt: fc.date({ min: new Date('2020-01-01'), max: new Date('2030-01-01') }),
  updatedAt: fc.date({ min: new Date('2020-01-01'), max: new Date('2030-01-01') }),
});

const allowedMimeTypes = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'image/jpeg',
  'image/png',
];

const fileRecordArb = fc.record({
  id: uuidArb,
  originalName: nonEmptyStringArb,
  storagePath: nonEmptyStringArb,
  mimeType: fc.constantFrom(...allowedMimeTypes),
  sizeBytes: fc.integer({ min: 1, max: 10 * 1024 * 1024 }),
  entityType: fc.constant('MEMBERSHIP_APPLICATION'),
  entityId: uuidArb,
  uploadedById: uuidArb,
  createdAt: fc.date({ min: new Date('2020-01-01'), max: new Date('2030-01-01') }),
});

/** Generates 0 to 5 file records for a given application */
const filesForApplicationArb = (applicationId: string) =>
  fc.array(fileRecordArb, { minLength: 0, maxLength: 5 }).map((files) =>
    files.map((f) => ({
      ...f,
      entityType: 'MEMBERSHIP_APPLICATION',
      entityId: applicationId,
    })),
  );

// --- Test Suite ---

describe('Property 10: API response includes file metadata', () => {
  let service: AdminMembershipApplicationsService;
  let prismaMock: {
    membershipApplication: { findUnique: jest.Mock };
  };
  let auditLogsMock: { createLog: jest.Mock };
  let fileUploadMock: {
    uploadFiles: jest.Mock;
    getFilesByEntity: jest.Mock;
    getFileStream: jest.Mock;
    validateFiles: jest.Mock;
  };

  beforeEach(async () => {
    prismaMock = {
      membershipApplication: {
        findUnique: jest.fn(),
      },
    };
    auditLogsMock = { createLog: jest.fn().mockResolvedValue(undefined) };
    fileUploadMock = {
      uploadFiles: jest.fn().mockResolvedValue([]),
      getFilesByEntity: jest.fn().mockResolvedValue([]),
      getFileStream: jest.fn(),
      validateFiles: jest.fn().mockResolvedValue(undefined),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AdminMembershipApplicationsService,
        { provide: PrismaService, useValue: prismaMock },
        { provide: AuditLogsService, useValue: auditLogsMock },
        { provide: FileUploadService, useValue: fileUploadMock },
      ],
    }).compile();

    service = module.get<AdminMembershipApplicationsService>(
      AdminMembershipApplicationsService,
    );
  });

  /**
   * Validates: Requirements 3.1, 3.2, 5.5, 6.5
   */
  it('should include a files array with correct metadata for any application with 0 to 5 files', async () => {
    await fc.assert(
      fc.asyncProperty(
        applicationArb.chain((app) =>
          filesForApplicationArb(app.id).map((files) => ({ app, files })),
        ),
        async ({ app, files }) => {
          // Reset mocks per iteration
          prismaMock.membershipApplication.findUnique.mockReset();
          fileUploadMock.getFilesByEntity.mockReset();

          prismaMock.membershipApplication.findUnique.mockResolvedValue(app);
          fileUploadMock.getFilesByEntity.mockResolvedValue(files);

          const result = await service.findOne(app.id);

          // 1. Response includes a `files` array
          expect(result.files).toBeDefined();
          expect(Array.isArray(result.files)).toBe(true);

          // 2. The files array length matches the number of associated files
          expect(result.files).toHaveLength(files.length);

          // 3. Each file metadata object has id, originalName, mimeType, sizeBytes, createdAt
          for (let i = 0; i < result.files.length; i++) {
            const meta = result.files[i];
            const source = files[i];

            expect(meta).toHaveProperty('id');
            expect(meta).toHaveProperty('originalName');
            expect(meta).toHaveProperty('mimeType');
            expect(meta).toHaveProperty('sizeBytes');
            expect(meta).toHaveProperty('createdAt');

            expect(meta.id).toBe(source.id);
            expect(meta.originalName).toBe(source.originalName);
            expect(meta.mimeType).toBe(source.mimeType);
            expect(meta.sizeBytes).toBe(source.sizeBytes);
            expect(meta.createdAt).toEqual(source.createdAt);
          }

          // 4. File metadata should NOT include internal fields like storagePath
          for (const meta of result.files) {
            expect(meta).not.toHaveProperty('storagePath');
            expect(meta).not.toHaveProperty('uploadedById');
            expect(meta).not.toHaveProperty('entityType');
            expect(meta).not.toHaveProperty('entityId');
          }
        },
      ),
      { numRuns: 100 },
    );
  });
});
