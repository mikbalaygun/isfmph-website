import * as fc from 'fast-check';
import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';

import { PrismaService } from '../../prisma/prisma.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { AdminNewsService } from './news.service';

jest.mock('../../common/utils/slug.util', () => ({
  generateSlug: jest.fn((title: string) =>
    title
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, ''),
  ),
  ensureUniqueSlug: jest.fn(),
}));

import { generateSlug, ensureUniqueSlug } from '../../common/utils/slug.util';

const mockedGenerateSlug = generateSlug as jest.MockedFunction<typeof generateSlug>;
const mockedEnsureUniqueSlug = ensureUniqueSlug as jest.MockedFunction<typeof ensureUniqueSlug>;

/**
 * Feature: admin-panel, Property 1: İçerik CRUD Round-Trip
 * Validates: Requirements 2.4, 2.5
 *
 * For any geçerli içerik verisi (haber), oluşturma işlemi sonrası aynı ID ile
 * sorgulama yapıldığında, dönen verinin tüm alanları oluşturma sırasında
 * gönderilen verilerle eşleşmelidir.
 */

// --- Arbitraries ---

const nonEmptyStringArb = fc
  .string({ minLength: 1, maxLength: 100 })
  .filter((s) => s.trim().length > 0);

const newsDataArb = fc.record({
  title: nonEmptyStringArb,
  excerpt: nonEmptyStringArb,
  content: nonEmptyStringArb,
  coverImagePath: fc.option(nonEmptyStringArb, { nil: undefined }),
  isPublished: fc.option(fc.boolean(), { nil: undefined }),
});

// --- Test Suite ---

describe('Property 1: İçerik CRUD Round-Trip (News)', () => {
  let service: AdminNewsService;
  let prismaMock: {
    newsArticle: {
      findMany: jest.Mock;
      count: jest.Mock;
      findUnique: jest.Mock;
      create: jest.Mock;
      update: jest.Mock;
      delete: jest.Mock;
    };
  };
  let auditLogsService: { createLog: jest.Mock };

  beforeEach(async () => {
    prismaMock = {
      newsArticle: {
        findMany: jest.fn(),
        count: jest.fn(),
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
    };
    auditLogsService = { createLog: jest.fn().mockResolvedValue(undefined) };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AdminNewsService,
        { provide: PrismaService, useValue: prismaMock },
        { provide: AuditLogsService, useValue: auditLogsService },
      ],
    }).compile();

    service = module.get<AdminNewsService>(AdminNewsService);
  });

  it('should round-trip: create then findOne returns matching data', async () => {
    const actorId = 'actor-uuid';

    await fc.assert(
      fc.asyncProperty(newsDataArb, async (newsData) => {
        const slug = mockedGenerateSlug(newsData.title);
        mockedEnsureUniqueSlug.mockResolvedValue(slug);

        const createdArticle = {
          id: 'generated-uuid',
          title: newsData.title,
          slug,
          excerpt: newsData.excerpt,
          content: newsData.content,
          coverImagePath: newsData.coverImagePath ?? null,
          isPublished: newsData.isPublished ?? false,
          publishedAt: newsData.isPublished ? new Date() : null,
          authorId: actorId,
          createdAt: new Date(),
          updatedAt: new Date(),
        };

        prismaMock.newsArticle.create.mockResolvedValue(createdArticle);
        prismaMock.newsArticle.findUnique.mockResolvedValue(createdArticle);

        // Step 1: Create
        const created = await service.create(newsData, actorId);

        // Step 2: FindOne by returned ID
        const found = await service.findOne(created.id);

        // Verify round-trip: all input fields match
        expect(found.title).toBe(newsData.title);
        expect(found.excerpt).toBe(newsData.excerpt);
        expect(found.content).toBe(newsData.content);
        expect(found.coverImagePath).toBe(newsData.coverImagePath ?? null);
        expect(found.isPublished).toBe(newsData.isPublished ?? false);
        expect(found.authorId).toBe(actorId);
        expect(found.id).toBeDefined();
        expect(found.slug).toBeDefined();
      }),
      { numRuns: 100 },
    );
  });
});


