import * as fc from 'fast-check';
import { Test, TestingModule } from '@nestjs/testing';

import { PrismaService } from '../../prisma/prisma.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { AdminNewsService } from './news.service';

/**
 * Feature: admin-panel, Property 5: Sayfalama Doğruluğu
 * Validates: Requirements 2.1, 4.1, 5.1, 6.3
 *
 * For any içerik koleksiyonu ve geçerli sayfa/limit parametreleri,
 * dönen sonuç sayısı min(limit, total - (page-1)*limit) formülüne eşit olmalı
 * ve meta.total değeri koleksiyondaki toplam kayıt sayısını yansıtmalıdır.
 */

describe('Property 5: Sayfalama Doğruluğu (News)', () => {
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

  it('should return correct data length and meta.total for any valid page/limit/total combination', async () => {
    await fc.assert(
      fc.asyncProperty(
        // total: number of records in the collection (0 to 500)
        fc.integer({ min: 0, max: 500 }),
        // page: valid page number (1 to 50)
        fc.integer({ min: 1, max: 50 }),
        // limit: valid items per page (1 to 100, matching PaginationDto constraints)
        fc.integer({ min: 1, max: 100 }),
        async (total, page, limit) => {
          const skip = (page - 1) * limit;
          const remaining = Math.max(0, total - skip);
          const expectedCount = Math.min(limit, remaining);

          // Generate mock articles matching the expected count
          const mockArticles = Array.from({ length: expectedCount }, (_, i) => ({
            id: `article-${i}`,
            title: `Article ${i}`,
            slug: `article-${i}`,
            excerpt: 'excerpt',
            content: 'content',
            coverImagePath: null,
            isPublished: true,
            publishedAt: new Date(),
            authorId: 'author-id',
            createdAt: new Date(),
            updatedAt: new Date(),
          }));

          prismaMock.newsArticle.findMany.mockResolvedValue(mockArticles);
          prismaMock.newsArticle.count.mockResolvedValue(total);

          const result = await service.findAll({ page, limit });

          // Property: data length equals min(limit, total - (page-1)*limit)
          expect(result.data).toHaveLength(expectedCount);

          // Property: meta.total reflects the total record count
          expect(result.meta.total).toBe(total);

          // Verify Prisma was called with correct skip/take
          expect(prismaMock.newsArticle.findMany).toHaveBeenCalledWith(
            expect.objectContaining({
              skip,
              take: limit,
            }),
          );
        },
      ),
      { numRuns: 100 },
    );
  });
});
