import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { AdminMembershipApplicationsService } from './membership-applications.service';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { FileUploadService } from '../../common/services/file-upload.service';

/**
 * Unit tests for application retrieval endpoint (findOne)
 * Validates: Requirements 3.1, 3.2, 3.4, 5.5, 6.5
 */

const mockApplication = {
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
};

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
];

describe('AdminMembershipApplicationsService - findOne', () => {
  let service: AdminMembershipApplicationsService;
  let prismaService: any;
  let fileUploadService: any;

  beforeEach(async () => {
    const mockPrismaService = {
      membershipApplication: {
        findUnique: jest.fn(),
        findMany: jest.fn(),
        count: jest.fn(),
        update: jest.fn(),
      },
    };

    const mockFileUploadService = {
      getFilesByEntity: jest.fn(),
    };

    const mockAuditLogsService = {
      createLog: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AdminMembershipApplicationsService,
        { provide: PrismaService, useValue: mockPrismaService },
        { provide: AuditLogsService, useValue: mockAuditLogsService },
        { provide: FileUploadService, useValue: mockFileUploadService },
      ],
    }).compile();

    service = module.get(AdminMembershipApplicationsService);
    prismaService = module.get(PrismaService);
    fileUploadService = module.get(FileUploadService);
  });

  describe('GET with files present', () => {
    it('should return application with files array and fileCount', async () => {
      prismaService.membershipApplication.findUnique.mockResolvedValue(mockApplication);
      fileUploadService.getFilesByEntity.mockResolvedValue(mockFiles);

      const result = await service.findOne('app-uuid-1');

      expect(result.id).toBe('app-uuid-1');
      expect(result.files).toHaveLength(2);
      expect(result.fileCount).toBe(2);
      expect(fileUploadService.getFilesByEntity).toHaveBeenCalledWith(
        'MEMBERSHIP_APPLICATION',
        'app-uuid-1',
      );
    });
  });

  describe('GET with no files', () => {
    it('should return application with empty files array and fileCount 0', async () => {
      prismaService.membershipApplication.findUnique.mockResolvedValue(mockApplication);
      fileUploadService.getFilesByEntity.mockResolvedValue([]);

      const result = await service.findOne('app-uuid-1');

      expect(result.files).toEqual([]);
      expect(result.fileCount).toBe(0);
    });
  });

  describe('file metadata structure', () => {
    it('should map each file to FileMetadataDto shape (id, originalName, mimeType, sizeBytes, createdAt)', async () => {
      prismaService.membershipApplication.findUnique.mockResolvedValue(mockApplication);
      fileUploadService.getFilesByEntity.mockResolvedValue([mockFiles[0]]);

      const result = await service.findOne('app-uuid-1');
      const file = result.files[0];

      expect(file).toEqual({
        id: 'file-uuid-1',
        originalName: 'diploma.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 204800,
        createdAt: mockFiles[0].createdAt,
      });
    });

    it('should NOT expose storagePath, entityType, entityId, or uploadedById', async () => {
      prismaService.membershipApplication.findUnique.mockResolvedValue(mockApplication);
      fileUploadService.getFilesByEntity.mockResolvedValue(mockFiles);

      const result = await service.findOne('app-uuid-1');

      for (const file of result.files) {
        expect(file).not.toHaveProperty('storagePath');
        expect(file).not.toHaveProperty('entityType');
        expect(file).not.toHaveProperty('entityId');
        expect(file).not.toHaveProperty('uploadedById');
      }
    });
  });

  describe('fileCount accuracy', () => {
    it('should have fileCount matching the length of files array', async () => {
      prismaService.membershipApplication.findUnique.mockResolvedValue(mockApplication);
      fileUploadService.getFilesByEntity.mockResolvedValue(mockFiles);

      const result = await service.findOne('app-uuid-1');

      expect(result.fileCount).toBe(result.files.length);
    });

    it('should return fileCount of 5 when 5 files are associated', async () => {
      const fiveFiles = Array.from({ length: 5 }, (_, i) => ({
        ...mockFiles[0],
        id: `file-uuid-${i}`,
        originalName: `file-${i}.pdf`,
      }));

      prismaService.membershipApplication.findUnique.mockResolvedValue(mockApplication);
      fileUploadService.getFilesByEntity.mockResolvedValue(fiveFiles);

      const result = await service.findOne('app-uuid-1');

      expect(result.fileCount).toBe(5);
      expect(result.files).toHaveLength(5);
    });
  });

  describe('application not found', () => {
    it('should throw NotFoundException when application does not exist', async () => {
      prismaService.membershipApplication.findUnique.mockResolvedValue(null);

      await expect(service.findOne('non-existent-id')).rejects.toThrow(NotFoundException);
      await expect(service.findOne('non-existent-id')).rejects.toThrow(
        'Membership application not found',
      );
    });
  });

  describe('application fields are preserved', () => {
    it('should spread all application fields into the response', async () => {
      prismaService.membershipApplication.findUnique.mockResolvedValue(mockApplication);
      fileUploadService.getFilesByEntity.mockResolvedValue([]);

      const result = await service.findOne('app-uuid-1');

      expect(result.fullName).toBe('Jane Doe');
      expect(result.email).toBe('jane@example.com');
      expect(result.institution).toBe('MIT');
      expect(result.membershipType).toBe('REGULAR');
      expect(result.status).toBe('PENDING');
      expect(result.gdprConsent).toBe(true);
    });
  });
});
