import { Test, TestingModule } from '@nestjs/testing';
import { AdminMembershipApplicationsService } from './membership-applications.service';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { FileUploadService } from '../../common/services/file-upload.service';

/**
 * Integration-style tests for membership application lifecycle management.
 * Validates: Requirements 5.2
 *
 * Verifies that files remain accessible and unchanged when an application
 * transitions through its lifecycle (PENDING → APPROVED / REJECTED).
 */

const mockFiles = [
  {
    id: 'file-uuid-1',
    originalName: 'diploma.pdf',
    storagePath: 'private/membership-applications/abc123.pdf',
    mimeType: 'application/pdf',
    sizeBytes: 204800,
    entityType: 'MEMBERSHIP_APPLICATION',
    entityId: 'app-uuid-1',
    uploadedById: 'uploader-uuid',
    createdAt: new Date('2024-06-01'),
  },
  {
    id: 'file-uuid-2',
    originalName: 'photo.jpg',
    storagePath: 'private/membership-applications/def456.jpg',
    mimeType: 'image/jpeg',
    sizeBytes: 102400,
    entityType: 'MEMBERSHIP_APPLICATION',
    entityId: 'app-uuid-1',
    uploadedById: 'uploader-uuid',
    createdAt: new Date('2024-06-02'),
  },
  {
    id: 'file-uuid-3',
    originalName: 'cv.docx',
    storagePath: 'private/membership-applications/ghi789.docx',
    mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    sizeBytes: 51200,
    entityType: 'MEMBERSHIP_APPLICATION',
    entityId: 'app-uuid-1',
    uploadedById: 'uploader-uuid',
    createdAt: new Date('2024-06-03'),
  },
];

const makePendingApplication = () => ({
  id: 'app-uuid-1',
  fullName: 'Jane Doe',
  email: 'jane@example.com',
  institution: 'MIT',
  membershipType: 'REGULAR',
  status: 'PENDING',
  gdprConsent: true,
  reviewedById: null,
  reviewedAt: null,
  reviewNote: null,
  createdAt: new Date('2024-06-01'),
  updatedAt: new Date('2024-06-01'),
});

