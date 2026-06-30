/**
 * Feature: admin-panel, Property 26: API Yanıt Tip Dönüşümü
 *
 * For any public API yanıtı, dönen veri mevcut TypeScript tip tanımlarına
 * (`src/types/index.ts`) uygun şekilde dönüştürülebilmeli ve tüm zorunlu
 * alanlar mevcut olmalıdır.
 *
 * **Validates: Requirements 19.3**
 */
import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import type {
  ApiNewsArticle,
  ApiBoardMember,
  ApiProject,
  ApiGuideline,
} from './apiMappers';
import {
  mapNewsArticleSummary,
  mapNewsArticleFull,
  mapBoardMemberSummary,
  mapBoardMemberFull,
  mapProjectSummary,
  mapProjectFull,
  mapGuidelineSummary,
  mapGuidelineFull,
} from './apiMappers';

// --- Arbitraries ---

const uuidArb = fc.uuid();
// Build ISO date strings from integer timestamps to avoid Invalid Date issues
const isoDateArb = fc.integer({
  min: new Date('2000-01-01').getTime(),
  max: new Date('2030-12-31').getTime(),
}).map((ts) => new Date(ts).toISOString());
const nonEmptyStringArb = fc.string({ minLength: 1, maxLength: 200 });
const slugArb = fc.stringMatching(/^[a-z0-9-]{1,80}$/);
const apiStatusArb = fc.constantFrom('ACTIVE' as const, 'COMPLETED' as const, 'PLANNED' as const);

// Optional image path: null, undefined, absolute URL, relative path, or slash-prefixed
const optionalImagePathArb = fc.oneof(
  fc.constant(null),
  fc.constant(undefined),
  fc.stringMatching(/^https?:\/\/[a-z0-9./-]{1,60}$/),
  fc.stringMatching(/^\/[a-z0-9/_-]{1,60}$/),
  fc.uuid(), // uploaded file ID
);

const apiNewsArb: fc.Arbitrary<ApiNewsArticle> = fc.record({
  id: uuidArb,
  title: nonEmptyStringArb,
  slug: slugArb,
  excerpt: nonEmptyStringArb,
  content: nonEmptyStringArb,
  coverImagePath: optionalImagePathArb,
  isPublished: fc.boolean(),
  publishedAt: fc.option(isoDateArb, { nil: null }),
  authorId: uuidArb,
  createdAt: isoDateArb,
  updatedAt: isoDateArb,
});

const apiBoardMemberArb: fc.Arbitrary<ApiBoardMember> = fc.record({
  id: uuidArb,
  fullName: nonEmptyStringArb,
  title: nonEmptyStringArb,
  position: nonEmptyStringArb,
  slug: slugArb,
  shortCv: nonEmptyStringArb,
  photoPath: optionalImagePathArb,
  orcidId: fc.option(fc.stringMatching(/^\d{4}-\d{4}-\d{4}-\d{3}[\dX]$/), { nil: null }),
  displayOrder: fc.nat(100),
  isActive: fc.boolean(),
  createdAt: isoDateArb,
  updatedAt: isoDateArb,
});

const apiProjectArb: fc.Arbitrary<ApiProject> = fc.record({
  id: uuidArb,
  title: nonEmptyStringArb,
  slug: slugArb,
  description: nonEmptyStringArb,
  content: nonEmptyStringArb,
  status: apiStatusArb,
  coverImagePath: optionalImagePathArb,
  publishedAt: fc.option(isoDateArb, { nil: null }),
  createdAt: isoDateArb,
  updatedAt: isoDateArb,
});

const apiGuidelineArb: fc.Arbitrary<ApiGuideline> = fc.record({
  id: uuidArb,
  title: nonEmptyStringArb,
  slug: slugArb,
  content: nonEmptyStringArb,
  publishedAt: fc.option(isoDateArb, { nil: null }),
  createdAt: isoDateArb,
  updatedAt: isoDateArb,
  pdf: fc.constant(null),
});

// --- Tests ---

