import * as fc from 'fast-check';
import { Test, TestingModule } from '@nestjs/testing';
import { FileUploadService } from './file-upload.service';
import { PrismaService } from '../../prisma/prisma.service';
import { FileValidationService } from './file-validation.service';
import { FileStorageService } from './file-storage.service';
import { UploadedFile } from '@prisma/client';

/**
 * Feature: membership-application-file-uploads, Property 9: File metadata completeness
 * Validates: Requirements 5.4
 *
 * For any uploaded file, the database record should contain all required fields:
 * originalName, storagePath, mimeType, sizeBytes, entityType, entityId,
 * uploadedById, and createdAt.
 */

// --- Arbitraries ---

const allowedFileTypes = [
  { ext: '.pdf', mime: 'application/pdf' },
  { ext: '.doc', mime: 'application/msword' },
  { ext: '.docx', mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' },
  { ext: '.jpg', mime: 'image/jpeg' },
  { ext: '.jpeg', mime: 'image/jpeg' },
  { ext: '.png', mime: 'image/png' },
];

const fileTypeArb = fc.constantFrom(...allowedFileTypes);

const filenameBaseArb = fc
  .stringMatching(/^[a-zA-Z0-9_-]{1,30}$/)
  .filter((s) => s.length > 0);

const fileSizeArb = fc.integer({ min: 1, max: 10 * 1024 * 1024 });

const validFileArb = fc
  .tuple(filenameBaseArb, fileTypeArb, fileSizeArb)
  .map(([base, fileType, size]) => ({
    originalname: `${base}${fileType.ext}`,
    mimetype: fileType.mime,
    size,
    ext: fileType.ext,
  }));

const uuidArb = fc.uuid();

// --- Helpers ---

function createMockMulterFile(
  file: { originalname: string; mimetype: string; size: number },
): Express.Multer.File {
  return {
    fieldname: 'files',
    originalname: file.originalname,
    encoding: '7bit',
    mimetype: file.mimetype,
    size: file.size,
    buffer: Buffer.alloc(Math.min(file.size, 64)),
    stream: null as any,
    destination: '',
    filename: '',
    path: '',
  };
}

// --- Test Suite ---

describe('Property 9: File metadata completeness', () => {
  let service: FileUploadService;
  let prismaMock: any;
  let fileValidationServiceMock: {
    validateFileCount: jest.Mock;
    validateFile: jest.Mock;
    scanForMalware: jest.Mock;
  };
  let fileStorageServiceMock: {
    storeFile: jest.Mock;
    getFileStream: jest.Mock;
    deleteFile: jest.Mock;
  };

  beforeEach(async () => {
    prismaMock = {
      $transaction: jest.fn(),
      uploadedFile: {
        create: jest.fn(),
        findMany: jest.fn(),
        findUnique: jest.fn(),
      },
    };

    fileValidationServiceMock = {
      validateFileCount: jest.fn(),
      validateFile: jest.fn().mockResolvedValue(undefined),
      scanForMalware: jest.fn().mockResolvedValue(true),
    };

    fileStorageServiceMock = {
      storeFile: jest.fn(),
      getFileStream: jest.fn(),
      deleteFile: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FileUploadService,
        { provide: PrismaService, useValue: prismaMock },
        { provide: FileValidationService, useValue: fileValidationServiceMock },
        { provide: FileStorageService, useValue: fileStorageServiceMock },
      ],
    }).compile();

    service = module.get<FileUploadService>(FileUploadService);
  });

  it('should produce database records with all required fields for every uploaded file', async () => {
    await fc.assert(
      fc.asyncProperty(
        validFileArb,
        uuidArb, // uploadedById
        uuidArb, // entityId
        async (file, uploadedById, entityId) => {
          const entityType = 'MEMBERSHIP_APPLICATION';
          const multerFile = createMockMulterFile(file);
          const storagePath = `private/membership-applications/uuid-0.${file.ext.slice(1)}`;

          // Reset mocks per iteration
          fileValidationServiceMock.validateFileCount.mockReset();
          fileValidationServiceMock.validateFile.mockReset();
          fileValidationServiceMock.validateFile.mockResolvedValue(undefined);
          fileValidationServiceMock.scanForMalware.mockReset();
          fileValidationServiceMock.scanForMalware.mockResolvedValue(true);
          fileStorageServiceMock.storeFile.mockReset();
          fileStorageServiceMock.storeFile.mockResolvedValueOnce(storagePath);

          const now = new Date();

          // Capture the data passed to tx.uploadedFile.create and return a complete record
          prismaMock.$transaction.mockImplementation(async (callback: any) => {
            const txMock = {
              uploadedFile: {
                create: jest.fn().mockImplementation(({ data }) => {
                  // Simulate Prisma adding id and createdAt
                  return Promise.resolve({
                    id: 'generated-id',
                    ...data,
                    createdAt: now,
                  } as UploadedFile);
                }),
              },
            };
            return callback(txMock);
          });

          const result = await service.uploadFiles(
            [multerFile],
            uploadedById,
            entityType,
            entityId,
          );

          expect(result).toHaveLength(1);
          const record = result[0];

          // Verify ALL required fields are present and not null/undefined
          expect(record.originalName).toBeDefined();
          expect(record.originalName).not.toBeNull();
          expect(record.originalName).toBe(file.originalname);

          expect(record.storagePath).toBeDefined();
          expect(record.storagePath).not.toBeNull();
          expect(record.storagePath).toBe(storagePath);

          expect(record.mimeType).toBeDefined();
          expect(record.mimeType).not.toBeNull();
          expect(record.mimeType).toBe(file.mimetype);

          expect(record.sizeBytes).toBeDefined();
          expect(record.sizeBytes).not.toBeNull();
          expect(record.sizeBytes).toBe(file.size);

          expect(record.entityType).toBeDefined();
          expect(record.entityType).not.toBeNull();
          expect(record.entityType).toBe(entityType);

          expect(record.entityId).toBeDefined();
          expect(record.entityId).not.toBeNull();
          expect(record.entityId).toBe(entityId);

          expect(record.uploadedById).toBeDefined();
          expect(record.uploadedById).not.toBeNull();
          expect(record.uploadedById).toBe(uploadedById);

          expect(record.createdAt).toBeDefined();
          expect(record.createdAt).not.toBeNull();
          expect(record.createdAt).toBeInstanceOf(Date);
        },
      ),
      { numRuns: 100 },
    );
  });
});