/**
 * Feature: admin-panel, Property 2: İçerik Güncelleme Kalıcılığı
 * Validates: Requirements 2.6
 *
 * For any mevcut içerik kaydı ve geçerli güncelleme verisi, güncelleme işlemi
 * sonrası aynı ID ile sorgulama yapıldığında, güncellenen alanlar yeni değerleri
 * yansıtmalı ve güncellenmemiş alanlar değişmemelidir.
 */

describe('Property 2: İçerik Güncelleme Kalıcılığı (News)', () => {
  let service: AdminNewsService;
  let prismaMock: {
    newsArticle: {
      findMany: jest.Mock;
      count: jest.Mock;
      findUnique: jest.Mock;
      create: jest.Mock;
      update: jest.Mock;
      delete: jest.Mock;
    };
  };
  let auditLogsService: { createLog: jest.Mock };

  beforeEach(async () => {
    prismaMock = {
      newsArticle: {
        findMany: jest.fn(),
        count: jest.fn(),
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
    };
    auditLogsService = { createLog: jest.fn().mockResolvedValue(undefined) };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AdminNewsService,
        { provide: PrismaService, useValue: prismaMock },
        { provide: AuditLogsService, useValue: auditLogsService },
      ],
    }).compile();

    service = module.get<AdminNewsService>(AdminNewsService);
  });

  it('should persist updated fields and leave non-updated fields unchanged', async () => {
    const actorId = 'actor-uuid';
    const articleId = 'existing-article-uuid';

    // Arbitrary for the original article state
    const originalArticleArb = fc.record({
      title: nonEmptyStringArb,
      excerpt: nonEmptyStringArb,
      content: nonEmptyStringArb,
      coverImagePath: fc.option(nonEmptyStringArb, { nil: null }),
      isPublished: fc.boolean(),
    });

    // Arbitrary for partial update data — at least one field present
    const updateDataArb = fc
      .record({
        title: fc.option(nonEmptyStringArb, { nil: undefined }),
        excerpt: fc.option(nonEmptyStringArb, { nil: undefined }),
        content: fc.option(nonEmptyStringArb, { nil: undefined }),
        coverImagePath: fc.option(nonEmptyStringArb, { nil: undefined }),
        isPublished: fc.option(fc.boolean(), { nil: undefined }),
      })
      .filter(
        (u) =>
          u.title !== undefined ||
          u.excerpt !== undefined ||
          u.content !== undefined ||
          u.coverImagePath !== undefined ||
          u.isPublished !== undefined,
      );

    await fc.assert(
      fc.asyncProperty(
        originalArticleArb,
        updateDataArb,
        async (original, updateDto) => {
          const originalSlug = mockedGenerateSlug(original.title);
          const existingArticle = {
            id: articleId,
            title: original.title,
            slug: originalSlug,
            excerpt: original.excerpt,
            content: original.content,
            coverImagePath: original.coverImagePath,
            isPublished: original.isPublished,
            publishedAt: original.isPublished ? new Date('2024-01-01') : null,
            authorId: actorId,
            createdAt: new Date('2024-01-01'),
            updatedAt: new Date('2024-01-01'),
          };

          // Compute expected state after update
          const expectedTitle = updateDto.title ?? existingArticle.title;
          const expectedExcerpt = updateDto.excerpt ?? existingArticle.excerpt;
          const expectedContent = updateDto.content ?? existingArticle.content;
          const expectedCoverImagePath =
            updateDto.coverImagePath !== undefined
              ? updateDto.coverImagePath
              : existingArticle.coverImagePath;
          const expectedIsPublished =
            updateDto.isPublished !== undefined
              ? updateDto.isPublished
              : existingArticle.isPublished;

          let expectedSlug = existingArticle.slug;
          if (updateDto.title && updateDto.title !== existingArticle.title) {
            expectedSlug = mockedGenerateSlug(updateDto.title);
          }
          mockedEnsureUniqueSlug.mockResolvedValue(expectedSlug);

          const updatedArticle = {
            ...existingArticle,
            title: expectedTitle,
            slug: expectedSlug,
            excerpt: expectedExcerpt,
            content: expectedContent,
            coverImagePath: expectedCoverImagePath,
            isPublished: expectedIsPublished,
            publishedAt:
              expectedIsPublished && !existingArticle.publishedAt
                ? new Date()
                : existingArticle.publishedAt,
            updatedAt: new Date(),
          };

          // First findUnique call: existing check in update()
          // Second findUnique call: findOne() after update
          prismaMock.newsArticle.findUnique
            .mockResolvedValueOnce(existingArticle)
            .mockResolvedValueOnce(updatedArticle);
          prismaMock.newsArticle.update.mockResolvedValue(updatedArticle);

          // Step 1: Update
          await service.update(articleId, updateDto, actorId);

          // Step 2: FindOne to verify persistence
          const found = await service.findOne(articleId);

          // Verify updated fields reflect new values
          expect(found.title).toBe(expectedTitle);
          expect(found.excerpt).toBe(expectedExcerpt);
          expect(found.content).toBe(expectedContent);
          expect(found.coverImagePath).toBe(expectedCoverImagePath);
          expect(found.isPublished).toBe(expectedIsPublished);

          // Verify non-updated fields remain unchanged
          expect(found.id).toBe(articleId);
          expect(found.authorId).toBe(actorId);
          expect(found.createdAt).toEqual(existingArticle.createdAt);
        },
      ),
      { numRuns: 100 },
    );
  });
});


