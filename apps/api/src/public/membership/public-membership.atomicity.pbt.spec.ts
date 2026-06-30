import * as fc from 'fast-check';
import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException } from '@nestjs/common';
import { PublicMembershipService } from './public-membership.service';
import { PrismaService } from '../../prisma/prisma.service';
import { FileUploadService } from '../../common/services/file-upload.service';

/**
 * Feature: membership-application-file-uploads, Property 15: Transaction atomicity
 * Validates: Requirements 6.2, 6.3
 *
 * For any membership application submission with files, if any file fails
 * validation, the entire submission (application record and all files) should
 * be rejected, and no partial data should be persisted.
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

const filenameBaseArb = fc
  .stringMatching(/^[a-zA-Z0-9_-]{1,20}$/)
  .filter((s) => s.length > 0);

const validFileArb = fc
  .tuple(
    filenameBaseArb,
    fc.constantFrom(...allowedFileTypes),
    fc.integer({ min: 1, max: 10 * 1024 * 1024 }),
  )
  .map(([base, fileType, size]) => ({
    originalname: `${base}${fileType.ext}`,
    mimetype: fileType.mime,
    size,
  }));

/**
 * Generates a file that will fail validation for a specific reason.
 * Each invalid file carries a `reason` tag so assertions can be targeted.
 */
const invalidFileArb = fc.oneof(
  // Too large (exceeds 10MB)
  fc.tuple(
    filenameBaseArb,
    fc.constantFrom(...allowedFileTypes),
    fc.integer({ min: 10 * 1024 * 1024 + 1, max: 50 * 1024 * 1024 }),
  ).map(([base, ft, size]) => ({
    originalname: `${base}${ft.ext}`,
    mimetype: ft.mime,
    size,
    reason: 'oversized' as const,
  })),
  // Unsupported extension
  fc.tuple(
    filenameBaseArb,
    fc.constantFrom('.exe', '.sh', '.bat', '.zip', '.rar'),
  ).map(([base, ext]) => ({
    originalname: `${base}${ext}`,
    mimetype: 'application/octet-stream',
    size: 1024,
    reason: 'unsupported_type' as const,
  })),
  // MIME type mismatch
  fc.tuple(
    filenameBaseArb,
    fc.constantFrom(
      { ext: '.pdf', wrongMime: 'image/jpeg' },
      { ext: '.jpg', wrongMime: 'application/pdf' },
      { ext: '.png', wrongMime: 'application/msword' },
    ),
  ).map(([base, { ext, wrongMime }]) => ({
    originalname: `${base}${ext}`,
    mimetype: wrongMime,
    size: 1024,
    reason: 'mime_mismatch' as const,
  })),
);

/**
 * Generates a batch of 1-4 valid files plus exactly 1 invalid file,
 * shuffled into a random position within the batch.
 */
const mixedFileBatchArb = fc
  .tuple(
    fc.array(validFileArb, { minLength: 1, maxLength: 4 }),
    invalidFileArb,
    fc.nat(), // used to pick insertion index
  )
  .map(([validFiles, invalidFile, seed]) => {
    const insertIdx = seed % (validFiles.length + 1);
    const batch = [...validFiles];
    batch.splice(insertIdx, 0, invalidFile);
    return { batch, invalidFile };
  });

/** Membership application DTO arbitrary */
const applicationDtoArb = fc.record({
  fullName: fc.stringMatching(/^[A-Za-z ]{2,40}$/).filter((s) => s.trim().length >= 2),
  email: fc.emailAddress(),
  institution: fc.stringMatching(/^[A-Za-z0-9 ]{2,40}$/).filter((s) => s.trim().length >= 2),
  membershipType: fc.constantFrom('REGULAR', 'STUDENT', 'HONORARY'),
  gdprConsent: fc.constant(true),
});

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

describe('Property 15: Transaction atomicity', () => {
  let service: PublicMembershipService;
  let prismaMock: any;
  let fileUploadServiceMock: {
    validateFiles: jest.Mock;
    uploadFiles: jest.Mock;
  };

  beforeEach(async () => {
    prismaMock = {
      membershipApplication: {
        create: jest.fn(),
      },
    };

    fileUploadServiceMock = {
      validateFiles: jest.fn(),
      uploadFiles: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PublicMembershipService,
        { provide: PrismaService, useValue: prismaMock },
        { provide: FileUploadService, useValue: fileUploadServiceMock },
      ],
    }).compile();

    service = module.get<PublicMembershipService>(PublicMembershipService);
  });

  /**
   * Validates: Requirements 6.2, 6.3
   *
   * When any file in a batch fails validation, no application record
   * should be created and no files should be stored.
   */
  it('should reject entire submission when any file fails validation — no partial data persisted', async () => {
    await fc.assert(
      fc.asyncProperty(
        mixedFileBatchArb,
        applicationDtoArb,
        async ({ batch }, dto) => {
          // Reset mocks per iteration
          prismaMock.membershipApplication.create.mockReset();
          fileUploadServiceMock.validateFiles.mockReset();
          fileUploadServiceMock.uploadFiles.mockReset();

          const multerFiles = batch.map(createMockMulterFile);

          // validateFiles rejects because the batch contains an invalid file
          fileUploadServiceMock.validateFiles.mockRejectedValue(
            new BadRequestException('File validation failed'),
          );

          // Act & Assert: the submission must throw
          await expect(
            service.createWithFiles(dto as any, multerFiles),
          ).rejects.toThrow(BadRequestException);

          // No application record was created
          expect(prismaMock.membershipApplication.create).not.toHaveBeenCalled();

          // No files were uploaded / stored
          expect(fileUploadServiceMock.uploadFiles).not.toHaveBeenCalled();
        },
      ),
      { numRuns: 100 },
    );
  });

  /**
   * Validates: Requirements 6.2, 6.3
   *
   * When file upload/storage fails after the application record is created,
   * the error should propagate so the caller knows the submission failed.
   * This verifies that a storage-phase failure does not silently succeed
   * with partial data (application without files).
   */
  it('should propagate error when file storage fails after application creation — no silent partial success', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.array(validFileArb, { minLength: 1, maxLength: 5 }),
        applicationDtoArb,
        async (files, dto) => {
          // Reset mocks per iteration
          prismaMock.membershipApplication.create.mockReset();
          fileUploadServiceMock.validateFiles.mockReset();
          fileUploadServiceMock.uploadFiles.mockReset();

          const multerFiles = files.map(createMockMulterFile);

          // Validation passes (all files are valid)
          fileUploadServiceMock.validateFiles.mockResolvedValue(undefined);

          // Application record is created
          const fakeApplication = {
            id: 'app-id',
            fullName: dto.fullName,
            email: dto.email,
            institution: dto.institution,
            membershipType: dto.membershipType,
            gdprConsent: dto.gdprConsent,
            status: 'PENDING',
            createdAt: new Date(),
            updatedAt: new Date(),
          };
          prismaMock.membershipApplication.create.mockResolvedValue(fakeApplication);

          // uploadFiles fails (e.g., storage error, malware detected)
          fileUploadServiceMock.uploadFiles.mockRejectedValue(
            new BadRequestException('File storage/scan failed'),
          );

          // Act & Assert: the error must propagate — no silent partial success
          await expect(
            service.createWithFiles(dto as any, multerFiles),
          ).rejects.toThrow();

          // validateFiles was called (early validation passed)
          expect(fileUploadServiceMock.validateFiles).toHaveBeenCalledWith(multerFiles);
        },
      ),
      { numRuns: 100 },
    );
  });
});
