import * as fc from 'fast-check';
import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException } from '@nestjs/common';
import { FileValidationService } from './file-validation.service';
import { FileUploadConfig } from '../../config/file-upload.config';

/**
 * Feature: membership-application-file-uploads, Property 3: Validation error specificity
 * Validates: Requirements 1.4, 7.1, 7.2, 7.3
 *
 * For any file that fails validation (size, type, MIME mismatch, malware),
 * the system should return an error message that specifically identifies
 * the validation failure type and includes relevant limits or constraints.
 */

// --- Config Mock ---

const mockConfig: Partial<FileUploadConfig> = {
  maxFileSize: 10 * 1024 * 1024, // 10MB
  maxFilesPerApplication: 5,
  allowedMimeTypes: [
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'image/jpeg',
    'image/png',
  ],
  allowedExtensions: ['.pdf', '.doc', '.docx', '.jpg', '.jpeg', '.png'],
  executableExtensions: ['.exe', '.sh', '.bat', '.cmd', '.com', '.scr', '.js', '.vbs', '.ps1'],
  extensionToMimeTypeMap: {
    '.pdf': ['application/pdf'],
    '.doc': ['application/msword'],
    '.docx': ['application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
    '.jpg': ['image/jpeg'],
    '.jpeg': ['image/jpeg'],
    '.png': ['image/png'],
  },
};

// --- Helpers ---

function createMockFile(overrides: Partial<Express.Multer.File>): Express.Multer.File {
  const originalname = overrides.originalname ?? 'test.pdf';
  const buffer = Buffer.alloc(64);
  if (originalname.toLowerCase().endsWith('.pdf')) {
    buffer.write('%PDF-', 0, 'latin1');
  }

  return {
    fieldname: 'files',
    originalname,
    encoding: '7bit',
    mimetype: 'application/pdf',
    size: 1024,
    buffer,
    stream: null as any,
    destination: '',
    filename: '',
    path: '',
    ...overrides,
  };
}

// --- Arbitraries ---

const filenameBaseArb = fc
  .stringMatching(/^[a-zA-Z0-9_-]{1,20}$/)
  .filter((s) => s.length > 0);

/** Files exceeding 10MB */
const oversizedFileArb = fc
  .tuple(
    filenameBaseArb,
    fc.constantFrom('.pdf', '.doc', '.docx', '.jpg', '.jpeg', '.png'),
    fc.integer({ min: 10 * 1024 * 1024 + 1, max: 50 * 1024 * 1024 }),
  )
  .map(([base, ext, size]) => {
    const mimeMap: Record<string, string> = {
      '.pdf': 'application/pdf',
      '.doc': 'application/msword',
      '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.png': 'image/png',
    };
    return createMockFile({
      originalname: `${base}${ext}`,
      mimetype: mimeMap[ext],
      size,
    });
  });

/** Files with unsupported extensions */
const unsupportedTypeFileArb = fc
  .tuple(
    filenameBaseArb,
    fc.constantFrom('.zip', '.rar', '.mp3', '.mp4', '.gif', '.bmp', '.tiff', '.csv', '.xml', '.html'),
  )
  .map(([base, ext]) =>
    createMockFile({
      originalname: `${base}${ext}`,
      mimetype: 'application/octet-stream',
      size: 1024,
    }),
  );

/** File count exceeding maximum of 5 */
const excessiveFileCountArb = fc.integer({ min: 6, max: 20 });

/** Files with MIME type mismatching extension */
const mimeMismatchFileArb = fc
  .tuple(
    filenameBaseArb,
    fc.constantFrom(
      { ext: '.pdf', wrongMime: 'image/jpeg' },
      { ext: '.pdf', wrongMime: 'image/png' },
      { ext: '.pdf', wrongMime: 'application/msword' },
      { ext: '.jpg', wrongMime: 'application/pdf' },
      { ext: '.jpg', wrongMime: 'image/png' },
      { ext: '.png', wrongMime: 'image/jpeg' },
      { ext: '.png', wrongMime: 'application/pdf' },
      { ext: '.doc', wrongMime: 'application/pdf' },
      { ext: '.docx', wrongMime: 'application/pdf' },
    ),
  )
  .map(([base, { ext, wrongMime }]) =>
    createMockFile({
      originalname: `${base}${ext}`,
      mimetype: wrongMime,
      size: 1024,
    }),
  );

// --- Test Suite ---

describe('Property 3: Validation error specificity', () => {
  let service: FileValidationService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FileValidationService,
        { provide: FileUploadConfig, useValue: mockConfig },
      ],
    }).compile();

    service = module.get<FileValidationService>(FileValidationService);
  });

  /**
   * Validates: Requirements 7.1
   * Files exceeding 10MB get error messages mentioning size limit.
   */
  it('should return error mentioning size limit for oversized files', async () => {
    await fc.assert(
      fc.asyncProperty(oversizedFileArb, async (file) => {
        try {
          await service.validateFile(file);
          // Should not reach here
          throw new Error('Expected BadRequestException was not thrown');
        } catch (error) {
          expect(error).toBeInstanceOf(BadRequestException);
          const message = (error as BadRequestException).message;
          expect(message).toMatch(/exceeds maximum size/i);
          expect(message).toMatch(/10MB/i);
        }
      }),
      { numRuns: 100 },
    );
  });

  /**
   * Validates: Requirements 7.2
   * Unsupported file types get error messages listing supported types.
   */
  it('should return error listing supported types for unsupported files', async () => {
    await fc.assert(
      fc.asyncProperty(unsupportedTypeFileArb, async (file) => {
        try {
          await service.validateFile(file);
          throw new Error('Expected BadRequestException was not thrown');
        } catch (error) {
          expect(error).toBeInstanceOf(BadRequestException);
          const message = (error as BadRequestException).message;
          expect(message).toMatch(/not supported/i);
          expect(message).toMatch(/Allowed types/i);
          // Verify the message lists actual supported types
          expect(message).toMatch(/PDF/i);
          expect(message).toMatch(/DOC/i);
          expect(message).toMatch(/JPG/i);
          expect(message).toMatch(/PNG/i);
        }
      }),
      { numRuns: 100 },
    );
  });

  /**
   * Validates: Requirements 7.3
   * Too many files get error messages mentioning "Maximum 5 files".
   */
  it('should return error mentioning max file count when exceeded', async () => {
    await fc.assert(
      fc.property(excessiveFileCountArb, (count) => {
        try {
          service.validateFileCount(count);
          throw new Error('Expected BadRequestException was not thrown');
        } catch (error) {
          expect(error).toBeInstanceOf(BadRequestException);
          const message = (error as BadRequestException).message;
          expect(message).toMatch(/Maximum 5 files/i);
          expect(message).toContain(String(count));
        }
      }),
      { numRuns: 100 },
    );
  });

  /**
   * Validates: Requirements 1.4
   * MIME type mismatches get error messages about mismatched MIME type.
   */
  it('should return error about MIME mismatch for mismatched files', async () => {
    await fc.assert(
      fc.asyncProperty(mimeMismatchFileArb, async (file) => {
        try {
          await service.validateFile(file);
          throw new Error('Expected BadRequestException was not thrown');
        } catch (error) {
          expect(error).toBeInstanceOf(BadRequestException);
          const message = (error as BadRequestException).message;
          expect(message).toMatch(/mismatched MIME type/i);
        }
      }),
      { numRuns: 100 },
    );
  });
});
