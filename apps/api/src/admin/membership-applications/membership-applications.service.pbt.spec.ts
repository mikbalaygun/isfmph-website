import * as fc from 'fast-check';
import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException, BadRequestException } from '@nestjs/common';

import { PrismaService } from '../../prisma/prisma.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { FileUploadService } from '../../common/services/file-upload.service';
import { AdminMembershipApplicationsService } from './membership-applications.service';

/**
 * Feature: admin-panel, Property 13: Başvuru Onaylama Durum Geçişi
 * Validates: Requirements 6.6
 *
 * For any PENDING durumundaki başvuru, onaylama işlemi sonrası durumu
 * APPROVED olmalı, reviewedById işlemi yapan kullanıcının ID'sine ve
 * reviewedAt işlem zamanına eşit olmalıdır.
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

// --- Test Suite ---

describe('Property 13: Başvuru Onaylama Durum Geçişi', () => {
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
  let fileUploadMock: { uploadFiles: jest.Mock; getFilesByEntity: jest.Mock; getFileStream: jest.Mock; validateFiles: jest.Mock };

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

  it('should transition PENDING application to APPROVED with correct reviewedById and reviewedAt', async () => {
    await fc.assert(
      fc.asyncProperty(
        pendingApplicationArb,
        uuidArb,
        async (application, actorUserId) => {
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

          const result = await service.approve(application.id, actorUserId);

          // 1. Status becomes APPROVED
          expect(result.status).toBe('APPROVED');

          // 2. reviewedById equals the actor's user ID
          expect(result.reviewedById).toBe(actorUserId);

          // 3. reviewedAt is set (not null)
          expect(result.reviewedAt).not.toBeNull();
          expect(result.reviewedAt).toBeInstanceOf(Date);

          // 4. Audit log is created
          expect(auditLogsMock.createLog).toHaveBeenCalledWith(
            actorUserId,
            'APPLICATION_APPROVED',
            'MembershipApplication',
            application.id,
            expect.objectContaining({
              fullName: application.fullName,
              email: application.email,
            }),
          );
        },
      ),
      { numRuns: 100 },
    );
  });
});


/**
 * Feature: admin-panel, Property 14: Başvuru Reddetme Durum Geçişi
 * Validates: Requirements 6.7
 *
 * For any PENDING durumundaki başvuru ve isteğe bağlı red notu,
 * reddetme işlemi sonrası durumu REJECTED olmalı ve gönderilen
 * reviewNote kaydedilmiş olmalıdır.
 */

describe('Property 14: Başvuru Reddetme Durum Geçişi', () => {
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
  let fileUploadMock: { uploadFiles: jest.Mock; getFilesByEntity: jest.Mock; getFileStream: jest.Mock; validateFiles: jest.Mock };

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

  it('should transition PENDING application to REJECTED with correct reviewNote, reviewedById and reviewedAt', async () => {
    const optionalReviewNoteArb = fc.oneof(
      fc.constant(undefined),
      fc.string({ minLength: 0, maxLength: 500 }),
    );

    await fc.assert(
      fc.asyncProperty(
        pendingApplicationArb,
        uuidArb,
        optionalReviewNoteArb,
        async (application, actorUserId, reviewNote) => {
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

          const result = await service.reject(
            application.id,
            { reviewNote },
            actorUserId,
          );

          // 1. Status becomes REJECTED
          expect(result.status).toBe('REJECTED');

          // 2. reviewedById equals the actor's user ID
          expect(result.reviewedById).toBe(actorUserId);

          // 3. reviewedAt is set (not null)
          expect(result.reviewedAt).not.toBeNull();
          expect(result.reviewedAt).toBeInstanceOf(Date);

          // 4. reviewNote is saved (matches the input or null if not provided)
          if (reviewNote !== undefined) {
            expect(result.reviewNote).toBe(reviewNote);
          } else {
            expect(result.reviewNote).toBeNull();
          }

          // 5. Audit log is created
          expect(auditLogsMock.createLog).toHaveBeenCalledWith(
            actorUserId,
            'APPLICATION_REJECTED',
            'MembershipApplication',
            application.id,
            expect.objectContaining({
              fullName: application.fullName,
              email: application.email,
              reviewNote,
            }),
          );
        },
      ),
      { numRuns: 100 },
    );
  });
});
