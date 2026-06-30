import * as fc from 'fast-check';
import { Test, TestingModule } from '@nestjs/testing';
import { InternalServerErrorException } from '@nestjs/common';
import { PublicMembershipController } from './public-membership.controller';
import { PublicMembershipService } from './public-membership.service';

/**
 * Feature: membership-application-file-uploads, Property 18: Secure error messages
 * Validates: Requirements 7.4
 *
 * For any file upload that fails due to server errors (storage failure,
 * database error), the error message returned to the client should be
 * generic and not expose internal system details, file paths, or stack traces.
 */

// --- Sensitive content patterns that must NEVER appear in client-facing errors ---

const SENSITIVE_PATTERNS = [
  // File system paths
  /\/home\//i,
  /\/usr\//i,
  /\/var\//i,
  /\/tmp\//i,
  /\/etc\//i,
  /C:\\/i,
  /D:\\/i,
  /\.\/uploads\//i,
  /\/uploads\//i,
  /\/private\//i,
  // Stack traces
  /at\s+\w+\s*\(/,
  /Error:\s.*\n\s+at\s/,
  /\.ts:\d+:\d+/,
  /\.js:\d+:\d+/,
  // Internal class/method names (NestJS internals)
  /PrismaService/,
  /FileStorageService/,
  /FileUploadService/,
  /FileValidationService/,
  // Database details
  /ECONNREFUSED/i,
  /postgresql:\/\//i,
  /postgres:\/\//i,
  /mysql:\/\//i,
  /mongodb:\/\//i,
  /connection\s+string/i,
  /uploaded_files/,
  /membership_application/,
  // Environment variable values
  /DATABASE_URL/,
  /UPLOAD_STORAGE_PATH/,
  /process\.env/,
  /NODE_ENV/,
];

/** Checks whether a message contains any sensitive information */
function containsSensitiveInfo(message: string): boolean {
  return SENSITIVE_PATTERNS.some((pattern) => pattern.test(message));
}

// --- Arbitraries ---

/** Generates realistic internal error messages that contain sensitive details */
const sensitiveErrorMessageArb = fc.oneof(
  // Storage failure with file paths
  fc.tuple(
    fc.constantFrom('/home/user/app/', '/var/www/', 'C:\\Projects\\api\\', './uploads/private/'),
    fc.uuid(),
    fc.constantFrom('.pdf', '.jpg', '.docx'),
  ).map(([path, uuid, ext]) => `ENOENT: no such file or directory, open '${path}${uuid}${ext}'`),

  // Database errors with connection strings
  fc.tuple(
    fc.constantFrom('postgresql://admin:secret@db:5432/mydb', 'postgres://root:pass@localhost/app'),
    fc.constantFrom('uploaded_files', 'membership_application'),
  ).map(([connStr, table]) => `Connection to ${connStr} failed while inserting into ${table}`),

  // Stack traces
  fc.tuple(
    fc.constantFrom('FileStorageService', 'FileUploadService', 'PrismaService'),
    fc.constantFrom('storeFile', 'uploadFiles', 'create'),
    fc.integer({ min: 1, max: 500 }),
  ).map(([cls, method, line]) =>
    `Error: Storage write failed\n    at ${cls}.${method} (src/common/services/${cls}.ts:${line}:12)`,
  ),

  // Environment variable leaks
  fc.tuple(
    fc.constantFrom('DATABASE_URL', 'UPLOAD_STORAGE_PATH', 'NODE_ENV'),
    fc.constantFrom('postgresql://admin:secret@db:5432/prod', './uploads/private/membership-applications', 'production'),
  ).map(([key, val]) => `Config error: ${key}=${val} is invalid`),

  // Internal class/method references
  fc.tuple(
    fc.constantFrom('FileValidationService', 'FileStorageService', 'PrismaService'),
    fc.constantFrom('disk full', 'permission denied', 'timeout exceeded'),
  ).map(([cls, reason]) => `${cls} encountered: ${reason} at /tmp/uploads/abc123.pdf`),
);

/** Generates various server error types that wrap sensitive messages */
const serverErrorArb = fc.tuple(
  sensitiveErrorMessageArb,
  fc.constantFrom('Error', 'TypeError', 'DatabaseError', 'StorageError'),
).map(([message, errorType]) => {
  const err = new Error(message);
  err.name = errorType;
  return err;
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

function createMockMulterFile(): Express.Multer.File {
  return {
    fieldname: 'files',
    originalname: 'document.pdf',
    encoding: '7bit',
    mimetype: 'application/pdf',
    size: 1024,
    buffer: Buffer.alloc(64),
    stream: null as any,
    destination: '',
    filename: '',
    path: '',
  };
}

function createMockRequest(correlationId: string): any {
  return {
    headers: {
      'x-correlation-id': correlationId,
    },
  };
}

// --- Test Suite ---

describe('Property 18: Secure error messages', () => {
  let controller: PublicMembershipController;
  let publicMembershipServiceMock: {
    createWithFiles: jest.Mock;
  };

  beforeEach(async () => {
    publicMembershipServiceMock = {
      createWithFiles: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [PublicMembershipController],
      providers: [
        { provide: PublicMembershipService, useValue: publicMembershipServiceMock },
      ],
    }).compile();

    controller = module.get<PublicMembershipController>(PublicMembershipController);
  });

  /**
   * Validates: Requirements 7.4
   *
   * When the service throws a raw server error (storage failure, DB error,
   * unexpected error) with sensitive internal details, the controller must
   * catch it and return a generic error message that does NOT expose any
   * internal system details, file paths, or stack traces.
   */
  it('should return generic error messages that never expose internal details for server errors', async () => {
    await fc.assert(
      fc.asyncProperty(
        serverErrorArb,
        applicationDtoArb,
        fc.uuid(),
        async (serverError, dto, correlationId) => {
          publicMembershipServiceMock.createWithFiles.mockReset();
          publicMembershipServiceMock.createWithFiles.mockRejectedValue(serverError);

          const files = [createMockMulterFile()];
          const req = createMockRequest(correlationId);

          let thrownError: any;
          try {
            await controller.create(dto as any, files, req);
          } catch (e) {
            thrownError = e;
          }

          // Must throw an InternalServerErrorException
          expect(thrownError).toBeInstanceOf(InternalServerErrorException);

          // The client-facing message must be generic
          const response = thrownError.getResponse();
          const clientMessage =
            typeof response === 'string' ? response : response.message;

          expect(clientMessage).toBe('File upload failed. Please try again.');

          // The client-facing message must NOT contain any sensitive info
          expect(containsSensitiveInfo(clientMessage)).toBe(false);
        },
      ),
      { numRuns: 100 },
    );
  });

  /**
   * Validates: Requirements 7.4
   *
   * When the service throws an InternalServerErrorException (already
   * wrapped), the controller should still sanitize it to the generic
   * message — never forwarding the original internal details.
   */
  it('should sanitize InternalServerErrorException messages that contain sensitive details', async () => {
    await fc.assert(
      fc.asyncProperty(
        sensitiveErrorMessageArb,
        applicationDtoArb,
        fc.uuid(),
        async (sensitiveMessage, dto, correlationId) => {
          publicMembershipServiceMock.createWithFiles.mockReset();
          publicMembershipServiceMock.createWithFiles.mockRejectedValue(
            new InternalServerErrorException(sensitiveMessage),
          );

          const files = [createMockMulterFile()];
          const req = createMockRequest(correlationId);

          let thrownError: any;
          try {
            await controller.create(dto as any, files, req);
          } catch (e) {
            thrownError = e;
          }

          expect(thrownError).toBeInstanceOf(InternalServerErrorException);

          const response = thrownError.getResponse();
          const clientMessage =
            typeof response === 'string' ? response : response.message;

          // Must be the generic message, not the sensitive one
          expect(clientMessage).toBe('File upload failed. Please try again.');
          expect(containsSensitiveInfo(clientMessage)).toBe(false);
        },
      ),
      { numRuns: 100 },
    );
  });
});
