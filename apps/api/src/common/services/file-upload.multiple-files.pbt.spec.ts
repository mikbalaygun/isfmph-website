import * as fc from 'fast-check';
import { Test, TestingModule } from '@nestjs/testing';
import { FileUploadService } from './file-upload.service';
import { PrismaService } from '../../prisma/prisma.service';
import { FileValidationService } from './file-validation.service';
import { FileStorageService } from './file-storage.service';
import { UploadedFile } from '@prisma/client';

/**
 * Feature: membership-application-file-uploads, Property 1: Multiple file acceptance
 * Validates: Requirements 1.1, 1.5, 5.1, 5.3
 *
 * For any membership application submission with N files (where 1 ≤ N ≤ 5),
 * the system should accept and persist all N files with correct associations
 * to the application.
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

const fileSizeArb = fc.integer({ min: 1, max: 10 * 1024 * 1024 }); // 1 byte to 10MB

const validFileArb = fc
  .tuple(filenameBaseArb, fileTypeArb, fileSizeArb)
  .map(([base, fileType, size]) => ({
    originalname: `${base}${fileType.ext}`,
    mimetype: fileType.mime,
    size,
    ext: fileType.ext,
  }));

/** Generates an array of 1–5 valid files */
const fileArrayArb = fc
  .integer({ min: 1, max: 5 })
  .chain((n) => fc.array(validFileArb, { minLength: n, maxLength: n }));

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

describe('Property 1: Multiple file acceptance', () => {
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

  it('should accept and persist all N files (1 ≤ N ≤ 5) with correct associations', async () => {
    await fc.assert(
      fc.asyncProperty(
        fileArrayArb,
        uuidArb, // uploadedById
        uuidArb, // entityId
        async (files, uploadedById, entityId) => {
          const entityType = 'MEMBERSHIP_APPLICATION';
          const multerFiles = files.map(createMockMulterFile);

          // Reset mocks per iteration
          fileValidationServiceMock.validateFileCount.mockReset();
          fileValidationServiceMock.validateFile.mockReset();
          fileValidationServiceMock.validateFile.mockResolvedValue(undefined);
          fileValidationServiceMock.scanForMalware.mockReset();
          fileValidationServiceMock.scanForMalware.mockResolvedValue(true);
          fileStorageServiceMock.storeFile.mockReset();

          // Generate unique storage paths for each file
          const storagePaths = files.map(
            (_, i) => `private/membership-applications/uuid-${i}.${files[i].ext.slice(1)}`,
          );

          for (let i = 0; i < files.length; i++) {
            fileStorageServiceMock.storeFile.mockResolvedValueOnce(storagePaths[i]);
          }

          // Build expected DB records
          const createdRecords: UploadedFile[] = files.map((f, i) => ({
            id: `record-${i}`,
            originalName: f.originalname,
            storagePath: storagePaths[i],
            mimeType: f.mimetype,
            sizeBytes: f.size,
            entityType,
            entityId,
            uploadedById,
            createdAt: new Date(),
          }));

          // Mock transaction to simulate Prisma behavior
          prismaMock.$transaction.mockImplementation(async (callback: any) => {
            const txMock = {
              uploadedFile: {
                create: jest.fn(),
              },
            };
            for (let i = 0; i < files.length; i++) {
              txMock.uploadedFile.create.mockResolvedValueOnce(createdRecords[i]);
            }
            return callback(txMock);
          });

          // Execute upload
          const result = await service.uploadFiles(
            multerFiles,
            uploadedById,
            entityType,
            entityId,
          );

          // 1. All N files are returned
          expect(result).toHaveLength(files.length);

          // 2. Each file is correctly associated with the entity
          for (let i = 0; i < files.length; i++) {
            expect(result[i].entityType).toBe(entityType);
            expect(result[i].entityId).toBe(entityId);
            expect(result[i].uploadedById).toBe(uploadedById);
          }

          // 3. Original filenames are preserved in records
          for (let i = 0; i < files.length; i++) {
            expect(result[i].originalName).toBe(files[i].originalname);
          }

          // 4. MIME types are preserved in records
          for (let i = 0; i < files.length; i++) {
            expect(result[i].mimeType).toBe(files[i].mimetype);
          }

          // 5. File sizes are preserved in records
          for (let i = 0; i < files.length; i++) {
            expect(result[i].sizeBytes).toBe(files[i].size);
          }

          // 6. Validation was called for each file
          expect(fileValidationServiceMock.validateFileCount).toHaveBeenCalledWith(
            files.length,
          );
          expect(fileValidationServiceMock.validateFile).toHaveBeenCalledTimes(
            files.length,
          );

          // 7. Storage was called for each file
          expect(fileStorageServiceMock.storeFile).toHaveBeenCalledTimes(
            files.length,
          );
        },
      ),
      { numRuns: 100 },
    );
  });
});
