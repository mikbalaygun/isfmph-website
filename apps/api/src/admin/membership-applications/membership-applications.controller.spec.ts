import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { Readable } from 'stream';
import { ReadStream } from 'fs';
import { AdminMembershipApplicationsController } from './membership-applications.controller';
import { AdminMembershipApplicationsService } from './membership-applications.service';

/**
 * Unit tests for file download endpoint (GET :applicationId/files/:fileId)
 * Validates: Requirements 3.3, 4.1, 4.2, 4.3, 4.4, 4.5
 */

// --- Helpers ---

function createMockStream(): ReadStream {
  const readable = new Readable({
    read() {
      this.push(Buffer.from('file-content'));
      this.push(null);
    },
  });
  return readable as unknown as ReadStream;
}

function createMockResponse() {
  const headers: Record<string, string> = {};
  const res: any = {
    set: jest.fn((obj: Record<string, string>) => {
      Object.assign(headers, obj);
      return res;
    }),
    getHeaders: () => headers,
  };
  return { res, headers };
}

function createMockRequest(
  userId: string,
  email = 'admin@test.com',
  roles: string[] = ['ADMIN'],
) {
  return {
    user: { userId, email, roles },
  } as any;
}

const mockFileRecord = {
  id: 'file-uuid-1',
  originalName: 'diploma.pdf',
  storagePath: 'private/membership-applications/file-uuid-1.pdf',
  mimeType: 'application/pdf',
  sizeBytes: 204800,
  entityType: 'MEMBERSHIP_APPLICATION',
  entityId: 'app-uuid-1',
  uploadedById: 'uploader-uuid',
  createdAt: new Date('2024-06-01'),
};

