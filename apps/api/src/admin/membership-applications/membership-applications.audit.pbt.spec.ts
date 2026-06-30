import * as fc from 'fast-check';
import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { ReadStream } from 'fs';
import { Readable } from 'stream';
import { AdminMembershipApplicationsService } from './membership-applications.service';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { FileUploadService } from '../../common/services/file-upload.service';

/**
 * Feature: membership-application-file-uploads, Property 13: Download audit logging
 * Validates: Requirements 4.5
 *
 * For any file download attempt (successful or failed), the system should create
 * an audit log entry containing the user ID, file ID, timestamp, and action result.
 */

// --- Arbitraries ---

const uuidArb = fc.uuid();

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

/** Generates a valid uploaded file record */
const downloadScenarioArb = fc
  .tuple(uuidArb, uuidArb, uuidArb, filenameBaseArb, fileTypeArb, fc.integer({ min: 1, max: 10 * 1024 * 1024 }))
  .map(([applicationId, fileId, actorUserId, base, fileType, size]) => ({
    applicationId,
    fileId,
    actorUserId,
    file: {
      id: fileId,
      originalName: `${base}${fileType.ext}`,
      storagePath: `private/membership-applications/${fileId}${fileType.ext}`,
      mimeType: fileType.mime,
      sizeBytes: size,
      entityType: 'MEMBERSHIP_APPLICATION' as const,
      entityId: applicationId,
      uploadedById: actorUserId,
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

// --- Test Suite ---

describe('Property 13: Download audit logging', () => {
  let service: AdminMembershipApplicationsService;
  let auditLogsServiceMock: { createLog: jest.Mock };
  let prismaServiceMock: { membershipApplication: { findUnique: jest.Mock }; auditLog: any };
  let fileUploadServiceMock: { getFileStream: jest.Mock };

  beforeEach(async () => {
    auditLogsServiceMock = {
      createLog: jest.fn().mockResolvedValue(undefined),
    };

    prismaServiceMock = {
      membershipApplication: {
        findUnique: jest.fn(),
      },
      auditLog: {},
    };

    fileUploadServiceMock = {
      getFileStream: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AdminMembershipApplicationsService,
        { provide: PrismaService, useValue: prismaServiceMock },
        { provide: AuditLogsService, useValue: auditLogsServiceMock },
        { provide: FileUploadService, useValue: fileUploadServiceMock },
      ],
    }).compile();

    service = module.get<AdminMembershipApplicationsService>(
      AdminMembershipApplicationsService,
    );
  });

  /**
   * Validates: Requirements 4.5
   * Property: For any successful file download, an audit log entry is created
   * containing the user ID, file ID, applicationId, and timestamp.
   */
  it('should create an audit log entry for any successful file download', async () => {
    await fc.assert(
      fc.asyncProperty(downloadScenarioArb, async (scenario) => {
        // Reset mocks per iteration
        auditLogsServiceMock.createLog.mockClear();
        prismaServiceMock.membershipApplication.findUnique.mockReset();
        fileUploadServiceMock.getFileStream.mockReset();

        // Setup: application exists
        prismaServiceMock.membershipApplication.findUnique.mockResolvedValue({
          id: scenario.applicationId,
          status: 'PENDING',
        });

        // Setup: file exists and is associated with the application
        fileUploadServiceMock.getFileStream.mockResolvedValue({
          stream: createMockStream(),
          file: scenario.file,
        });

        // Act
        await service.getFileForDownload(
          scenario.applicationId,
          scenario.fileId,
          scenario.actorUserId,
        );

        // Assert: audit log was created exactly once
        expect(auditLogsServiceMock.createLog).toHaveBeenCalledTimes(1);

        const [actorUserId, action, entity, entityId, payload] =
          auditLogsServiceMock.createLog.mock.calls[0];

        // Assert: log contains the correct user ID
        expect(actorUserId).toBe(scenario.actorUserId);

        // Assert: log contains the correct action
        expect(action).toBe('FILE_DOWNLOADED');

        // Assert: log references the file entity
        expect(entity).toBe('UploadedFile');
        expect(entityId).toBe(scenario.fileId);

        // Assert: payload includes applicationId
        expect(payload).toHaveProperty('applicationId', scenario.applicationId);

        // Assert: payload includes a timestamp (downloadedAt)
        expect(payload).toHaveProperty('downloadedAt');
        expect(typeof payload.downloadedAt).toBe('string');
        // Verify it's a valid ISO date string
        expect(new Date(payload.downloadedAt).toISOString()).toBe(payload.downloadedAt);
      }),
      { numRuns: 100 },
    );
  });
});