/**
 * Feature: admin-panel, Property 3: İçerik Silme Sonrası Bulunamama
 * Validates: Requirements 2.7
 *
 * For any mevcut içerik kaydı, silme işlemi sonrası aynı ID ile sorgulama
 * yapıldığında 404 Not Found yanıtı dönmelidir.
 */

describe('Property 3: İçerik Silme Sonrası Bulunamama (News)', () => {
  let service: AdminNewsService;
  let prismaMock: {
    newsArticle: {
      findMany: jest.Mock;
      count: jest.Mock;
      findUnique: jest.Mock;
      create: jest.Mock;
      update: jest.Mock;
      delete: jest.Mock;
    };
  };
  let auditLogsService: { createLog: jest.Mock };

  beforeEach(async () => {
    prismaMock = {
      newsArticle: {
        findMany: jest.fn(),
        count: jest.fn(),
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
    };
    auditLogsService = { createLog: jest.fn().mockResolvedValue(undefined) };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AdminNewsService,
        { provide: PrismaService, useValue: prismaMock },
        { provide: AuditLogsService, useValue: auditLogsService },
      ],
    }).compile();

    service = module.get<AdminNewsService>(AdminNewsService);
  });

  it('should throw NotFoundException when querying by ID after deletion', async () => {
    const actorId = 'actor-uuid';

    await fc.assert(
      fc.asyncProperty(newsDataArb, async (newsData) => {
        const articleId = 'article-to-delete-uuid';
        const slug = mockedGenerateSlug(newsData.title);

        const existingArticle = {
          id: articleId,
          title: newsData.title,
          slug,
          excerpt: newsData.excerpt,
          content: newsData.content,
          coverImagePath: newsData.coverImagePath ?? null,
          isPublished: newsData.isPublished ?? false,
          publishedAt: newsData.isPublished ? new Date() : null,
          authorId: actorId,
          createdAt: new Date(),
          updatedAt: new Date(),
        };

        // First findUnique: remove() checks existence — returns the article
        // Second findUnique: after delete, findOne() should return null → NotFoundException
        prismaMock.newsArticle.findUnique
          .mockResolvedValueOnce(existingArticle)
          .mockResolvedValueOnce(null);
        prismaMock.newsArticle.delete.mockResolvedValue(existingArticle);

        // Step 1: Remove the article
        await service.remove(articleId, actorId);

        // Step 2: Attempt to findOne — should throw NotFoundException
        await expect(service.findOne(articleId)).rejects.toThrow(
          NotFoundException,
        );
      }),
      { numRuns: 100 },
    );
  });
});
