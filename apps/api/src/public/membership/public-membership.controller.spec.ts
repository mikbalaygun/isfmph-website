import { Test, TestingModule } from '@nestjs/testing';
import {
  BadRequestException,
  InternalServerErrorException,
} from '@nestjs/common';
import { PublicMembershipController } from './public-membership.controller';
import { PublicMembershipService } from './public-membership.service';
import { MembershipApplicationResponseDto } from '../../admin/membership-applications/dto/membership-application-response.dto';
import { CORRELATION_ID_HEADER } from '../../common/middleware/correlation-id.middleware';

describe('PublicMembershipController', () => {
  let controller: PublicMembershipController;
  let serviceMock: { createWithFiles: jest.Mock };

  const validDto = {
    fullName: 'Jane Doe',
    email: 'jane@example.com',
    institution: 'University of Testing',
    membershipType: 'FULL' as const,
    gdprConsent: true,
  };

  const mockRequest = {
    headers: { [CORRELATION_ID_HEADER]: 'test-correlation-id' },
  } as any;

  const createMockFile = (
    originalname: string,
    mimetype: string,
    size: number,
  ): Express.Multer.File => ({
    fieldname: 'files',
    originalname,
    encoding: '7bit',
    mimetype,
    size,
    buffer: Buffer.alloc(Math.min(size, 64)),
    stream: null as any,
    destination: '',
    filename: '',
    path: '',
  });

  const buildMockResponse = (
    fileCount: number,
    files: Array<{ id: string; originalName: string; mimeType: string; sizeBytes: number }> = [],
  ): MembershipApplicationResponseDto => {
    const res = new MembershipApplicationResponseDto();
    res.id = 'app-123';
    res.fullName = validDto.fullName;
    res.email = validDto.email;
    res.institution = validDto.institution;
    res.membershipType = validDto.membershipType as any;
    res.status = 'PENDING' as any;
    res.gdprConsent = true;
    res.createdAt = new Date('2024-01-01');
    res.updatedAt = new Date('2024-01-01');
    res.files = files.map((f) => ({ ...f, createdAt: new Date('2024-01-01') }));
    res.fileCount = fileCount;
    return res;
  };

  beforeEach(async () => {
    serviceMock = {
      createWithFiles: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [PublicMembershipController],
      providers: [
        { provide: PublicMembershipService, useValue: serviceMock },
      ],
    }).compile();

    controller = module.get<PublicMembershipController>(PublicMembershipController);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('POST /api/membership-applications', () => {
    it('should return 201 with fileCount and files array when valid files are provided', async () => {
      const files = [
        createMockFile('document.pdf', 'application/pdf', 5000),
        createMockFile('photo.jpg', 'image/jpeg', 3000),
      ];

      const expectedResponse = buildMockResponse(2, [
        { id: 'file-1', originalName: 'document.pdf', mimeType: 'application/pdf', sizeBytes: 5000 },
        { id: 'file-2', originalName: 'photo.jpg', mimeType: 'image/jpeg', sizeBytes: 3000 },
      ]);

      serviceMock.createWithFiles.mockResolvedValue(expectedResponse);

      const result = await controller.create(validDto as any, files, mockRequest);

      expect(serviceMock.createWithFiles).toHaveBeenCalledWith(validDto, files);
      expect(result.fileCount).toBe(2);
      expect(result.files).toHaveLength(2);
      expect(result.files[0].originalName).toBe('document.pdf');
      expect(result.files[1].originalName).toBe('photo.jpg');
      expect(result.id).toBe('app-123');
      expect(result.status).toBe('PENDING');
    });

    it('should create application with empty files array and fileCount=0 when no files provided', async () => {
      const expectedResponse = buildMockResponse(0);

      serviceMock.createWithFiles.mockResolvedValue(expectedResponse);

      const result = await controller.create(validDto as any, [], mockRequest);

      expect(serviceMock.createWithFiles).toHaveBeenCalledWith(validDto, []);
      expect(result.fileCount).toBe(0);
      expect(result.files).toEqual([]);
    });

    it('should handle undefined files parameter as empty array', async () => {
      const expectedResponse = buildMockResponse(0);

      serviceMock.createWithFiles.mockResolvedValue(expectedResponse);

      const result = await controller.create(validDto as any, undefined as any, mockRequest);

      expect(serviceMock.createWithFiles).toHaveBeenCalledWith(validDto, []);
      expect(result.fileCount).toBe(0);
    });

    it('should propagate BadRequestException for invalid files with specific error message', async () => {
      const files = [
        createMockFile('malware.exe', 'application/x-msdownload', 1000),
      ];

      serviceMock.createWithFiles.mockRejectedValue(
        new BadRequestException("File type '.exe' is not supported. Allowed types: PDF, DOC, DOCX, JPG, JPEG, PNG"),
      );

      await expect(
        controller.create(validDto as any, files, mockRequest),
      ).rejects.toThrow(BadRequestException);

      await expect(
        controller.create(validDto as any, files, mockRequest),
      ).rejects.toThrow("File type '.exe' is not supported. Allowed types: PDF, DOC, DOCX, JPG, JPEG, PNG");
    });

    it('should propagate BadRequestException when too many files are provided', async () => {
      const files = Array(6).fill(
        createMockFile('doc.pdf', 'application/pdf', 1000),
      );

      serviceMock.createWithFiles.mockRejectedValue(
        new BadRequestException('Maximum 5 files allowed per application. Received 6 files'),
      );

      await expect(
        controller.create(validDto as any, files, mockRequest),
      ).rejects.toThrow(BadRequestException);

      await expect(
        controller.create(validDto as any, files, mockRequest),
      ).rejects.toThrow('Maximum 5 files allowed per application. Received 6 files');
    });

    it('should propagate BadRequestException for oversized files', async () => {
      const files = [
        createMockFile('huge.pdf', 'application/pdf', 20_000_000),
      ];

      serviceMock.createWithFiles.mockRejectedValue(
        new BadRequestException("File 'huge.pdf' exceeds maximum size of 10MB"),
      );

      await expect(
        controller.create(validDto as any, files, mockRequest),
      ).rejects.toThrow("File 'huge.pdf' exceeds maximum size of 10MB");
    });

    describe('error response format', () => {
      it('should wrap InternalServerErrorException with generic message and not leak details', async () => {
        serviceMock.createWithFiles.mockRejectedValue(
          new InternalServerErrorException('Database connection pool exhausted at /var/db/pool'),
        );

        await expect(
          controller.create(validDto as any, [], mockRequest),
        ).rejects.toThrow(InternalServerErrorException);

        await expect(
          controller.create(validDto as any, [], mockRequest),
        ).rejects.toThrow('File upload failed. Please try again.');
      });

      it('should wrap unexpected non-HTTP errors with generic message', async () => {
        serviceMock.createWithFiles.mockRejectedValue(
          new Error('ENOSPC: no space left on device'),
        );

        await expect(
          controller.create(validDto as any, [], mockRequest),
        ).rejects.toThrow(InternalServerErrorException);

        await expect(
          controller.create(validDto as any, [], mockRequest),
        ).rejects.toThrow('File upload failed. Please try again.');
      });

      it('should preserve BadRequestException error structure as-is', async () => {
        const error = new BadRequestException("File 'test.exe' contains executable content and cannot be uploaded");

        serviceMock.createWithFiles.mockRejectedValue(error);

        try {
          await controller.create(validDto as any, [createMockFile('test.exe', 'application/x-msdownload', 100)], mockRequest);
          fail('Expected BadRequestException to be thrown');
        } catch (e: any) {
          expect(e).toBeInstanceOf(BadRequestException);
          expect(e.getStatus()).toBe(400);
          expect(e.getResponse()).toEqual(
            expect.objectContaining({
              message: "File 'test.exe' contains executable content and cannot be uploaded",
              statusCode: 400,
            }),
          );
        }
      });
    });
  });
});
