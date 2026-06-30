import * as fc from 'fast-check';
import { Test, TestingModule } from '@nestjs/testing';
import { PublicMembershipService } from './public-membership.service';
import { PrismaService } from '../../prisma/prisma.service';
import { FileUploadService } from '../../common/services/file-upload.service';
import { BadRequestException } from '@nestjs/common';

/**
 * Feature: membership-application-file-uploads, Property 17: Early validation feedback
 * Validates: Requirements 6.2, 7.5
 *
 * For any membership application submission with files, all file validation
 * should complete before any application data is written to the database.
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

/** Generates a batch of 1-5 valid files */
const validFileBatchArb = fc.array(validFileArb, { minLength: 1, maxLength: 5 });

/** Generates a batch containing at least one invalid file */
const invalidFileArb = fc.oneof(
  // Too large
  fc.tuple(
    filenameBaseArb,
    fc.constantFrom(...allowedFileTypes),
    fc.integer({ min: 10 * 1024 * 1024 + 1, max: 50 * 1024 * 1024 }),
  ).map(([base, ft, size]) => ({
    originalname: `${base}${ft.ext}`,
    mimetype: ft.mime,
    size,
  })),
  // Unsupported extension
  fc.tuple(filenameBaseArb, fc.constantFrom('.exe', '.sh', '.bat')).map(
    ([base, ext]) => ({
      originalname: `${base}${ext}`,
      mimetype: 'application/octet-stream',
      size: 1024,
    }),
  ),
);

const mixedFileBatchArb = fc
  .tuple(
    fc.array(validFileArb, { minLength: 0, maxLength: 4 }),
    invalidFileArb,
    fc.nat(),
  )
  .map(([validFiles, invalidFile, seed]) => {
    const insertIdx = seed % (validFiles.length + 1);
    const batch = [...validFiles];
    batch.splice(insertIdx, 0, invalidFile);
    return batch;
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

describe('Property 17: Early validation feedback', () => {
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
   * Validates: Requirements 6.2, 7.5
   *
   * For any batch of valid files, validateFiles() must be called
   * before prisma.membershipApplication.create(). We track call
   * order to verify the sequence.
   */
  it('should call validateFiles before creating the application record for valid file batches', async () => {
    await fc.assert(
      fc.asyncProperty(
        validFileBatchArb,
        applicationDtoArb,
        async (files, dto) => {
          // Track call order
          const callOrder: string[] = [];

          prismaMock.membershipApplication.create.mockReset();
          fileUploadServiceMock.validateFiles.mockReset();
          fileUploadServiceMock.uploadFiles.mockReset();

          fileUploadServiceMock.validateFiles.mockImplementation(async () => {
            callOrder.push('validateFiles');
          });

          prismaMock.membershipApplication.create.mockImplementation(async () => {
            callOrder.push('prisma.create');
            return {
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
          });

          fileUploadServiceMock.uploadFiles.mockResolvedValue([]);

          const multerFiles = files.map(createMockMulterFile);
          await service.createWithFiles(dto as any, multerFiles);

          // validateFiles must appear before prisma.create
          const validateIdx = callOrder.indexOf('validateFiles');
          const createIdx = callOrder.indexOf('prisma.create');

          expect(validateIdx).toBeGreaterThanOrEqual(0);
          expect(createIdx).toBeGreaterThanOrEqual(0);
          expect(validateIdx).toBeLessThan(createIdx);
        },
      ),
      { numRuns: 100 },
    );
  });

  /**
   * Validates: Requirements 6.2, 7.5
   *
   * When validation fails for any file batch, the database create
   * should never be called — validation rejects early.
   */
  it('should never call prisma.create when validateFiles rejects (invalid file batches)', async () => {
    await fc.assert(
      fc.asyncProperty(
        mixedFileBatchArb,
        applicationDtoArb,
        async (files, dto) => {
          const callOrder: string[] = [];

          prismaMock.membershipApplication.create.mockReset();
          fileUploadServiceMock.validateFiles.mockReset();
          fileUploadServiceMock.uploadFiles.mockReset();

          fileUploadServiceMock.validateFiles.mockImplementation(async () => {
            callOrder.push('validateFiles');
            throw new BadRequestException('File validation failed');
          });

          prismaMock.membershipApplication.create.mockImplementation(async () => {
            callOrder.push('prisma.create');
          });

          const multerFiles = files.map(createMockMulterFile);

          await expect(
            service.createWithFiles(dto as any, multerFiles),
          ).rejects.toThrow(BadRequestException);

          // validateFiles was called
          expect(callOrder).toContain('validateFiles');
          // prisma.create was never called
          expect(callOrder).not.toContain('prisma.create');
        },
      ),
      { numRuns: 100 },
    );
  });
});
