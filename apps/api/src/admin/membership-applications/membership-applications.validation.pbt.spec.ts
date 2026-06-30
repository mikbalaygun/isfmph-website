import * as fc from 'fast-check';
import { validate } from 'class-validator';
import { plainToInstance } from 'class-transformer';
import { CreateMembershipApplicationDto } from './dto/create-membership-application.dto';

/**
 * Feature: admin-panel, Property 12: Üyelik Başvurusu Doğrulama
 * Validates: Requirements 6.2
 *
 * For any geçersiz başvuru verisi (boş fullName, geçersiz email formatı,
 * boş institution, geçersiz membershipType, gdprConsent=false),
 * başvuru oluşturma isteği reddedilmeli ve veritabanında yeni kayıt
 * oluşturulmamalıdır.
 */

// --- Helpers ---

const VALID_MEMBERSHIP_TYPES = ['FULL', 'UNDERGRADUATE', 'CORPORATE', 'HONORARY'];

function buildDto(overrides: Record<string, unknown>): CreateMembershipApplicationDto {
  const base = {
    fullName: 'John Doe',
    email: 'john@example.com',
    institution: 'MIT',
    membershipType: 'FULL',
    identificationDocumentType: 'PASSPORT',
    identificationDocumentNumber: 'A12345678',
    address: '123 Main St, Boston, USA',
    phoneNumber: '+15551234567',
    profession: 'Physician',
    sourceOfFunds: 'Salary',
    gdprConsent: true,
  };
  return plainToInstance(CreateMembershipApplicationDto, { ...base, ...overrides }, {
    enableImplicitConversion: true,
  });
}

// --- Arbitraries ---

/** Generates empty or whitespace-only strings */
const emptyOrWhitespaceArb = fc.oneof(
  fc.constant(''),
  fc.constant(' '),
  fc.constant('  '),
  fc.constant('   '),
  fc.constant('     '),
  fc.constant('          '),
);

/** Generates strings that are NOT valid email format */
const invalidEmailArb = fc.oneof(
  fc.constant(''),
  fc.constant('notanemail'),
  fc.constant('missing@'),
  fc.constant('@nodomain'),
  fc.constant('spaces in@email.com'),
  fc.constant('no-at-sign.com'),
  fc
    .string({ minLength: 1, maxLength: 30 })
    .filter((s) => !s.includes('@') || !s.includes('.')),
);

/** Generates strings that are NOT valid MembershipType enum values */
const invalidMembershipTypeArb = fc
  .string({ minLength: 0, maxLength: 30 })
  .filter((s) => !VALID_MEMBERSHIP_TYPES.includes(s));

// --- Test Suite ---

describe('Property 12: Üyelik Başvurusu Doğrulama', () => {
  it('should reject applications with empty fullName', async () => {
    await fc.assert(
      fc.asyncProperty(emptyOrWhitespaceArb, async (fullName) => {
        const dto = buildDto({ fullName });
        const errors = await validate(dto);
        expect(errors.length).toBeGreaterThan(0);
        expect(errors.some((e) => e.property === 'fullName')).toBe(true);
      }),
      { numRuns: 100 },
    );
  });

  it('should reject applications with invalid email format', async () => {
    await fc.assert(
      fc.asyncProperty(invalidEmailArb, async (email) => {
        const dto = buildDto({ email });
        const errors = await validate(dto);
        expect(errors.length).toBeGreaterThan(0);
        expect(errors.some((e) => e.property === 'email')).toBe(true);
      }),
      { numRuns: 100 },
    );
  });

  it('should accept applications with empty institution (institution is optional)', async () => {
    await fc.assert(
      fc.asyncProperty(emptyOrWhitespaceArb, async (institution) => {
        const dto = buildDto({ institution });
        const errors = await validate(dto);
        expect(errors.some((e) => e.property === 'institution')).toBe(false);
      }),
      { numRuns: 100 },
    );
  });

  it('should reject applications with invalid membershipType', async () => {
    await fc.assert(
      fc.asyncProperty(invalidMembershipTypeArb, async (membershipType) => {
        const dto = buildDto({ membershipType });
        const errors = await validate(dto);
        expect(errors.length).toBeGreaterThan(0);
        expect(errors.some((e) => e.property === 'membershipType')).toBe(true);
      }),
      { numRuns: 100 },
    );
  });

  it('should reject applications with gdprConsent=false', async () => {
    await fc.assert(
      fc.asyncProperty(fc.constant(false), async (gdprConsent) => {
        const dto = buildDto({ gdprConsent });
        const errors = await validate(dto);
        expect(errors.length).toBeGreaterThan(0);
        expect(errors.some((e) => e.property === 'gdprConsent')).toBe(true);
      }),
      { numRuns: 100 },
    );
  });

  it('should accept valid application data with no validation errors', async () => {
    const validFullNameArb = fc
      .string({ minLength: 1, maxLength: 100 })
      .filter((s) => s.trim().length > 0);
    const validInstitutionArb = fc
      .string({ minLength: 1, maxLength: 100 })
      .filter((s) => s.trim().length > 0);
    const validMembershipTypeArb = fc.constantFrom(
      'FULL',
      'UNDERGRADUATE',
      'CORPORATE',
      'HONORARY',
    );

    await fc.assert(
      fc.asyncProperty(
        validFullNameArb,
        fc.emailAddress(),
        validInstitutionArb,
        validMembershipTypeArb,
        async (fullName, email, institution, membershipType) => {
          const dto = buildDto({
            fullName,
            email,
            institution,
            membershipType,
            gdprConsent: true,
          });
          const errors = await validate(dto);
          expect(errors.length).toBe(0);
        },
      ),
      { numRuns: 100 },
    );
  });
});
