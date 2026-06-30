import * as fc from 'fast-check';
import { Test, TestingModule } from '@nestjs/testing';

import { PrismaService } from '../../prisma/prisma.service';
import { PublicMembershipService } from './public-membership.service';
import { FileUploadService } from '../../common/services/file-upload.service';
import { CreateMembershipApplicationDto } from './dto/create-membership-application.dto';
import { IdentificationDocumentType, MembershipType } from '@prisma/client';

/**
 * Feature: admin-panel, Property 11: Üyelik Başvurusu Başlangıç Durumu
 * Validates: Requirements 6.1
 *
 * For any geçerli başvuru verisi, public endpoint üzerinden oluşturulan
 * başvurunun durumu her zaman `PENDING` olmalıdır.
 */

// --- Arbitraries ---

const membershipTypeArb = fc.constantFrom(
  MembershipType.FULL,
  MembershipType.UNDERGRADUATE,
  MembershipType.CORPORATE,
  MembershipType.HONORARY,
);

const nonEmptyStringArb = fc
  .string({ minLength: 1, maxLength: 100 })
  .filter((s) => s.trim().length > 0);

const emailArb = fc
  .tuple(
    fc.stringMatching(/^[a-z][a-z0-9]{0,9}$/),
    fc.stringMatching(/^[a-z][a-z0-9]{0,5}$/),
    fc.constantFrom('com', 'org', 'net', 'edu'),
  )
  .map(([local, domain, tld]) => `${local}@${domain}.${tld}`);

const identificationDocumentTypeArb = fc.constantFrom(
  IdentificationDocumentType.ID_CARD,
  IdentificationDocumentType.FOREIGN_RESIDENT_ID_CARD,
  IdentificationDocumentType.PASSPORT,
  IdentificationDocumentType.NATIONAL_ID,
);

const validApplicationArb = fc.record({
  fullName: nonEmptyStringArb,
  email: emailArb,
  institution: nonEmptyStringArb,
  membershipType: membershipTypeArb,
  identificationDocumentType: identificationDocumentTypeArb,
  identificationDocumentNumber: nonEmptyStringArb,
  address: nonEmptyStringArb,
  phoneNumber: nonEmptyStringArb,
  profession: nonEmptyStringArb,
  sourceOfFunds: nonEmptyStringArb,
  gdprConsent: fc.constant(true),
});

// --- Test Suite ---

describe('Property 11: Üyelik Başvurusu Başlangıç Durumu', () => {
  let service: PublicMembershipService;
  let prismaMock: {
    membershipApplication: {
      create: jest.Mock;
    };
  };

  beforeEach(async () => {
    prismaMock = {
      membershipApplication: {
        create: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PublicMembershipService,
        { provide: PrismaService, useValue: prismaMock },
        {
          provide: FileUploadService,
          useValue: { validateFiles: jest.fn(), uploadFiles: jest.fn() },
        },
      ],
    }).compile();

    service = module.get<PublicMembershipService>(PublicMembershipService);
  });

  it('should always create application with PENDING status regardless of input data', async () => {
    await fc.assert(
      fc.asyncProperty(validApplicationArb, async (applicationData) => {
        const createdRecord = {
          id: 'generated-uuid',
          fullName: applicationData.fullName,
          email: applicationData.email,
          institution: applicationData.institution,
          membershipType: applicationData.membershipType,
          status: 'PENDING',
          gdprConsent: applicationData.gdprConsent,
          reviewedById: null,
          reviewedAt: null,
          reviewNote: null,
          createdAt: new Date(),
          updatedAt: new Date(),
        };

        prismaMock.membershipApplication.create.mockResolvedValue(
          createdRecord,
        );

        const result = await service.create(applicationData);

        // Verify the service passes status: 'PENDING' to prisma.create
        const createCall =
          prismaMock.membershipApplication.create.mock.calls[
            prismaMock.membershipApplication.create.mock.calls.length - 1
          ];
        const dataPassedToPrisma = createCall[0].data;

        expect(dataPassedToPrisma.status).toBe('PENDING');

        // Verify the returned result also has PENDING status
        expect(result.status).toBe('PENDING');
      }),
      { numRuns: 100 },
    );
  });
});
