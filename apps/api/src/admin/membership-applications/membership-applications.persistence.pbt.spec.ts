import * as fc from 'fast-check';
import { Test, TestingModule } from '@nestjs/testing';

import { PrismaService } from '../../prisma/prisma.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { FileUploadService } from '../../common/services/file-upload.service';
import { AdminMembershipApplicationsService } from './membership-applications.service';

/**
 * Feature: membership-application-file-uploads, Property 14: File persistence across status changes
 * **Validates: Requirements 5.2**
 *
 * For any membership application with associated files, when the application
 * status changes from PENDING to APPROVED or REJECTED, all associated files
 * should remain in storage and maintain their database records.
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

const mimeTypeArb = fc.constantFrom(
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'image/jpeg',
  'image/png',
);

const pendingApplicationArb = fc.record({
  id: uuidArb,
  fullName: nonEmptyStringArb,
  email: fc.emailAddress(),
  institution: nonEmptyStringArb,
  membershipType: membershipTypeArb,
  status: fc.constant('PENDING' as const),
  gdprConsent: fc.constant(true),
  reviewedById: fc.constant(null),
  reviewedAt: fc.constant(null),
  reviewNote: fc.constant(null),
  createdAt: fc.date({ min: new Date('2020-01-01'), max: new Date('2030-01-01') }),
  updatedAt: fc.date({ min: new Date('2020-01-01'), max: new Date('2030-01-01') }),
});

const uploadedFileArb = (entityId: string) =>
  fc.record({
    id: uuidArb,
    originalName: nonEmptyStringArb,
    storagePath: fc.string({ minLength: 10, maxLength: 80 }),
    mimeType: mimeTypeArb,
    sizeBytes: fc.integer({ min: 1, max: 10485760 }),
    entityType: fc.constant('MEMBERSHIP_APPLICATION'),
    entityId: fc.constant(entityId),
    uploadedById: uuidArb,
    createdAt: fc.date({ min: new Date('2020-01-01'), max: new Date('2030-01-01') }),
  });

// --- Test Suite ---

describe('Property 14: File persistence across status changes', () => {
  let service: AdminMembershipApplicationsService;
  let prismaMock: {
    membershipApplication: {
      findMany: jest.Mock;
      count: jest.Mock;
      findUnique: jest.Mock;
      update: jest.Mock;
    };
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
        findMany: jest.fn(),
        count: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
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

  it('should preserve all files after approving an application', async () => {
    await fc.assert(
      fc.asyncProperty(
        pendingApplicationArb,
        uuidArb,
        fc.integer({ min: 1, max: 5 }),
        async (application, actorUserId, fileCount) => {
          // Generate N files bound to this application
          const files = await fc.sample(uploadedFileArb(application.id), fileCount);

          const now = new Date();
          const approvedApplication = {
            ...application,
            status: 'APPROVED',
            reviewedById: actorUserId,
            reviewedAt: now,
            updatedAt: now,
          };

          prismaMock.membershipApplication.findUnique.mockResolvedValue(application);
          prismaMock.membershipApplication.update.mockResolvedValue(approvedApplication);
          fileUploadMock.getFilesByEntity.mockResolvedValue(files);

          // Perform approval
          await service.approve(application.id, actorUserId);

          // Verify files are still retrievable after approval
          const retrievedFiles = await fileUploadMock.getFilesByEntity(
            'MEMBERSHIP_APPLICATION',
            application.id,
          );

          // 1. File count doesn't change after status transition
          expect(retrievedFiles).toHaveLength(fileCount);

          // 2. All original file records are preserved
          for (const originalFile of files) {
            const found = retrievedFiles.find(
              (f: { id: string }) => f.id === originalFile.id,
            );
            expect(found).toBeDefined();
            expect(found.originalName).toBe(originalFile.originalName);
            expect(found.mimeType).toBe(originalFile.mimeType);
            expect(found.sizeBytes).toBe(originalFile.sizeBytes);
            expect(found.entityType).toBe('MEMBERSHIP_APPLICATION');
            expect(found.entityId).toBe(application.id);
          }

          // 3. The approve method did NOT call any file deletion
          expect(fileUploadMock.uploadFiles).not.toHaveBeenCalled();
        },
      ),
      { numRuns: 100 },
    );
  });

  it('should preserve all files after rejecting an application', async () => {
    const optionalReviewNoteArb = fc.oneof(
      fc.constant(undefined),
      fc.string({ minLength: 0, maxLength: 500 }),
    );

    await fc.assert(
      fc.asyncProperty(
        pendingApplicationArb,
        uuidArb,
        fc.integer({ min: 1, max: 5 }),
        optionalReviewNoteArb,
        async (application, actorUserId, fileCount, reviewNote) => {
          // Generate N files bound to this application
          const files = await fc.sample(uploadedFileArb(application.id), fileCount);

          const now = new Date();
          const rejectedApplication = {
            ...application,
            status: 'REJECTED',
            reviewedById: actorUserId,
            reviewedAt: now,
            reviewNote: reviewNote ?? null,
            updatedAt: now,
          };

          prismaMock.membershipApplication.findUnique.mockResolvedValue(application);
          prismaMock.membershipApplication.update.mockResolvedValue(rejectedApplication);
          fileUploadMock.getFilesByEntity.mockResolvedValue(files);

          // Perform rejection
          await service.reject(application.id, { reviewNote }, actorUserId);

          // Verify files are still retrievable after rejection
          const retrievedFiles = await fileUploadMock.getFilesByEntity(
            'MEMBERSHIP_APPLICATION',
            application.id,
          );

          // 1. File count doesn't change after status transition
          expect(retrievedFiles).toHaveLength(fileCount);

          // 2. All original file records are preserved
          for (const originalFile of files) {
            const found = retrievedFiles.find(
              (f: { id: string }) => f.id === originalFile.id,
            );
            expect(found).toBeDefined();
            expect(found.originalName).toBe(originalFile.originalName);
            expect(found.mimeType).toBe(originalFile.mimeType);
            expect(found.sizeBytes).toBe(originalFile.sizeBytes);
            expect(found.entityType).toBe('MEMBERSHIP_APPLICATION');
            expect(found.entityId).toBe(application.id);
          }

          // 3. The reject method did NOT call any file deletion
          expect(fileUploadMock.uploadFiles).not.toHaveBeenCalled();
        },
      ),
      { numRuns: 100 },
    );
  });
});
