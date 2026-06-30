import * as fc from 'fast-check';
import { Test, TestingModule } from '@nestjs/testing';

import { PrismaService } from '../../prisma/prisma.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { FileUploadService } from '../../common/services/file-upload.service';
import { AdminMembershipApplicationsService } from './membership-applications.service';

/**
 * Feature: membership-application-file-uploads, Property 16: File count in response
 * Validates: Requirements 6.4
 *
 * For any membership application creation response, the response should include
 * a fileCount field that equals the number of successfully uploaded files.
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

/** Generates exactly N file records for a given application */
const filesOfCountArb = (applicationId: string, count: number) =>
  fc.array(fileRecordArb, { minLength: count, maxLength: count }).map((files) =>
    files.map((f) => ({
      ...f,
      entityType: 'MEMBERSHIP_APPLICATION',
      entityId: applicationId,
    })),
  );

// --- Test Suite ---

describe('Property 16: File count in response', () => {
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
   * Validates: Requirements 6.4
   *
   * For any application with 0 to 5 files, the response fileCount field
   * must exist and equal the length of the files array.
   */
  it('should return fileCount equal to the number of files for any file count 0-5', async () => {
    await fc.assert(
      fc.asyncProperty(
        applicationArb.chain((app) =>
          fc.integer({ min: 0, max: 5 }).chain((count) =>
            filesOfCountArb(app.id, count).map((files) => ({
              app,
              files,
              expectedCount: count,
            })),
          ),
        ),
        async ({ app, files, expectedCount }) => {
          prismaMock.membershipApplication.findUnique.mockReset();
          fileUploadMock.getFilesByEntity.mockReset();

          prismaMock.membershipApplication.findUnique.mockResolvedValue(app);
          fileUploadMock.getFilesByEntity.mockResolvedValue(files);

          const result = await service.findOne(app.id);

          // 1. fileCount field exists
          expect(result).toHaveProperty('fileCount');

          // 2. fileCount equals the length of the files array
          expect(result.fileCount).toBe(result.files.length);

          // 3. fileCount equals the expected number of files
          expect(result.fileCount).toBe(expectedCount);
        },
      ),
      { numRuns: 100 },
    );
  });
});
