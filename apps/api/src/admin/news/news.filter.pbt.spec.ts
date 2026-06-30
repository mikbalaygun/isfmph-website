import * as fc from 'fast-check';
import { Test, TestingModule } from '@nestjs/testing';

import { PrismaService } from '../../prisma/prisma.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { AdminNewsService } from './news.service';

/**
 * Feature: admin-panel, Property 6: Filtreleme Doğruluğu
 * Validates: Requirements 2.3, 4.2, 5.2, 6.4
 *
 * For any içerik koleksiyonu ve filtre parametresi (isPublished, status, category),
 * dönen sonuçların tamamı belirtilen filtre kriterine uymalıdır.
 */

// --- Arbitraries ---

const newsArticleArb = (isPublished: boolean) =>
  fc.record({
    id: fc.uuid(),
    title: fc.string({ minLength: 1, maxLength: 80 }).filter((s) => s.trim().length > 0),
    slug: fc.string({ minLength: 1, maxLength: 80 }).filter((s) => s.trim().length > 0),
    excerpt: fc.string({ minLength: 1, maxLength: 200 }).filter((s) => s.trim().length > 0),
    content: fc.string({ minLength: 1, maxLength: 500 }).filter((s) => s.trim().length > 0),
    coverImagePath: fc.constant(null),
    isPublished: fc.constant(isPublished),
    publishedAt: isPublished ? fc.constant(new Date()) : fc.constant(null),
    authorId: fc.constant('author-id'),
    createdAt: fc.constant(new Date()),
    updatedAt: fc.constant(new Date()),
  });

describe('Property 6: Filtreleme Doğruluğu (News)', () => {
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

  it('should return only articles matching the isPublished filter and construct correct Prisma where clause', async () => {
    await fc.assert(
      fc.asyncProperty(
        // isPublished filter value: true or false
        fc.boolean(),
        // number of matching articles returned by Prisma (0..20)
        fc.integer({ min: 0, max: 20 }),
        async (filterValue, matchCount) => {
          // Generate articles that all match the filter
          const matchingArticles = await fc.sample(
            newsArticleArb(filterValue),
            matchCount,
          );

          prismaMock.newsArticle.findMany.mockResolvedValue(matchingArticles);
          prismaMock.newsArticle.count.mockResolvedValue(matchCount);

          const result = await service.findAll({
            page: 1,
            limit: 20,
            isPublished: filterValue,
          });

          // Property: every returned article matches the filter criteria
          for (const article of result.data) {
            expect(article.isPublished).toBe(filterValue);
          }

          // Property: Prisma where clause includes the isPublished filter
          expect(prismaMock.newsArticle.findMany).toHaveBeenCalledWith(
            expect.objectContaining({
              where: expect.objectContaining({
                isPublished: filterValue,
              }),
            }),
          );

          // Property: count query uses the same where clause
          expect(prismaMock.newsArticle.count).toHaveBeenCalledWith({
            where: expect.objectContaining({
              isPublished: filterValue,
            }),
          });

          // Property: returned data length matches what Prisma returned
          expect(result.data).toHaveLength(matchCount);
          expect(result.meta.total).toBe(matchCount);
        },
      ),
      { numRuns: 100 },
    );
  });

  it('should not add isPublished to where clause when filter is undefined', async () => {
    await fc.assert(
      fc.asyncProperty(
        // mixed collection: some published, some not
        fc.integer({ min: 0, max: 10 }),
        fc.integer({ min: 0, max: 10 }),
        async (publishedCount, unpublishedCount) => {
          const published = await fc.sample(newsArticleArb(true), publishedCount);
          const unpublished = await fc.sample(newsArticleArb(false), unpublishedCount);
          const allArticles = [...published, ...unpublished];
          const total = allArticles.length;

          prismaMock.newsArticle.findMany.mockResolvedValue(allArticles);
          prismaMock.newsArticle.count.mockResolvedValue(total);

          const result = await service.findAll({ page: 1, limit: 20 });

          // Property: when no filter, where clause should NOT contain isPublished
          const findManyCall = prismaMock.newsArticle.findMany.mock.calls[0][0];
          expect(findManyCall.where).not.toHaveProperty('isPublished');

          // Property: all articles (both published and unpublished) are returned
          expect(result.data).toHaveLength(total);
          expect(result.meta.total).toBe(total);
        },
      ),
      { numRuns: 100 },
    );
  });
});
