import * as fc from 'fast-check';
import { Test, TestingModule } from '@nestjs/testing';

import { PrismaService } from '../prisma/prisma.service';
import { PublicNewsService } from './news/public-news.service';
import { PublicBoardMembersService } from './board-members/public-board-members.service';

/**
 * Feature: admin-panel, Property 9: Public Endpoint Yalnızca Yayınlanmış/Aktif İçerik
 * Validates: Requirements 2.11, 2.12, 3.8, 3.9
 *
 * For any yayınlanmış ve yayınlanmamış içerik karışımı, public endpoint'lerden dönen
 * tüm haberler isPublished: true, tüm kurul üyeleri isActive: true olmalıdır.
 * Yayınlanmamış/pasif içerik hiçbir koşulda public endpoint'ten dönmemelidir.
 */

// --- Arbitraries ---

const publishedNewsArb = fc.record({
  id: fc.uuid(),
  title: fc.string({ minLength: 1, maxLength: 80 }).filter((s) => s.trim().length > 0),
  slug: fc.string({ minLength: 1, maxLength: 80 }).filter((s) => s.trim().length > 0),
  excerpt: fc.string({ minLength: 1, maxLength: 200 }).filter((s) => s.trim().length > 0),
  content: fc.string({ minLength: 1, maxLength: 500 }).filter((s) => s.trim().length > 0),
  coverImagePath: fc.constant(null),
  isPublished: fc.constant(true),
  publishedAt: fc.constant(new Date()),
  authorId: fc.uuid(),
  createdAt: fc.constant(new Date()),
  updatedAt: fc.constant(new Date()),
});

const unpublishedNewsArb = fc.record({
  id: fc.uuid(),
  title: fc.string({ minLength: 1, maxLength: 80 }).filter((s) => s.trim().length > 0),
  slug: fc.string({ minLength: 1, maxLength: 80 }).filter((s) => s.trim().length > 0),
  excerpt: fc.string({ minLength: 1, maxLength: 200 }).filter((s) => s.trim().length > 0),
  content: fc.string({ minLength: 1, maxLength: 500 }).filter((s) => s.trim().length > 0),
  coverImagePath: fc.constant(null),
  isPublished: fc.constant(false),
  publishedAt: fc.constant(null),
  authorId: fc.uuid(),
  createdAt: fc.constant(new Date()),
  updatedAt: fc.constant(new Date()),
});

const activeBoardMemberArb = fc.record({
  id: fc.uuid(),
  fullName: fc.string({ minLength: 1, maxLength: 80 }).filter((s) => s.trim().length > 0),
  title: fc.string({ minLength: 1, maxLength: 80 }).filter((s) => s.trim().length > 0),
  position: fc.string({ minLength: 1, maxLength: 80 }).filter((s) => s.trim().length > 0),
  slug: fc.string({ minLength: 1, maxLength: 80 }).filter((s) => s.trim().length > 0),
  shortCv: fc.string({ minLength: 1, maxLength: 300 }).filter((s) => s.trim().length > 0),
  photoPath: fc.constant(null),
  orcidId: fc.constant(null),
  displayOrder: fc.integer({ min: 0, max: 100 }),
  isActive: fc.constant(true),
  createdAt: fc.constant(new Date()),
  updatedAt: fc.constant(new Date()),
});

const inactiveBoardMemberArb = fc.record({
  id: fc.uuid(),
  fullName: fc.string({ minLength: 1, maxLength: 80 }).filter((s) => s.trim().length > 0),
  title: fc.string({ minLength: 1, maxLength: 80 }).filter((s) => s.trim().length > 0),
  position: fc.string({ minLength: 1, maxLength: 80 }).filter((s) => s.trim().length > 0),
  slug: fc.string({ minLength: 1, maxLength: 80 }).filter((s) => s.trim().length > 0),
  shortCv: fc.string({ minLength: 1, maxLength: 300 }).filter((s) => s.trim().length > 0),
  photoPath: fc.constant(null),
  orcidId: fc.constant(null),
  displayOrder: fc.integer({ min: 0, max: 100 }),
  isActive: fc.constant(false),
  createdAt: fc.constant(new Date()),
  updatedAt: fc.constant(new Date()),
});

