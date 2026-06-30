import * as fc from 'fast-check';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { FileUploadService } from '../../common/services/file-upload.service';
import { AdminMembershipApplicationsService } from './membership-applications.service';
import { ApplicationStatus } from '@prisma/client';

/**
 * Feature: membership-applications-not-showing
 * Property 1: Fault Condition - List Endpoint Returns Empty Array Despite Data Existing
 * **Validates: Requirements 2.1, 2.2, 2.3**
 *
 * CRITICAL: This test MUST FAIL on unfixed code - failure confirms the bug exists
 * DO NOT attempt to fix the test or the code when it fails
 * NOTE: This test encodes the expected behavior - it will validate the fix when it passes after implementation
 * GOAL: Surface counterexamples that demonstrate the bug exists
 *
 * For any request to GET /admin/membership-applications where membership applications
 * exist in the database, the findAll method SHALL return all applications ordered by
 * createdAt descending, with correct pagination metadata including the actual total count.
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

const applicationStatusArb = fc.constantFrom<ApplicationStatus>(
  'PENDING',
  'APPROVED',
  'REJECTED',
);

const membershipApplicationArb = fc.record({
  id: uuidArb,
  fullName: nonEmptyStringArb,
  email: fc.emailAddress(),
  institution: nonEmptyStringArb,
  membershipType: membershipTypeArb,
  status: applicationStatusArb,
  gdprConsent: fc.constant(true),
  reviewedById: fc.oneof(fc.constant(null), uuidArb),
  reviewedAt: fc.oneof(
    fc.constant(null),
    fc.date({ min: new Date('2020-01-01'), max: new Date('2030-01-01'), noInvalidDate: true }),
  ),
  reviewNote: fc.oneof(fc.constant(null), nonEmptyStringArb),
  createdAt: fc.date({ min: new Date('2020-01-01'), max: new Date('2030-01-01'), noInvalidDate: true }),
  updatedAt: fc.date({ min: new Date('2020-01-01'), max: new Date('2030-01-01'), noInvalidDate: true }),
});

// --- Test Suite ---

describe('Property 1: Fault Condition - List Endpoint Returns Empty Array Despite Data Existing', () => {
  let service: AdminMembershipApplicationsService;
  let prismaMock: {
    membershipApplication: {
      findMany: jest.Mock;
      count: jest.Mock;
      findUnique: jest.Mock;
      update: jest.Mock;
    };
    uploadedFile: {
      groupBy: jest.Mock;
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
      uploadedFile: {
        groupBy: jest.fn().mockResolvedValue([]),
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

  it('should return non-empty results when applications exist in database (no filters)', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.array(membershipApplicationArb, { minLength: 1, maxLength: 20 }),
        async (applications) => {
          // Sort applications by createdAt descending (expected order)
          const sortedApplications = [...applications].sort(
            (a, b) => b.createdAt.getTime() - a.createdAt.getTime(),
          );

          prismaMock.membershipApplication.findMany.mockResolvedValue(
            sortedApplications,
          );
          prismaMock.membershipApplication.count.mockResolvedValue(
            applications.length,
          );

          const result = await service.findAll({ page: 1, limit: 20 });

          // EXPECTED BEHAVIOR: Should return non-empty array when data exists
          expect(result.data.length).toBeGreaterThan(0);
          expect(result.data.length).toBe(applications.length);

          // EXPECTED BEHAVIOR: Total count should match actual database count
          expect(result.meta.total).toBe(applications.length);

          // EXPECTED BEHAVIOR: Results should be ordered by createdAt descending
          for (let i = 0; i < result.data.length - 1; i++) {
            expect(result.data[i].createdAt.getTime()).toBeGreaterThanOrEqual(
              result.data[i + 1].createdAt.getTime(),
            );
          }
        },
      ),
      { numRuns: 50 },
    );
  });

  it('should return filtered results when status filter is applied', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.array(membershipApplicationArb, { minLength: 5, maxLength: 20 }),
        applicationStatusArb,
        async (applications, filterStatus) => {
          // Filter applications by status
          const filteredApplications = applications.filter(
            (app) => app.status === filterStatus,
          );

          // Sort by createdAt descending
          const sortedApplications = [...filteredApplications].sort(
            (a, b) => b.createdAt.getTime() - a.createdAt.getTime(),
          );

          prismaMock.membershipApplication.findMany.mockResolvedValue(
            sortedApplications,
          );
          prismaMock.membershipApplication.count.mockResolvedValue(
            filteredApplications.length,
          );

          const result = await service.findAll({ status: filterStatus, page: 1, limit: 20 });

          // EXPECTED BEHAVIOR: Should return correct count for filtered results
          expect(result.meta.total).toBe(filteredApplications.length);

          // EXPECTED BEHAVIOR: All returned items should match the filter
          result.data.forEach((app) => {
            expect(app.status).toBe(filterStatus);
          });

          // EXPECTED BEHAVIOR: Results should be ordered by createdAt descending
          for (let i = 0; i < result.data.length - 1; i++) {
            expect(result.data[i].createdAt.getTime()).toBeGreaterThanOrEqual(
              result.data[i + 1].createdAt.getTime(),
            );
          }
        },
      ),
      { numRuns: 50 },
    );
  });

  it('should return correct page with pagination parameters', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.array(membershipApplicationArb, { minLength: 10, maxLength: 30 }),
        fc.integer({ min: 1, max: 5 }),
        fc.integer({ min: 5, max: 15 }),
        async (applications, page, limit) => {
          const skip = (page - 1) * limit;
          const paginatedApplications = applications
            .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
            .slice(skip, skip + limit);

          prismaMock.membershipApplication.findMany.mockResolvedValue(
            paginatedApplications,
          );
          prismaMock.membershipApplication.count.mockResolvedValue(
            applications.length,
          );

          const result = await service.findAll({ page, limit });

          // EXPECTED BEHAVIOR: Should return correct pagination metadata
          expect(result.meta.page).toBe(page);
          expect(result.meta.limit).toBe(limit);
          expect(result.meta.total).toBe(applications.length);

          // EXPECTED BEHAVIOR: Should return correct number of items (or less if last page)
          expect(result.data.length).toBeLessThanOrEqual(limit);

          // EXPECTED BEHAVIOR: Results should be ordered by createdAt descending
          for (let i = 0; i < result.data.length - 1; i++) {
            expect(result.data[i].createdAt.getTime()).toBeGreaterThanOrEqual(
              result.data[i + 1].createdAt.getTime(),
            );
          }
        },
      ),
      { numRuns: 50 },
    );
  });
});

/**
 * Property 2: Preservation - Non-List Operations Unchanged
 * **Validates: Requirements 3.1, 3.2, 3.3, 3.4, 3.5**
 *
 * For any operation that is NOT the list endpoint (individual retrieval by ID, approve,
 * reject, authentication checks), the fixed code SHALL produce exactly the same behavior
 * as the original code, preserving all existing functionality for single application
 * operations and status transitions.
 */

