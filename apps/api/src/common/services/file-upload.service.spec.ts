import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { FileUploadService } from './file-upload.service';
import { PrismaService } from '../../prisma/prisma.service';
import { FileValidationService } from './file-validation.service';
import { FileStorageService } from './file-storage.service';
import { UploadedFile } from '@prisma/client';
import { ReadStream } from 'fs';

describe('FileUploadService', () => {
  let service: FileUploadService;
  let prismaService: any;
  let fileValidationService: jest.Mocked<FileValidationService>;
  let fileStorageService: jest.Mocked<FileStorageService>;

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
    buffer: Buffer.alloc(size),
    stream: null as any,
    destination: '',
    filename: '',
    path: '',
  });

  const mockUploadedFile: UploadedFile = {
    id: 'file-123',
    originalName: 'document.pdf',
    storagePath: 'private/membership-applications/uuid-123.pdf',
    mimeType: 'application/pdf',
    sizeBytes: 1000,
    entityType: 'MEMBERSHIP_APPLICATION',
    entityId: 'app-123',
    uploadedById: 'user-123',
    createdAt: new Date('2024-01-01'),
  };

  beforeEach(async () => {
    const mockPrismaService = {
      $transaction: jest.fn(),
      uploadedFile: {
        create: jest.fn(),
        findMany: jest.fn(),
        findUnique: jest.fn(),
      },
    } as any;

    const mockFileValidationService = {
      validateFileCount: jest.fn(),
      validateFile: jest.fn(),
      scanForMalware: jest.fn(),
    } as any;

    const mockFileStorageService = {
      storeFile: jest.fn(),
      getFileStream: jest.fn(),
      deleteFile: jest.fn(),
    } as any;

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FileUploadService,
        { provide: PrismaService, useValue: mockPrismaService },
        { provide: FileValidationService, useValue: mockFileValidationService },
        { provide: FileStorageService, useValue: mockFileStorageService },
      ],
    }).compile();

    service = module.get<FileUploadService>(FileUploadService);
    prismaService = module.get(PrismaService);
    fileValidationService = module.get(FileValidationService);
    fileStorageService = module.get(FileStorageService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('uploadFiles', () => {
    it('should successfully upload valid files', async () => {
      const files = [
        createMockFile('document.pdf', 'application/pdf', 1000),
        createMockFile('resume.docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 2000),
      ];

      fileValidationService.validateFileCount.mockReturnValue(undefined);
      fileValidationService.validateFile.mockResolvedValue(undefined);
      fileValidationService.scanForMalware.mockResolvedValue(true);
      fileStorageService.storeFile
        .mockResolvedValueOnce('private/membership-applications/uuid-1.pdf')
        .mockResolvedValueOnce('private/membership-applications/uuid-2.docx');

      const mockFiles = [
        { ...mockUploadedFile, id: 'file-1', originalName: 'document.pdf' },
        { ...mockUploadedFile, id: 'file-2', originalName: 'resume.docx' },
      ];

      prismaService.$transaction.mockImplementation(async (callback: any) => {
        const mockTx = {
          uploadedFile: {
            create: jest.fn()
              .mockResolvedValueOnce(mockFiles[0])
              .mockResolvedValueOnce(mockFiles[1]),
          },
        };
        return callback(mockTx);
      });

      const result = await service.uploadFiles(
        files,
        'user-123',
        'MEMBERSHIP_APPLICATION',
        'app-123',
      );

      expect(fileValidationService.validateFileCount).toHaveBeenCalledWith(2);
      expect(fileValidationService.validateFile).toHaveBeenCalledTimes(2);
      expect(fileStorageService.storeFile).toHaveBeenCalledTimes(2);
      expect(fileValidationService.scanForMalware).toHaveBeenCalledTimes(2);
      expect(result).toHaveLength(2);
      expect(result[0].originalName).toBe('document.pdf');
      expect(result[1].originalName).toBe('resume.docx');
    });

    it('should throw BadRequestException if file count validation fails', async () => {
      const files = Array(6).fill(createMockFile('doc.pdf', 'application/pdf', 1000));

      fileValidationService.validateFileCount.mockImplementation(() => {
        throw new BadRequestException('Maximum 5 files allowed per application. Received 6 files');
      });

      await expect(
        service.uploadFiles(files, 'user-123', 'MEMBERSHIP_APPLICATION', 'app-123'),
      ).rejects.toThrow('Maximum 5 files allowed per application. Received 6 files');

      expect(fileValidationService.validateFileCount).toHaveBeenCalledWith(6);
      expect(fileValidationService.validateFile).not.toHaveBeenCalled();
    });

    it('should reject entire batch when mixed valid and invalid files are uploaded', async () => {
      const files = [
        createMockFile('valid.pdf', 'application/pdf', 1000),
        createMockFile('invalid.exe', 'application/x-msdownload', 500),
        createMockFile('also-valid.png', 'image/png', 2000),
      ];

      fileValidationService.validateFileCount.mockReturnValue(undefined);
      fileValidationService.validateFile
        .mockResolvedValueOnce(undefined) // first file passes
        .mockRejectedValueOnce(
          new BadRequestException("File type '.exe' is not supported. Allowed types: PDF, DOC, DOCX, JPG, JPEG, PNG"),
        ); // second file fails

      await expect(
        service.uploadFiles(files, 'user-123', 'MEMBERSHIP_APPLICATION', 'app-123'),
      ).rejects.toThrow("File type '.exe' is not supported");

      // Validation stopped at the invalid file - third file never validated
      expect(fileValidationService.validateFile).toHaveBeenCalledTimes(2);
      // No files should be stored since validation failed before storage phase
      expect(fileStorageService.storeFile).not.toHaveBeenCalled();
      // No malware scan should run since validation failed first
      expect(fileValidationService.scanForMalware).not.toHaveBeenCalled();
      // No transaction should have been started
      expect(prismaService.$transaction).not.toHaveBeenCalled();
    });

    it('should throw BadRequestException if file validation fails', async () => {
      const files = [createMockFile('large.pdf', 'application/pdf', 20000000)];

      fileValidationService.validateFileCount.mockReturnValue(undefined);
      fileValidationService.validateFile.mockRejectedValue(
        new BadRequestException("File 'large.pdf' exceeds maximum size of 10MB"),
      );

      await expect(
        service.uploadFiles(files, 'user-123', 'MEMBERSHIP_APPLICATION', 'app-123'),
      ).rejects.toThrow("File 'large.pdf' exceeds maximum size of 10MB");

      expect(fileValidationService.validateFile).toHaveBeenCalledWith(files[0]);
      expect(fileStorageService.storeFile).not.toHaveBeenCalled();
    });

    it('should reject file and skip storage when malware detected', async () => {
      const files = [createMockFile('malware.pdf', 'application/pdf', 1000)];

      fileValidationService.validateFileCount.mockReturnValue(undefined);
      fileValidationService.validateFile.mockResolvedValue(undefined);
      fileValidationService.scanForMalware.mockResolvedValue(false);

      prismaService.$transaction.mockImplementation(async (callback: any) => {
        const mockTx = {
          uploadedFile: {
            create: jest.fn(),
          },
        };
        return callback(mockTx);
      });

      await expect(
        service.uploadFiles(files, 'user-123', 'MEMBERSHIP_APPLICATION', 'app-123'),
      ).rejects.toThrow("File 'malware.pdf' failed security scan");

      expect(fileValidationService.scanForMalware).toHaveBeenCalled();
      expect(fileStorageService.storeFile).not.toHaveBeenCalled();
      expect(fileStorageService.deleteFile).not.toHaveBeenCalled();
    });

    it('should rollback transaction if any file fails during processing', async () => {
      const files = [
        createMockFile('doc1.pdf', 'application/pdf', 1000),
        createMockFile('doc2.pdf', 'application/pdf', 1000),
      ];

      fileValidationService.validateFileCount.mockReturnValue(undefined);
      fileValidationService.validateFile.mockResolvedValue(undefined);
      fileValidationService.scanForMalware.mockResolvedValue(true);
      fileStorageService.storeFile
        .mockResolvedValueOnce('private/membership-applications/uuid-1.pdf')
        .mockRejectedValueOnce(new Error('Storage failed'));

      prismaService.$transaction.mockImplementation(async (callback: any) => {
        const mockTx = {
          uploadedFile: {
            create: jest.fn(),
          },
        };
        return callback(mockTx);
      });

      await expect(
        service.uploadFiles(files, 'user-123', 'MEMBERSHIP_APPLICATION', 'app-123'),
      ).rejects.toThrow('Storage failed');
    });

    it('should create database records with correct metadata', async () => {
      const file = createMockFile('document.pdf', 'application/pdf', 5000);

      fileValidationService.validateFileCount.mockReturnValue(undefined);
      fileValidationService.validateFile.mockResolvedValue(undefined);
      fileValidationService.scanForMalware.mockResolvedValue(true);
      fileStorageService.storeFile.mockResolvedValue('private/membership-applications/uuid-1.pdf');

      let capturedData: any;
      prismaService.$transaction.mockImplementation(async (callback: any) => {
        const mockTx = {
          uploadedFile: {
            create: jest.fn().mockImplementation((args) => {
              capturedData = args.data;
              return Promise.resolve(mockUploadedFile);
            }),
          },
        };
        return callback(mockTx);
      });

      await service.uploadFiles([file], 'user-456', 'MEMBERSHIP_APPLICATION', 'app-789');

      expect(capturedData).toEqual({
        originalName: 'document.pdf',
        storagePath: 'private/membership-applications/uuid-1.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 5000,
        entityType: 'MEMBERSHIP_APPLICATION',
        entityId: 'app-789',
        uploadedById: 'user-456',
      });
    });
  });

  describe('getFilesByEntity', () => {
    it('should retrieve files for a given entity', async () => {
      const mockFiles = [
        mockUploadedFile,
        { ...mockUploadedFile, id: 'file-456', originalName: 'resume.docx' },
      ];

      prismaService.uploadedFile.findMany.mockResolvedValue(mockFiles);

      const result = await service.getFilesByEntity('MEMBERSHIP_APPLICATION', 'app-123');

      expect(prismaService.uploadedFile.findMany).toHaveBeenCalledWith({
        where: {
          entityType: 'MEMBERSHIP_APPLICATION',
          entityId: 'app-123',
        },
        orderBy: {
          createdAt: 'asc',
        },
      });
      expect(result).toEqual(mockFiles);
      expect(result).toHaveLength(2);
    });

    it('should return empty array when no files exist for entity', async () => {
      prismaService.uploadedFile.findMany.mockResolvedValue([]);

      const result = await service.getFilesByEntity('MEMBERSHIP_APPLICATION', 'app-999');

      expect(result).toEqual([]);
    });
  });

  describe('getFileStream', () => {
    it('should return file stream and metadata for valid file ID', async () => {
      const mockStream = {} as ReadStream;

      prismaService.uploadedFile.findUnique.mockResolvedValue(mockUploadedFile);
      fileStorageService.getFileStream.mockReturnValue(mockStream);

      const result = await service.getFileStream('file-123');

      expect(prismaService.uploadedFile.findUnique).toHaveBeenCalledWith({
        where: { id: 'file-123' },
      });
      expect(fileStorageService.getFileStream).toHaveBeenCalledWith(
        'private/membership-applications/uuid-123.pdf',
      );
      expect(result.stream).toBe(mockStream);
      expect(result.file).toEqual(mockUploadedFile);
    });

    it('should throw NotFoundException if file does not exist', async () => {
      prismaService.uploadedFile.findUnique.mockResolvedValue(null);

      await expect(service.getFileStream('non-existent-id')).rejects.toThrow(
        NotFoundException,
      );
      await expect(service.getFileStream('non-existent-id')).rejects.toThrow(
        'File with ID non-existent-id not found',
      );

      expect(fileStorageService.getFileStream).not.toHaveBeenCalled();
    });
  });
});
