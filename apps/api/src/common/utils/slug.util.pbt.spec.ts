import * as fc from 'fast-check';
import { generateSlug } from './slug.util';

/**
 * Feature: admin-panel, Property 4: Slug Oluşturma Tutarlılığı
 * Validates: Requirements 2.8, 4.7, 5.7
 *
 * For any geçerli başlık stringi, generateSlug fonksiyonu yalnızca küçük harf
 * ASCII karakterleri, rakamlar ve tire içeren URL-dostu bir slug üretmelidir;
 * ve aynı başlık için her çağrıda aynı slug'ı döndürmelidir.
 */

const TURKISH_CHARS = 'çÇğĞıİöÖşŞüÜ';
const TURKISH_TO_ASCII: Record<string, string> = {
  ç: 'c', Ç: 'c', ğ: 'g', Ğ: 'g', ı: 'i', İ: 'i',
  ö: 'o', Ö: 'o', ş: 's', Ş: 's', ü: 'u', Ü: 'u',
};

// Generator: arbitrary strings that may include Turkish characters, ASCII, digits, spaces, specials
const titleArb = fc
  .array(
    fc.oneof(
      fc.string({ minLength: 1, maxLength: 1 }),
      fc.constantFrom(...TURKISH_CHARS.split('')),
      fc.constantFrom(' ', '-', '.', '!', '?', '@', '#'),
    ),
    { minLength: 0, maxLength: 200 },
  )
  .map((chars) => chars.join(''));

describe('Property 4: Slug Oluşturma Tutarlılığı', () => {
  it('should only contain lowercase ASCII letters, digits, and hyphens', () => {
    fc.assert(
      fc.property(titleArb, (title: string) => {
        const slug = generateSlug(title);
        expect(slug).toMatch(/^[a-z0-9-]*$/);
      }),
      { numRuns: 200 },
    );
  });

  it('should be deterministic — same input always produces same output', () => {
    fc.assert(
      fc.property(titleArb, (title: string) => {
        const first = generateSlug(title);
        const second = generateSlug(title);
        expect(first).toBe(second);
      }),
      { numRuns: 200 },
    );
  });

  it('should correctly convert Turkish characters to ASCII equivalents', () => {
    // Generator that always includes at least one Turkish character
    const turkishTitleArb = fc
      .tuple(
        fc.array(fc.constantFrom(...TURKISH_CHARS.split('')), { minLength: 1, maxLength: 10 }).map((a) => a.join('')),
        fc.array(
          fc.oneof(
            fc.constantFrom(...'abcdefghijklmnopqrstuvwxyz '.split('')),
            fc.constantFrom(...TURKISH_CHARS.split('')),
          ),
          { minLength: 0, maxLength: 50 },
        ).map((a) => a.join('')),
      )
      .map(([turkish, rest]: [string, string]) => turkish + rest);

    fc.assert(
      fc.property(turkishTitleArb, (title: string) => {
        const slug = generateSlug(title);

        // Slug must not contain any Turkish characters
        for (const ch of TURKISH_CHARS) {
          expect(slug).not.toContain(ch);
          expect(slug).not.toContain(ch.toLowerCase());
        }

        // Each Turkish char in the input should map to its ASCII equivalent in the output
        // (unless removed by other slug rules like trimming)
        for (const ch of title) {
          if (TURKISH_TO_ASCII[ch]) {
            // The ASCII equivalent must appear somewhere in the slug
            // (only if the slug is non-empty, which it will be since we have Turkish chars that map to letters)
            expect(slug).toContain(TURKISH_TO_ASCII[ch]);
          }
        }
      }),
      { numRuns: 200 },
    );
  });

  it('should never have leading or trailing hyphens', () => {
    fc.assert(
      fc.property(titleArb, (title: string) => {
        const slug = generateSlug(title);
        if (slug.length > 0) {
          expect(slug[0]).not.toBe('-');
          expect(slug[slug.length - 1]).not.toBe('-');
        }
      }),
      { numRuns: 200 },
    );
  });

  it('should never have consecutive hyphens', () => {
    fc.assert(
      fc.property(titleArb, (title: string) => {
        const slug = generateSlug(title);
        expect(slug).not.toContain('--');
      }),
      { numRuns: 200 },
    );
  });
});
