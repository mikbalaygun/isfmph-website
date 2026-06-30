import * as fc from 'fast-check';
import { NotFoundException } from '@nestjs/common';

/**
 * Feature: admin-panel, Property 18: Public Dosya Servisi Yalnızca Görseller
 * Validates: Requirements 7.11
 *
 * For any yüklenmiş dosya, public `/api/files/:id` endpoint'i yalnızca
 * `image/*` MIME tipindeki dosyaları sunmalı; `application/pdf` gibi diğer
 * tipleri reddetmelidir.
 */

let fsExistsSyncMock: jest.Mock;

jest.mock('fs', () => {
  const realFs = jest.requireActual('fs');
  fsExistsSyncMock = jest.fn();
  return {
    ...realFs,
    existsSync: (...args: any[]) => {
      if (fsExistsSyncMock.getMockImplementation()) {
        return fsExistsSyncMock(...args);
      }
      return realFs.existsSync(...args);
    },
  };
});

import { PublicFilesService } from './public-files.service';

// --- Arbitraries ---

const imageMimeArb = fc.oneof(
  fc.constantFrom(
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/gif',
    'image/bmp',
    'image/tiff',
    'image/svg+xml',
    'image/avif',
    'image/heic',
    'image/heif',
  ),
  fc
    .stringMatching(/^[a-z0-9][a-z0-9.+-]{0,20}$/)
    .map((subtype) => `image/${subtype}`),
);

const nonImageMimeArb = fc.oneof(
  fc.constantFrom(
    'application/pdf',
    'application/json',
    'application/xml',
    'application/zip',
    'application/octet-stream',
    'application/javascript',
    'text/plain',
    'text/html',
    'text/css',
    'audio/mpeg',
    'audio/ogg',
    'video/mp4',
    'video/webm',
    'multipart/form-data',
  ),
  fc
    .tuple(
      fc.constantFrom('application', 'text', 'audio', 'video', 'multipart', 'font', 'model'),
      fc.stringMatching(/^[a-z0-9][a-z0-9.+-]{0,20}$/),
    )
    .map(([type, subtype]) => `${type}/${subtype}`),
);

const fileRecordArb = (mimeArb: fc.Arbitrary<string>) =>
  fc.record({
    id: fc.uuid(),
    originalName: fc
      .tuple(
        fc.stringMatching(/^[a-zA-Z0-9_-]{1,20}$/),
        fc.constantFrom('.jpg', '.png', '.webp', '.pdf', '.gif'),
      )
      .map(([name, ext]) => `${name}${ext}`),
    storagePath: fc
      .stringMatching(/^[a-zA-Z0-9_-]{1,20}$/)
      .map((p) => `uploads/${p}`),
    mimeType: mimeArb,
    sizeBytes: fc.integer({ min: 1, max: 5 * 1024 * 1024 }),
    uploadedById: fc.uuid(),
    entityType: fc.constant(null),
    entityId: fc.constant(null),
    createdAt: fc.date(),
  });

// --- Test Suite ---

describe('Property 18: Public Dosya Servisi Yalnızca Görseller', () => {
  let service: PublicFilesService;
  let mockPrisma: {
    uploadedFile: {
      findUnique: jest.Mock;
    };
  };

  beforeEach(() => {
    mockPrisma = {
      uploadedFile: {
        findUnique: jest.fn(),
      },
    };

    service = new PublicFilesService(mockPrisma as any);

    fsExistsSyncMock.mockReset();
    fsExistsSyncMock.mockImplementation(() => true);
  });

  it('should serve files with image/* MIME types successfully', async () => {
    await fc.assert(
      fc.asyncProperty(fileRecordArb(imageMimeArb), async (record) => {
        mockPrisma.uploadedFile.findUnique.mockReset();
        mockPrisma.uploadedFile.findUnique.mockResolvedValueOnce(record);
        fsExistsSyncMock.mockImplementation(() => true);

        const result = await service.serveImage(record.id);

        expect(result).toBeDefined();
        expect(result.id).toBe(record.id);
        expect(result.mimeType.startsWith('image/')).toBe(true);
      }),
      { numRuns: 100 },
    );
  });

  it('should reject files with non-image MIME types with NotFoundException', async () => {
    await fc.assert(
      fc.asyncProperty(fileRecordArb(nonImageMimeArb), async (record) => {
        mockPrisma.uploadedFile.findUnique.mockReset();
        mockPrisma.uploadedFile.findUnique.mockResolvedValueOnce(record);

        await expect(service.serveImage(record.id)).rejects.toThrow(
          NotFoundException,
        );
      }),
      { numRuns: 100 },
    );
  });
});
