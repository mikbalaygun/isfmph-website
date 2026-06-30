import * as fc from 'fast-check';
import { Test, TestingModule } from '@nestjs/testing';

import { PrismaService } from '../../prisma/prisma.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { AdminNewsService } from './news.service';

/**
 * Feature: admin-panel, Property 7: Başlık Araması Doğruluğu
 * Validates: Requirements 2.2
 *
 * For any haber koleksiyonu ve arama terimi, `search` parametresi ile yapılan
 * sorguda dönen tüm haberlerin başlığı arama terimini (case-insensitive) içermelidir.
 */

// --- Arbitraries ---

const searchTermArb = fc
  .string({ minLength: 1, maxLength: 30 })
  .filter((s) => s.trim().length > 0);

const buildArticle = (id: string, title: string) => ({
  id,
  title,
  slug: title.toLowerCase().replace(/\s+/g, '-'),
  excerpt: 'excerpt',
  content: 'content',
  coverImagePath: null,
  isPublished: true,
  publishedAt: new Date(),
  authorId: 'author-id',
  createdAt: new Date(),
  updatedAt: new Date(),
});

describe('Property 7: Başlık Araması Doğruluğu', () => {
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

  it('should build correct Prisma where clause and all returned articles contain the search term in title (case-insensitive)', async () => {
    await fc.assert(
      fc.asyncProperty(
        searchTermArb,
        fc.integer({ min: 0, max: 15 }),
        async (searchTerm, matchCount) => {
          // Build articles whose titles contain the search term (mixed case)
          const matchingArticles = Array.from({ length: matchCount }, (_, i) => {
            // Embed the search term in the title with random casing
            const prefix = `Article ${i} `;
            const mixedCaseTerm = searchTerm
              .split('')
              .map((c) => (i % 2 === 0 ? c.toUpperCase() : c.toLowerCase()))
              .join('');
            return buildArticle(`id-${i}`, `${prefix}${mixedCaseTerm} news`);
          });

          prismaMock.newsArticle.findMany.mockResolvedValue(matchingArticles);
          prismaMock.newsArticle.count.mockResolvedValue(matchCount);

          const result = await service.findAll({
            page: 1,
            limit: 20,
            search: searchTerm,
          });

          // Property 1: Prisma where clause includes case-insensitive title search
          expect(prismaMock.newsArticle.findMany).toHaveBeenCalledWith(
            expect.objectContaining({
              where: expect.objectContaining({
                title: { contains: searchTerm, mode: 'insensitive' },
              }),
            }),
          );

          // Property 2: count query uses the same where clause
          expect(prismaMock.newsArticle.count).toHaveBeenCalledWith({
            where: expect.objectContaining({
              title: { contains: searchTerm, mode: 'insensitive' },
            }),
          });

          // Property 3: all returned articles contain the search term in title (case-insensitive)
          const lowerSearch = searchTerm.toLowerCase();
          for (const article of result.data) {
            expect(article.title.toLowerCase()).toContain(lowerSearch);
          }

          // Property 4: returned count matches
          expect(result.data).toHaveLength(matchCount);
          expect(result.meta.total).toBe(matchCount);
        },
      ),
      { numRuns: 100 },
    );
  });

  it('should not add title search to where clause when search is undefined', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.integer({ min: 0, max: 10 }),
        async (articleCount) => {
          const articles = Array.from({ length: articleCount }, (_, i) =>
            buildArticle(`id-${i}`, `Article ${i}`),
          );

          prismaMock.newsArticle.findMany.mockResolvedValue(articles);
          prismaMock.newsArticle.count.mockResolvedValue(articleCount);

          const result = await service.findAll({ page: 1, limit: 20 });

          // Property: when no search param, where clause should NOT contain title
          const findManyCall = prismaMock.newsArticle.findMany.mock.calls[0][0];
          expect(findManyCall.where).not.toHaveProperty('title');

          expect(result.data).toHaveLength(articleCount);
          expect(result.meta.total).toBe(articleCount);
        },
      ),
      { numRuns: 100 },
    );
  });
});