describe('Property 9: Public Endpoint Yalnızca Yayınlanmış/Aktif İçerik', () => {
  let newsService: PublicNewsService;
  let boardMembersService: PublicBoardMembersService;
  let prismaMock: {
    newsArticle: { findMany: jest.Mock; count: jest.Mock; findUnique: jest.Mock };
    boardMember: { findMany: jest.Mock; findUnique: jest.Mock };
  };

  beforeEach(async () => {
    prismaMock = {
      newsArticle: {
        findMany: jest.fn(),
        count: jest.fn(),
        findUnique: jest.fn(),
      },
      boardMember: {
        findMany: jest.fn(),
        findUnique: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PublicNewsService,
        PublicBoardMembersService,
        { provide: PrismaService, useValue: prismaMock },
      ],
    }).compile();

    newsService = module.get<PublicNewsService>(PublicNewsService);
    boardMembersService = module.get<PublicBoardMembersService>(PublicBoardMembersService);
  });

  it('PublicNewsService.findAll always passes isPublished: true in Prisma where clause and all returned items are published', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.integer({ min: 0, max: 15 }),
        fc.integer({ min: 0, max: 15 }),
        fc.integer({ min: 1, max: 5 }),
        fc.integer({ min: 1, max: 50 }),
        async (publishedCount, _unpublishedCount, page, limit) => {
          // Only published articles should be returned by Prisma (service filters via where clause)
          const publishedArticles = await fc.sample(publishedNewsArb, publishedCount);

          prismaMock.newsArticle.findMany.mockResolvedValue(publishedArticles);
          prismaMock.newsArticle.count.mockResolvedValue(publishedCount);

          const result = await newsService.findAll({ page, limit });

          // Property 1: Prisma where clause MUST include isPublished: true
          expect(prismaMock.newsArticle.findMany).toHaveBeenCalledWith(
            expect.objectContaining({
              where: expect.objectContaining({ isPublished: true }),
            }),
          );

          // Property 2: count query uses the same isPublished: true filter
          expect(prismaMock.newsArticle.count).toHaveBeenCalledWith({
            where: expect.objectContaining({ isPublished: true }),
          });

          // Property 3: All returned articles have isPublished: true
          for (const article of result.data) {
            expect(article.isPublished).toBe(true);
          }

          // Property 4: No unpublished article leaks through
          const hasUnpublished = result.data.some((a: any) => a.isPublished === false);
          expect(hasUnpublished).toBe(false);
        },
      ),
      { numRuns: 100 },
    );
  });

  it('PublicBoardMembersService.findAll always passes isActive: true in Prisma where clause and all returned members are active', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.integer({ min: 0, max: 15 }),
        fc.integer({ min: 0, max: 15 }),
        async (activeCount, _inactiveCount) => {
          // Only active members should be returned by Prisma (service filters via where clause)
          const activeMembers = await fc.sample(activeBoardMemberArb, activeCount);

          prismaMock.boardMember.findMany.mockResolvedValue(activeMembers);

          const result = await boardMembersService.findAll();

          // Property 1: Prisma where clause MUST include isActive: true
          expect(prismaMock.boardMember.findMany).toHaveBeenCalledWith(
            expect.objectContaining({
              where: expect.objectContaining({ isActive: true }),
            }),
          );

          // Property 2: All returned members have isActive: true
          for (const member of result) {
            expect(member.isActive).toBe(true);
          }

          // Property 3: No inactive member leaks through
          const hasInactive = result.some((m: any) => m.isActive === false);
          expect(hasInactive).toBe(false);
        },
      ),
      { numRuns: 100 },
    );
  });
});