describe('Property 26: API Yanıt Tip Dönüşümü', () => {

  describe('NewsArticle mappers', () => {
    it('mapNewsArticleSummary produces all required fields', () => {
      fc.assert(
        fc.property(apiNewsArb, (api) => {
          const result = mapNewsArticleSummary(api);

          expect(typeof result.id).toBe('string');
          expect(result.id).toBe(api.id);
          expect(typeof result.title).toBe('string');
          expect(result.title).toBe(api.title);
          expect(typeof result.excerpt).toBe('string');
          expect(result.excerpt).toBe(api.excerpt);
          expect(typeof result.publishedAt).toBe('string');
          expect(result.publishedAt.length).toBeGreaterThan(0);
          expect(typeof result.slug).toBe('string');
          expect(result.slug).toBe(api.slug);
        }),
        { numRuns: 100 },
      );
    });

    it('mapNewsArticleFull produces all required fields including content', () => {
      fc.assert(
        fc.property(apiNewsArb, (api) => {
          const result = mapNewsArticleFull(api);

          // Summary fields
          expect(result.id).toBe(api.id);
          expect(result.title).toBe(api.title);
          expect(result.excerpt).toBe(api.excerpt);
          expect(typeof result.publishedAt).toBe('string');
          expect(result.slug).toBe(api.slug);

          // Full fields
          expect(typeof result.content).toBe('string');
          expect(result.content).toBe(api.content);

          // coverImage is optional — must be string or undefined, never null
          if (result.coverImage !== undefined) {
            expect(typeof result.coverImage).toBe('string');
            expect(result.coverImage!.length).toBeGreaterThan(0);
          }
        }),
        { numRuns: 100 },
      );
    });

    it('mapNewsArticleFull falls back to createdAt when publishedAt is null', () => {
      fc.assert(
        fc.property(apiNewsArb, (api) => {
          const withNullPublished = { ...api, publishedAt: null };
          const result = mapNewsArticleFull(withNullPublished);
          expect(result.publishedAt).toBe(api.createdAt);
        }),
        { numRuns: 100 },
      );
    });
  });

  describe('BoardMember mappers', () => {
    it('mapBoardMemberSummary produces all required fields', () => {
      fc.assert(
        fc.property(apiBoardMemberArb, (api) => {
          const result = mapBoardMemberSummary(api);

          expect(result.id).toBe(api.id);
          expect(typeof result.fullName).toBe('string');
          expect(result.fullName).toBe(api.fullName);
          expect(typeof result.title).toBe('string');
          expect(result.title).toBe(api.title);
          expect(typeof result.position).toBe('string');
          expect(result.position).toBe(api.position);
          expect(typeof result.photoUrl).toBe('string');
          expect(typeof result.slug).toBe('string');
          expect(result.slug).toBe(api.slug);
        }),
        { numRuns: 100 },
      );
    });

    it('mapBoardMemberFull produces all required fields including shortCv and orcidId', () => {
      fc.assert(
        fc.property(apiBoardMemberArb, (api) => {
          const result = mapBoardMemberFull(api);

          // Summary fields
          expect(result.id).toBe(api.id);
          expect(result.fullName).toBe(api.fullName);
          expect(result.title).toBe(api.title);
          expect(result.position).toBe(api.position);
          expect(typeof result.photoUrl).toBe('string');
          expect(result.slug).toBe(api.slug);

          // Full fields — both are required strings (never undefined)
          expect(typeof result.shortCv).toBe('string');
          expect(result.shortCv).toBe(api.shortCv);
          expect(typeof result.orcidId).toBe('string');
        }),
        { numRuns: 100 },
      );
    });
  });

  describe('Project mappers', () => {
    it('mapProjectSummary produces all required fields with lowercased status', () => {
      fc.assert(
        fc.property(apiProjectArb, (api) => {
          const result = mapProjectSummary(api);

          expect(result.id).toBe(api.id);
          expect(typeof result.title).toBe('string');
          expect(result.title).toBe(api.title);
          expect(typeof result.description).toBe('string');
          expect(result.description).toBe(api.description);
          expect(typeof result.slug).toBe('string');
          expect(result.slug).toBe(api.slug);

          // Status must be lowercased
          expect(typeof result.status).toBe('string');
          expect(['active', 'completed', 'planned']).toContain(result.status);
          expect(result.status).toBe(api.status.toLowerCase());
        }),
        { numRuns: 100 },
      );
    });

    it('mapProjectFull produces all required fields including content and publishedAt', () => {
      fc.assert(
        fc.property(apiProjectArb, (api) => {
          const result = mapProjectFull(api);

          // Summary fields
          expect(result.id).toBe(api.id);
          expect(result.title).toBe(api.title);
          expect(result.description).toBe(api.description);
          expect(['active', 'completed', 'planned']).toContain(result.status);
          expect(result.slug).toBe(api.slug);

          // Full fields
          expect(typeof result.content).toBe('string');
          expect(result.content).toBe(api.content);
          expect(typeof result.publishedAt).toBe('string');
          expect(result.publishedAt.length).toBeGreaterThan(0);
        }),
        { numRuns: 100 },
      );
    });

    it('mapProjectFull falls back to createdAt when publishedAt is null', () => {
      fc.assert(
        fc.property(apiProjectArb, (api) => {
          const withNullPublished = { ...api, publishedAt: null };
          const result = mapProjectFull(withNullPublished);
          expect(result.publishedAt).toBe(api.createdAt);
        }),
        { numRuns: 100 },
      );
    });
  });

  describe('Guideline mappers', () => {
    it('mapGuidelineSummary produces all required fields', () => {
      fc.assert(
        fc.property(apiGuidelineArb, (api) => {
          const result = mapGuidelineSummary(api);

          expect(result.id).toBe(api.id);
          expect(typeof result.title).toBe('string');
          expect(result.title).toBe(api.title);
          expect(typeof result.slug).toBe('string');
          expect(result.slug).toBe(api.slug);
        }),
        { numRuns: 100 },
      );
    });

    it('mapGuidelineFull produces all required fields including content and publishedAt', () => {
      fc.assert(
        fc.property(apiGuidelineArb, (api) => {
          const result = mapGuidelineFull(api);

          // Summary fields
          expect(result.id).toBe(api.id);
          expect(result.title).toBe(api.title);
          expect(result.slug).toBe(api.slug);

          // Full fields
          expect(typeof result.content).toBe('string');
          expect(result.content).toBe(api.content);
          expect(typeof result.publishedAt).toBe('string');
          expect(result.publishedAt.length).toBeGreaterThan(0);
        }),
        { numRuns: 100 },
      );
    });

    it('mapGuidelineFull falls back to createdAt when publishedAt is null', () => {
      fc.assert(
        fc.property(apiGuidelineArb, (api) => {
          const withNullPublished = { ...api, publishedAt: null };
          const result = mapGuidelineFull(withNullPublished);
          expect(result.publishedAt).toBe(api.createdAt);
        }),
        { numRuns: 100 },
      );
    });
  });

  describe('Image URL construction', () => {
    it('buildImageUrl handles all path variants correctly via mappers', () => {
      fc.assert(
        fc.property(apiBoardMemberArb, (api) => {
          const result = mapBoardMemberSummary(api);

          if (!api.photoPath) {
            // null/undefined → empty string
            expect(result.photoUrl).toBe('');
          } else if (api.photoPath.startsWith('http')) {
            // Full URL passed through
            expect(result.photoUrl).toBe(api.photoPath);
          } else if (api.photoPath.startsWith('/')) {
            // Absolute path passed through
            expect(result.photoUrl).toBe(api.photoPath);
          } else {
            // Uploaded file ID → constructed URL
            expect(result.photoUrl).toContain('/api/files/');
            expect(result.photoUrl).toContain(api.photoPath);
          }
        }),
        { numRuns: 100 },
      );
    });
  });
});