describe('AdminMembershipApplicationsController - downloadFile', () => {
  let controller: AdminMembershipApplicationsController;
  let serviceMock: {
    findAll: jest.Mock;
    findOne: jest.Mock;
    approve: jest.Mock;
    reject: jest.Mock;
    getFileForDownload: jest.Mock;
  };

  beforeEach(async () => {
    serviceMock = {
      findAll: jest.fn(),
      findOne: jest.fn(),
      approve: jest.fn(),
      reject: jest.fn(),
      getFileForDownload: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [AdminMembershipApplicationsController],
      providers: [
        {
          provide: AdminMembershipApplicationsService,
          useValue: serviceMock,
        },
      ],
    }).compile();

    controller = module.get<AdminMembershipApplicationsController>(
      AdminMembershipApplicationsController,
    );
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('download with valid authorization', () => {
    it('should stream the file and set correct headers for a PDF', async () => {
      const mockStream = createMockStream();
      const pipeSpy = jest.spyOn(mockStream, 'pipe').mockImplementation(() => mockStream as any);

      serviceMock.getFileForDownload.mockResolvedValue({
        stream: mockStream,
        file: mockFileRecord,
      });

      const req = createMockRequest('admin-uuid-1');
      const { res, headers } = createMockResponse();

      await controller.downloadFile('app-uuid-1', 'file-uuid-1', req, res);

      expect(serviceMock.getFileForDownload).toHaveBeenCalledWith(
        'app-uuid-1',
        'file-uuid-1',
        'admin-uuid-1',
      );
      expect(headers['Content-Type']).toBe('application/pdf');
      expect(headers['Content-Disposition']).toBe('attachment; filename="diploma.pdf"');
      expect(pipeSpy).toHaveBeenCalledWith(res);

      pipeSpy.mockRestore();
    });

    it('should stream the file with correct headers for a JPEG image', async () => {
      const jpgFile = {
        ...mockFileRecord,
        id: 'file-uuid-2',
        originalName: 'photo.jpg',
        mimeType: 'image/jpeg',
      };
      const mockStream = createMockStream();
      const pipeSpy = jest.spyOn(mockStream, 'pipe').mockImplementation(() => mockStream as any);

      serviceMock.getFileForDownload.mockResolvedValue({
        stream: mockStream,
        file: jpgFile,
      });

      const req = createMockRequest('admin-uuid-1');
      const { res, headers } = createMockResponse();

      await controller.downloadFile('app-uuid-1', 'file-uuid-2', req, res);

      expect(headers['Content-Type']).toBe('image/jpeg');
      expect(headers['Content-Disposition']).toBe('attachment; filename="photo.jpg"');
      expect(pipeSpy).toHaveBeenCalledWith(res);

      pipeSpy.mockRestore();
    });

    it('should stream the file with correct headers for a DOCX document', async () => {
      const docxFile = {
        ...mockFileRecord,
        id: 'file-uuid-3',
        originalName: 'resume.docx',
        mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      };
      const mockStream = createMockStream();
      const pipeSpy = jest.spyOn(mockStream, 'pipe').mockImplementation(() => mockStream as any);

      serviceMock.getFileForDownload.mockResolvedValue({
        stream: mockStream,
        file: docxFile,
      });

      const req = createMockRequest('admin-uuid-1');
      const { res, headers } = createMockResponse();

      await controller.downloadFile('app-uuid-1', 'file-uuid-3', req, res);

      expect(headers['Content-Type']).toBe(
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      );
      expect(headers['Content-Disposition']).toBe('attachment; filename="resume.docx"');
      expect(pipeSpy).toHaveBeenCalledWith(res);

      pipeSpy.mockRestore();
    });
  });

  describe('download with invalid file ID (404)', () => {
    it('should throw NotFoundException when file does not exist', async () => {
      serviceMock.getFileForDownload.mockRejectedValue(
        new NotFoundException('File with ID non-existent-id not found'),
      );

      const req = createMockRequest('admin-uuid-1');
      const { res } = createMockResponse();

      await expect(
        controller.downloadFile('app-uuid-1', 'non-existent-id', req, res),
      ).rejects.toThrow(NotFoundException);

      await expect(
        controller.downloadFile('app-uuid-1', 'non-existent-id', req, res),
      ).rejects.toThrow('File with ID non-existent-id not found');
    });

    it('should throw NotFoundException when application does not exist', async () => {
      serviceMock.getFileForDownload.mockRejectedValue(
        new NotFoundException('Membership application not found'),
      );

      const req = createMockRequest('admin-uuid-1');
      const { res } = createMockResponse();

      await expect(
        controller.downloadFile('non-existent-app', 'file-uuid-1', req, res),
      ).rejects.toThrow(NotFoundException);

      await expect(
        controller.downloadFile('non-existent-app', 'file-uuid-1', req, res),
      ).rejects.toThrow('Membership application not found');
    });

    it('should throw NotFoundException when file is not associated with the application', async () => {
      serviceMock.getFileForDownload.mockRejectedValue(
        new NotFoundException('File with ID file-uuid-1 not found for this application'),
      );

      const req = createMockRequest('admin-uuid-1');
      const { res } = createMockResponse();

      await expect(
        controller.downloadFile('wrong-app-uuid', 'file-uuid-1', req, res),
      ).rejects.toThrow(NotFoundException);

      await expect(
        controller.downloadFile('wrong-app-uuid', 'file-uuid-1', req, res),
      ).rejects.toThrow('File with ID file-uuid-1 not found for this application');
    });
  });

  describe('audit log creation', () => {
    it('should call getFileForDownload with the actor userId for audit logging', async () => {
      const mockStream = createMockStream();
      jest.spyOn(mockStream, 'pipe').mockImplementation(() => mockStream as any);

      serviceMock.getFileForDownload.mockResolvedValue({
        stream: mockStream,
        file: mockFileRecord,
      });

      const req = createMockRequest('audited-admin-uuid');
      const { res } = createMockResponse();

      await controller.downloadFile('app-uuid-1', 'file-uuid-1', req, res);

      expect(serviceMock.getFileForDownload).toHaveBeenCalledWith(
        'app-uuid-1',
        'file-uuid-1',
        'audited-admin-uuid',
      );
    });
  });

  describe('Content-Type and Content-Disposition headers', () => {
    it('should set Content-Disposition as attachment with the original filename', async () => {
      const mockStream = createMockStream();
      jest.spyOn(mockStream, 'pipe').mockImplementation(() => mockStream as any);

      serviceMock.getFileForDownload.mockResolvedValue({
        stream: mockStream,
        file: { ...mockFileRecord, originalName: 'my certificate.pdf' },
      });

      const req = createMockRequest('admin-uuid-1');
      const { res, headers } = createMockResponse();

      await controller.downloadFile('app-uuid-1', 'file-uuid-1', req, res);

      expect(headers['Content-Disposition']).toBe(
        'attachment; filename="my certificate.pdf"',
      );
    });

    it('should set Content-Type from the file mimeType field', async () => {
      const pngFile = {
        ...mockFileRecord,
        originalName: 'scan.png',
        mimeType: 'image/png',
      };
      const mockStream = createMockStream();
      jest.spyOn(mockStream, 'pipe').mockImplementation(() => mockStream as any);

      serviceMock.getFileForDownload.mockResolvedValue({
        stream: mockStream,
        file: pngFile,
      });

      const req = createMockRequest('admin-uuid-1');
      const { res, headers } = createMockResponse();

      await controller.downloadFile('app-uuid-1', 'file-uuid-1', req, res);

      expect(headers['Content-Type']).toBe('image/png');
    });
  });

  describe('guard metadata verification', () => {
    it('should have JwtAuthGuard and RolesGuard on the controller class', () => {
      const guards = Reflect.getMetadata(
        '__guards__',
        AdminMembershipApplicationsController,
      );

      expect(guards).toBeDefined();
      expect(guards.length).toBeGreaterThanOrEqual(2);
    });

    it('should require ADMIN and REVIEWER roles on downloadFile method', () => {
      const roles = Reflect.getMetadata(
        'roles',
        AdminMembershipApplicationsController.prototype.downloadFile,
      );

      expect(roles).toBeDefined();
      expect(roles).toContain('ADMIN');
      expect(roles).toContain('REVIEWER');
    });
  });
});