describe('Property 2: Preservation - Non-List Operations Unchanged', () => {
  let service: AdminMembershipApplicationsService;
  let prismaMock: {
    membershipApplication: {
      findMany: jest.Mock;
      count: jest.Mock;
      findUnique: jest.Mock;
      update: jest.Mock;
    };
    uploadedFile: {
      groupBy: jest.Mock;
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
      uploadedFile: {
        groupBy: jest.fn().mockResolvedValue([]),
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
   * Preservation Test: findOne(id) returns correct application details
   * **Validates: Requirement 3.1**
   */
  it('should preserve findOne behavior - returns correct application details', async () => {
    await fc.assert(
      fc.asyncProperty(membershipApplicationArb, async (application) => {
        prismaMock.membershipApplication.findUnique.mockResolvedValue(
          application,
        );

        const result = await service.findOne(application.id);

        // PRESERVATION: findOne returns the application enriched with file metadata
        expect(result).toEqual({ ...application, files: [], fileCount: 0 });
        expect(prismaMock.membershipApplication.findUnique).toHaveBeenCalledWith({
          where: { id: application.id },
          include: {
            reviewer: { select: { fullName: true } },
            paymentConfirmer: { select: { fullName: true } },
          },
        });
      }),
      { numRuns: 50 },
    );
  });

  /**
   * Preservation Test: findOne throws NotFoundException when application doesn't exist
   * **Validates: Requirement 3.1**
   */
  it('should preserve findOne error behavior - throws NotFoundException for non-existent ID', async () => {
    await fc.assert(
      fc.asyncProperty(uuidArb, async (nonExistentId) => {
        prismaMock.membershipApplication.findUnique.mockResolvedValue(null);

        // PRESERVATION: findOne should throw NotFoundException
        await expect(service.findOne(nonExistentId)).rejects.toThrow(
          'Membership application not found',
        );
      }),
      { numRuns: 30 },
    );
  });

  /**
   * Preservation Test: approve(id) transitions PENDING to APPROVED and creates audit log
   * **Validates: Requirement 3.2**
   */
  it('should preserve approve behavior - transitions PENDING to APPROVED with audit log', async () => {
    await fc.assert(
      fc.asyncProperty(
        membershipApplicationArb,
        uuidArb,
        async (application, actorUserId) => {
          // Ensure application is PENDING for approval
          const pendingApplication = { ...application, status: 'PENDING' as ApplicationStatus };
          const approvedApplication = {
            ...pendingApplication,
            status: 'APPROVED' as ApplicationStatus,
            reviewedById: actorUserId,
            reviewedAt: expect.any(Date),
          };

          prismaMock.membershipApplication.findUnique.mockResolvedValue(
            pendingApplication,
          );
          prismaMock.membershipApplication.update.mockResolvedValue(
            approvedApplication,
          );

          const result = await service.approve(pendingApplication.id, actorUserId);

          // PRESERVATION: approve should update status to APPROVED
          expect(result.status).toBe('APPROVED');
          expect(result.reviewedById).toBe(actorUserId);

          // PRESERVATION: approve should call Prisma update with correct data
          expect(prismaMock.membershipApplication.update).toHaveBeenCalledWith({
            where: { id: pendingApplication.id },
            data: {
              status: 'APPROVED',
              reviewedById: actorUserId,
              reviewedAt: expect.any(Date),
            },
          });

          // PRESERVATION: approve should create audit log
          expect(auditLogsMock.createLog).toHaveBeenCalledWith(
            actorUserId,
            'APPLICATION_APPROVED',
            'MembershipApplication',
            pendingApplication.id,
            {
              fullName: pendingApplication.fullName,
              email: pendingApplication.email,
            },
          );
        },
      ),
      { numRuns: 50 },
    );
  });

  /**
   * Preservation Test: approve throws BadRequestException for non-PENDING applications
   * **Validates: Requirement 3.2**
   */
  it('should preserve approve validation - throws BadRequestException for already processed applications', async () => {
    await fc.assert(
      fc.asyncProperty(
        membershipApplicationArb,
        uuidArb,
        fc.constantFrom<ApplicationStatus>('APPROVED', 'REJECTED'),
        async (application, actorUserId, nonPendingStatus) => {
          const processedApplication = { ...application, status: nonPendingStatus };

          prismaMock.membershipApplication.findUnique.mockResolvedValue(
            processedApplication,
          );

          // PRESERVATION: approve should throw BadRequestException for non-PENDING
          await expect(
            service.approve(processedApplication.id, actorUserId),
          ).rejects.toThrow('Application already processed');

          // PRESERVATION: should not update or create audit log
          expect(prismaMock.membershipApplication.update).not.toHaveBeenCalled();
          expect(auditLogsMock.createLog).not.toHaveBeenCalled();
        },
      ),
      { numRuns: 30 },
    );
  });

  /**
   * Preservation Test: reject(id) transitions PENDING to REJECTED and creates audit log
   * **Validates: Requirement 3.3**
   */
  it('should preserve reject behavior - transitions PENDING to REJECTED with audit log', async () => {
    await fc.assert(
      fc.asyncProperty(
        membershipApplicationArb,
        uuidArb,
        fc.oneof(fc.constant(null), nonEmptyStringArb),
        async (application, actorUserId, reviewNote) => {
          // Ensure application is PENDING for rejection
          const pendingApplication = { ...application, status: 'PENDING' as ApplicationStatus };
          const rejectedApplication = {
            ...pendingApplication,
            status: 'REJECTED' as ApplicationStatus,
            reviewedById: actorUserId,
            reviewedAt: expect.any(Date),
            reviewNote: reviewNote ?? null,
          };

          prismaMock.membershipApplication.findUnique.mockResolvedValue(
            pendingApplication,
          );
          prismaMock.membershipApplication.update.mockResolvedValue(
            rejectedApplication,
          );

          const result = await service.reject(
            pendingApplication.id,
            { reviewNote: reviewNote ?? undefined },
            actorUserId,
          );

          // PRESERVATION: reject should update status to REJECTED
          expect(result.status).toBe('REJECTED');
          expect(result.reviewedById).toBe(actorUserId);
          expect(result.reviewNote).toBe(reviewNote ?? null);

          // PRESERVATION: reject should call Prisma update with correct data
          expect(prismaMock.membershipApplication.update).toHaveBeenCalledWith({
            where: { id: pendingApplication.id },
            data: {
              status: 'REJECTED',
              reviewedById: actorUserId,
              reviewedAt: expect.any(Date),
              reviewNote: reviewNote ?? null,
            },
          });

          // PRESERVATION: reject should create audit log
          expect(auditLogsMock.createLog).toHaveBeenCalledWith(
            actorUserId,
            'APPLICATION_REJECTED',
            'MembershipApplication',
            pendingApplication.id,
            {
              fullName: pendingApplication.fullName,
              email: pendingApplication.email,
              reviewNote: reviewNote ?? undefined,
            },
          );
        },
      ),
      { numRuns: 50 },
    );
  });

  /**
   * Preservation Test: reject throws BadRequestException for non-PENDING applications
   * **Validates: Requirement 3.3**
   */
  it('should preserve reject validation - throws BadRequestException for already processed applications', async () => {
    await fc.assert(
      fc.asyncProperty(
        membershipApplicationArb,
        uuidArb,
        fc.constantFrom<ApplicationStatus>('APPROVED', 'REJECTED'),
        async (application, actorUserId, nonPendingStatus) => {
          const processedApplication = { ...application, status: nonPendingStatus };

          prismaMock.membershipApplication.findUnique.mockResolvedValue(
            processedApplication,
          );

          // PRESERVATION: reject should throw BadRequestException for non-PENDING
          await expect(
            service.reject(processedApplication.id, {}, actorUserId),
          ).rejects.toThrow('Application already processed');

          // PRESERVATION: should not update or create audit log
          expect(prismaMock.membershipApplication.update).not.toHaveBeenCalled();
          expect(auditLogsMock.createLog).not.toHaveBeenCalled();
        },
      ),
      { numRuns: 30 },
    );
  });

  /**
   * Preservation Test: approve throws NotFoundException for non-existent application
   * **Validates: Requirement 3.2**
   */
  it('should preserve approve error handling - throws NotFoundException for non-existent ID', async () => {
    await fc.assert(
      fc.asyncProperty(uuidArb, uuidArb, async (nonExistentId, actorUserId) => {
        prismaMock.membershipApplication.findUnique.mockResolvedValue(null);

        // PRESERVATION: approve should throw NotFoundException
        await expect(service.approve(nonExistentId, actorUserId)).rejects.toThrow(
          'Membership application not found',
        );

        // PRESERVATION: should not update or create audit log
        expect(prismaMock.membershipApplication.update).not.toHaveBeenCalled();
        expect(auditLogsMock.createLog).not.toHaveBeenCalled();
      }),
      { numRuns: 30 },
    );
  });

  /**
   * Preservation Test: reject throws NotFoundException for non-existent application
   * **Validates: Requirement 3.3**
   */
  it('should preserve reject error handling - throws NotFoundException for non-existent ID', async () => {
    await fc.assert(
      fc.asyncProperty(uuidArb, uuidArb, async (nonExistentId, actorUserId) => {
        prismaMock.membershipApplication.findUnique.mockResolvedValue(null);

        // PRESERVATION: reject should throw NotFoundException
        await expect(
          service.reject(nonExistentId, {}, actorUserId),
        ).rejects.toThrow('Membership application not found');

        // PRESERVATION: should not update or create audit log
        expect(prismaMock.membershipApplication.update).not.toHaveBeenCalled();
        expect(auditLogsMock.createLog).not.toHaveBeenCalled();
      }),
      { numRuns: 30 },
    );
  });
});