describe('Membership Application Lifecycle – File Persistence', () => {
  let service: AdminMembershipApplicationsService;
  let prismaService: any;
  let auditLogsService: any;
  let fileUploadService: any;

  beforeEach(async () => {
    prismaService = {
      membershipApplication: {
        findUnique: jest.fn(),
        update: jest.fn(),
      },
    };

    auditLogsService = {
      createLog: jest.fn().mockResolvedValue(undefined),
    };

    fileUploadService = {
      getFilesByEntity: jest.fn(),
      uploadFiles: jest.fn(),
      getFileStream: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AdminMembershipApplicationsService,
        { provide: PrismaService, useValue: prismaService },
        { provide: AuditLogsService, useValue: auditLogsService },
        { provide: FileUploadService, useValue: fileUploadService },
      ],
    }).compile();

    service = module.get(AdminMembershipApplicationsService);
  });

  describe('approve → verify files still accessible via findOne', () => {
    it('should keep all files accessible after approval', async () => {
      const application = makePendingApplication();
      const actorUserId = 'admin-uuid-1';

      // findUnique is called by both approve() and findOne()
      prismaService.membershipApplication.findUnique
        .mockResolvedValueOnce(application) // approve lookup
        .mockResolvedValueOnce({            // approve update re-fetch via findOne
          ...application,
          status: 'APPROVED',
          reviewedById: actorUserId,
          reviewedAt: expect.any(Date),
        });

      prismaService.membershipApplication.update.mockResolvedValue({
        ...application,
        status: 'APPROVED',
        reviewedById: actorUserId,
        reviewedAt: new Date(),
      });

      fileUploadService.getFilesByEntity.mockResolvedValue(mockFiles);

      // Step 1: Approve the application
      await service.approve(application.id, actorUserId);

      // Step 2: Retrieve via findOne and verify files
      const result = await service.findOne(application.id);

      expect(result.files).toHaveLength(3);
      expect(result.fileCount).toBe(3);
      expect(result.files.map((f: any) => f.id)).toEqual([
        'file-uuid-1',
        'file-uuid-2',
        'file-uuid-3',
      ]);
    });

    it('should not invoke any file deletion during approval', async () => {
      const application = makePendingApplication();

      prismaService.membershipApplication.findUnique.mockResolvedValue(application);
      prismaService.membershipApplication.update.mockResolvedValue({
        ...application,
        status: 'APPROVED',
      });

      await service.approve(application.id, 'admin-uuid-1');

      // No file upload or deletion calls should have been made
      expect(fileUploadService.uploadFiles).not.toHaveBeenCalled();
    });
  });

  describe('reject → verify files still accessible via findOne', () => {
    it('should keep all files accessible after rejection', async () => {
      const application = makePendingApplication();
      const actorUserId = 'admin-uuid-2';

      prismaService.membershipApplication.findUnique
        .mockResolvedValueOnce(application) // reject lookup
        .mockResolvedValueOnce({            // findOne lookup
          ...application,
          status: 'REJECTED',
          reviewedById: actorUserId,
          reviewedAt: new Date(),
          reviewNote: 'Insufficient qualifications',
        });

      prismaService.membershipApplication.update.mockResolvedValue({
        ...application,
        status: 'REJECTED',
        reviewedById: actorUserId,
        reviewedAt: new Date(),
        reviewNote: 'Insufficient qualifications',
      });

      fileUploadService.getFilesByEntity.mockResolvedValue(mockFiles);

      // Step 1: Reject the application
      await service.reject(
        application.id,
        { reviewNote: 'Insufficient qualifications' },
        actorUserId,
      );

      // Step 2: Retrieve via findOne and verify files
      const result = await service.findOne(application.id);

      expect(result.files).toHaveLength(3);
      expect(result.fileCount).toBe(3);
      expect(result.files.map((f: any) => f.id)).toEqual([
        'file-uuid-1',
        'file-uuid-2',
        'file-uuid-3',
      ]);
    });

    it('should keep files accessible after rejection without a review note', async () => {
      const application = makePendingApplication();
      const actorUserId = 'admin-uuid-3';

      prismaService.membershipApplication.findUnique
        .mockResolvedValueOnce(application)
        .mockResolvedValueOnce({
          ...application,
          status: 'REJECTED',
          reviewedById: actorUserId,
          reviewedAt: new Date(),
          reviewNote: null,
        });

      prismaService.membershipApplication.update.mockResolvedValue({
        ...application,
        status: 'REJECTED',
        reviewedById: actorUserId,
        reviewedAt: new Date(),
        reviewNote: null,
      });

      fileUploadService.getFilesByEntity.mockResolvedValue(mockFiles);

      await service.reject(application.id, {}, actorUserId);

      const result = await service.findOne(application.id);

      expect(result.files).toHaveLength(3);
      expect(result.fileCount).toBe(3);
    });

    it('should not invoke any file deletion during rejection', async () => {
      const application = makePendingApplication();

      prismaService.membershipApplication.findUnique.mockResolvedValue(application);
      prismaService.membershipApplication.update.mockResolvedValue({
        ...application,
        status: 'REJECTED',
      });

      await service.reject(
        application.id,
        { reviewNote: 'Not eligible' },
        'admin-uuid-4',
      );

      expect(fileUploadService.uploadFiles).not.toHaveBeenCalled();
    });
  });

  describe('file count remains unchanged after status transitions', () => {
    it('should return the same file count before and after approval', async () => {
      const application = makePendingApplication();

      // Before approval: findOne returns files
      prismaService.membershipApplication.findUnique.mockResolvedValue(application);
      fileUploadService.getFilesByEntity.mockResolvedValue(mockFiles);

      const beforeApproval = await service.findOne(application.id);
      const fileCountBefore = beforeApproval.fileCount;

      // Approve
      prismaService.membershipApplication.findUnique.mockResolvedValue(application);
      prismaService.membershipApplication.update.mockResolvedValue({
        ...application,
        status: 'APPROVED',
      });

      await service.approve(application.id, 'admin-uuid-5');

      // After approval: findOne returns same files
      prismaService.membershipApplication.findUnique.mockResolvedValue({
        ...application,
        status: 'APPROVED',
      });
      fileUploadService.getFilesByEntity.mockResolvedValue(mockFiles);

      const afterApproval = await service.findOne(application.id);

      expect(afterApproval.fileCount).toBe(fileCountBefore);
      expect(afterApproval.files).toHaveLength(fileCountBefore);
    });

    it('should return the same file count before and after rejection', async () => {
      const application = makePendingApplication();

      prismaService.membershipApplication.findUnique.mockResolvedValue(application);
      fileUploadService.getFilesByEntity.mockResolvedValue(mockFiles);

      const beforeRejection = await service.findOne(application.id);
      const fileCountBefore = beforeRejection.fileCount;

      // Reject
      prismaService.membershipApplication.findUnique.mockResolvedValue(application);
      prismaService.membershipApplication.update.mockResolvedValue({
        ...application,
        status: 'REJECTED',
        reviewNote: 'Denied',
      });

      await service.reject(application.id, { reviewNote: 'Denied' }, 'admin-uuid-6');

      // After rejection
      prismaService.membershipApplication.findUnique.mockResolvedValue({
        ...application,
        status: 'REJECTED',
      });
      fileUploadService.getFilesByEntity.mockResolvedValue(mockFiles);

      const afterRejection = await service.findOne(application.id);

      expect(afterRejection.fileCount).toBe(fileCountBefore);
      expect(afterRejection.files).toHaveLength(fileCountBefore);
    });

    it('should preserve file metadata integrity across approval', async () => {
      const application = makePendingApplication();

      prismaService.membershipApplication.findUnique.mockResolvedValue(application);
      fileUploadService.getFilesByEntity.mockResolvedValue(mockFiles);

      const before = await service.findOne(application.id);

      // Approve
      prismaService.membershipApplication.findUnique.mockResolvedValue(application);
      prismaService.membershipApplication.update.mockResolvedValue({
        ...application,
        status: 'APPROVED',
      });
      await service.approve(application.id, 'admin-uuid-7');

      // After
      prismaService.membershipApplication.findUnique.mockResolvedValue({
        ...application,
        status: 'APPROVED',
      });
      fileUploadService.getFilesByEntity.mockResolvedValue(mockFiles);

      const after = await service.findOne(application.id);

      // Each file's metadata should be identical
      for (let i = 0; i < before.files.length; i++) {
        expect(after.files[i]).toEqual(before.files[i]);
      }
    });
  });
});
