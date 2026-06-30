import * as fc from 'fast-check';
import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { ReadStream } from 'fs';
import { Readable } from 'stream';
import { AdminMembershipApplicationsController } from './membership-applications.controller';
import { AdminMembershipApplicationsService } from './membership-applications.service';

/**
 * Feature: membership-application-file-uploads, Property 11: Download endpoint availability
 * Validates: Requirements 3.3, 4.2, 4.3
 *
 * For any file associated with a membership application, a download endpoint
 * should exist and return the file with correct Content-Type and
 * Content-Disposition headers matching the file's MIME type and original filename.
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

const uuidArb = fc.uuid();

/** Generates a valid file record with MIME type and original filename */
const fileRecordArb = fc
  .tuple(uuidArb, filenameBaseArb, fileTypeArb, fc.integer({ min: 1, max: 10 * 1024 * 1024 }), uuidArb, uuidArb)
  .map(([fileId, base, fileType, size, entityId, uploadedById]) => ({
    fileId,
    applicationId: entityId,
    file: {
      id: fileId,
      originalName: `${base}${fileType.ext}`,
      storagePath: `private/membership-applications/${fileId}${fileType.ext}`,
      mimeType: fileType.mime,
      sizeBytes: size,
      entityType: 'MEMBERSHIP_APPLICATION' as const,
      entityId,
      uploadedById,
      createdAt: new Date(),
    },
  }));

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

function createMockRequest(userId: string) {
  return {
    user: { userId, email: 'admin@test.com', roles: ['ADMIN'] },
  } as any;
}

// --- Test Suite ---

describe('Property 11: Download endpoint availability', () => {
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

  it('should return file with correct Content-Type and Content-Disposition headers for any valid file', async () => {
    await fc.assert(
      fc.asyncProperty(
        fileRecordArb,
        uuidArb, // actorUserId
        async ({ fileId, applicationId, file }, actorUserId) => {
          // Reset mock per iteration
          serviceMock.getFileForDownload.mockReset();

          const mockStream = createMockStream();
          // Track pipe calls
          const pipeSpy = jest.spyOn(mockStream, 'pipe').mockImplementation(() => mockStream as any);

          serviceMock.getFileForDownload.mockResolvedValue({
            stream: mockStream,
            file,
          });

          const { res, headers } = createMockResponse();
          const req = createMockRequest(actorUserId);

          await controller.downloadFile(applicationId, fileId, req, res);

          // 1. Service was called with correct parameters
          expect(serviceMock.getFileForDownload).toHaveBeenCalledWith(
            applicationId,
            fileId,
            actorUserId,
          );

          // 2. Content-Type matches the file's MIME type
          expect(headers['Content-Type']).toBe(file.mimeType);

          // 3. Content-Disposition contains the original filename
          expect(headers['Content-Disposition']).toContain(file.originalName);
          expect(headers['Content-Disposition']).toContain('attachment');

          // 4. Stream was piped to response
          expect(pipeSpy).toHaveBeenCalledWith(res);

          pipeSpy.mockRestore();
        },
      ),
      { numRuns: 100 },
    );
  });
});
