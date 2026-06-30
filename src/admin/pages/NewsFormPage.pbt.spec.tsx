/**
 * Feature: admin-panel, Property 23: İstemci Tarafı Form Doğrulama
 *
 * For any haber formu verisi, başlık veya içerik alanı boşsa form gönderimi
 * engellenmeli ve ilgili hata mesajı gösterilmelidir.
 *
 * **Validates: Requirements 10.6**
 */
import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { validateNewsForm } from '../lib/newsValidation';

// --- Arbitraries ---

/** Generates strings that are effectively empty (blank / whitespace-only). */
const emptyStringArb: fc.Arbitrary<string> = fc
  .array(fc.constantFrom(' ', '\t', '\n', '\r'), { minLength: 0, maxLength: 10 })
  .map((chars) => chars.join(''));

/**
 * Generates non-empty strings that contain at least one visible character.
 * Excludes angle brackets to avoid accidental HTML-tag-like patterns.
 */
const nonEmptyStringArb: fc.Arbitrary<string> = fc
  .string({ minLength: 1, maxLength: 40 })
  .filter((s) => s.trim().length > 0)
  .map((s) => s.replace(/[<>]/g, '_'));

/**
 * Generates HTML-wrapped content that is effectively empty after stripping tags.
 * Simulates TipTap returning `<p></p>`, `<p>  </p>`, `<div><br></div>`, etc.
 */
const emptyHtmlContentArb: fc.Arbitrary<string> = fc
  .tuple(
    fc.constantFrom('p', 'div', 'span', 'h1', 'h2'),
    emptyStringArb,
  )
  .map(([tag, ws]) => `<${tag}>${ws}</${tag}>`);

/**
 * Generates content that has visible text, optionally wrapped in HTML tags.
 * The visible text itself never contains angle brackets.
 */
const nonEmptyContentArb: fc.Arbitrary<string> = fc
  .tuple(
    fc.constantFrom('', '<p>', '<div>'),
    nonEmptyStringArb,
    fc.constantFrom('', '</p>', '</div>'),
  )
  .map(([open, text, close]) => open + text + close);

// --- Tests ---

describe('Property 23: İstemci Tarafı Form Doğrulama', () => {
  it('should return title error when title is empty/whitespace', () => {
    fc.assert(
      fc.property(
        emptyStringArb,
        nonEmptyStringArb,
        nonEmptyContentArb,
        (title, excerpt, content) => {
          const errors = validateNewsForm(title, excerpt, content);
          expect(errors.title).toBe('Title is required.');
          expect(errors.excerpt).toBeUndefined();
          expect(errors.content).toBeUndefined();
        },
      ),
      { numRuns: 100 },
    );
  });

  it('should return excerpt error when excerpt is empty/whitespace', () => {
    fc.assert(
      fc.property(
        nonEmptyStringArb,
        emptyStringArb,
        nonEmptyContentArb,
        (title, excerpt, content) => {
          const errors = validateNewsForm(title, excerpt, content);
          expect(errors.title).toBeUndefined();
          expect(errors.excerpt).toBe('Excerpt is required.');
          expect(errors.content).toBeUndefined();
        },
      ),
      { numRuns: 100 },
    );
  });

  it('should return content error when content is empty or HTML-only', () => {
    fc.assert(
      fc.property(
        nonEmptyStringArb,
        nonEmptyStringArb,
        fc.oneof(emptyStringArb, emptyHtmlContentArb),
        (title, excerpt, content) => {
          const errors = validateNewsForm(title, excerpt, content);
          expect(errors.title).toBeUndefined();
          expect(errors.excerpt).toBeUndefined();
          expect(errors.content).toBe('Content is required.');
        },
      ),
      { numRuns: 100 },
    );
  });

  it('should return errors for all fields when all are empty', () => {
    fc.assert(
      fc.property(
        emptyStringArb,
        emptyStringArb,
        fc.oneof(emptyStringArb, emptyHtmlContentArb),
        (title, excerpt, content) => {
          const errors = validateNewsForm(title, excerpt, content);
          expect(errors.title).toBe('Title is required.');
          expect(errors.excerpt).toBe('Excerpt is required.');
          expect(errors.content).toBe('Content is required.');
          expect(Object.keys(errors).length).toBeGreaterThan(0);
        },
      ),
      { numRuns: 100 },
    );
  });

  it('should return no errors when all fields are valid', () => {
    fc.assert(
      fc.property(
        nonEmptyStringArb,
        nonEmptyStringArb,
        nonEmptyContentArb,
        (title, excerpt, content) => {
          const errors = validateNewsForm(title, excerpt, content);
          expect(Object.keys(errors)).toHaveLength(0);
        },
      ),
      { numRuns: 100 },
    );
  });
});
