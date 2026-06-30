import * as fc from 'fast-check';
import { Test, TestingModule } from '@nestjs/testing';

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

import { ensureUniqueSlug } from '../../common/utils/slug.util';

const mockedEnsureUniqueSlug = ensureUniqueSlug as jest.MockedFunction<typeof ensureUniqueSlug>;

/**
 * Feature: admin-panel, Property 8: Denetim Logu Oluşturma
 * Validates: Requirements 2.10, 3.7, 4.8, 5.8, 6.9
 *
 * For any içerik mutasyon işlemi (oluşturma, güncelleme, silme),
 * işlem sonrası denetim loglarında ilgili eylem, varlık tipi,
 * varlık ID'si ve aktör kullanıcı ID'sini içeren bir kayıt bulunmalıdır.
 */

// --- Arbitraries ---

const nonEmptyStringArb = fc
  .string({ minLength: 1, maxLength: 100 })
  .filter((s) => s.trim().length > 0);

const uuidArb = fc.uuid();

const newsCreateDtoArb = fc.record({
  title: nonEmptyStringArb,
  excerpt: nonEmptyStringArb,
  content: nonEmptyStringArb,
  coverImagePath: fc.option(nonEmptyStringArb, { nil: undefined }),
  isPublished: fc.option(fc.boolean(), { nil: undefined }),
});

const newsUpdateDtoArb = fc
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

// --- Helpers ---

function createPrismaMock() {
  return {
    newsArticle: {
      findMany: jest.fn(),
      count: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
  };
}

async function buildService() {
  const prismaMock = createPrismaMock();
  const auditMock = { createLog: jest.fn().mockResolvedValue(undefined) };

  const module: TestingModule = await Test.createTestingModule({
    providers: [
      AdminNewsService,
      { provide: PrismaService, useValue: prismaMock },
      { provide: AuditLogsService, useValue: auditMock },
    ],
  }).compile();

  return {
    service: module.get<AdminNewsService>(AdminNewsService),
    prismaMock,
    auditMock,
  };
}

// --- Test Suite ---

describe('Property 8: Denetim Logu Oluşturma (News)', () => {
  it('should create audit log with correct action, entity type, entity ID and actor on CREATE', async () => {
    const { service, prismaMock, auditMock } = await buildService();

    await fc.assert(
      fc.asyncProperty(newsCreateDtoArb, uuidArb, async (dto, actorUserId) => {
        auditMock.createLog.mockClear();
        prismaMock.newsArticle.findUnique.mockReset();
        prismaMock.newsArticle.create.mockReset();

        const articleId = 'created-article-id';
        const slug = 'generated-slug';
        mockedEnsureUniqueSlug.mockResolvedValue(slug);

        prismaMock.newsArticle.create.mockResolvedValue({
          id: articleId,
          title: dto.title,
          slug,
          excerpt: dto.excerpt,
          content: dto.content,
          coverImagePath: dto.coverImagePath ?? null,
          isPublished: dto.isPublished ?? false,
          publishedAt: null,
          authorId: actorUserId,
          createdAt: new Date(),
          updatedAt: new Date(),
        });

        await service.create(dto, actorUserId);

        expect(auditMock.createLog).toHaveBeenCalledTimes(1);
        expect(auditMock.createLog).toHaveBeenCalledWith(
          actorUserId,
          'NEWS_CREATED',
          'NewsArticle',
          articleId,
          expect.anything(),
        );
      }),
      { numRuns: 100 },
    );
  });

  it('should create audit log with correct action, entity type, entity ID and actor on UPDATE', async () => {
    const { service, prismaMock, auditMock } = await buildService();

    await fc.assert(
      fc.asyncProperty(newsUpdateDtoArb, uuidArb, async (dto, actorUserId) => {
        auditMock.createLog.mockClear();
        prismaMock.newsArticle.findUnique.mockReset();
        prismaMock.newsArticle.update.mockReset();

        const articleId = 'existing-article-id';
        const existingArticle = {
          id: articleId,
          title: 'Original Title',
          slug: 'original-title',
          excerpt: 'Original excerpt',
          content: 'Original content',
          coverImagePath: null,
          isPublished: false,
          publishedAt: null,
          authorId: actorUserId,
          createdAt: new Date(),
          updatedAt: new Date(),
        };

        mockedEnsureUniqueSlug.mockResolvedValue('updated-slug');
        prismaMock.newsArticle.findUnique.mockResolvedValue(existingArticle);
        prismaMock.newsArticle.update.mockResolvedValue({
          ...existingArticle,
          ...dto,
          updatedAt: new Date(),
        });

        await service.update(articleId, dto, actorUserId);

        expect(auditMock.createLog).toHaveBeenCalledTimes(1);
        expect(auditMock.createLog).toHaveBeenCalledWith(
          actorUserId,
          'NEWS_UPDATED',
          'NewsArticle',
          articleId,
          expect.anything(),
        );
      }),
      { numRuns: 100 },
    );
  });

  it('should create audit log with correct action, entity type, entity ID and actor on DELETE', async () => {
    const { service, prismaMock, auditMock } = await buildService();

    await fc.assert(
      fc.asyncProperty(uuidArb, uuidArb, async (articleId, actorUserId) => {
        auditMock.createLog.mockClear();
        prismaMock.newsArticle.findUnique.mockReset();
        prismaMock.newsArticle.delete.mockReset();

        const existingArticle = {
          id: articleId,
          title: 'Article to delete',
          slug: 'article-to-delete',
          excerpt: 'Excerpt',
          content: 'Content',
          coverImagePath: null,
          isPublished: false,
          publishedAt: null,
          authorId: actorUserId,
          createdAt: new Date(),
          updatedAt: new Date(),
        };

        prismaMock.newsArticle.findUnique.mockResolvedValue(existingArticle);
        prismaMock.newsArticle.delete.mockResolvedValue(existingArticle);

        await service.remove(articleId, actorUserId);

        expect(auditMock.createLog).toHaveBeenCalledTimes(1);
        expect(auditMock.createLog).toHaveBeenCalledWith(
          actorUserId,
          'NEWS_DELETED',
          'NewsArticle',
          articleId,
          expect.anything(),
        );
      }),
      { numRuns: 100 },
    );
  });
});
