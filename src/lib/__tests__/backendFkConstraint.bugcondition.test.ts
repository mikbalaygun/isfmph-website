/**
 * Bug Condition Exploration Test — Backend FK Constraint
 *
 * Validates: Requirements 1.3
 *
 * Bug condition: The SYSTEM_UPLOAD_USER_ID (00000000-0000-0000-0000-000000000000)
 * used in public-membership.service.ts for anonymous file uploads does not exist
 * in the users table. The UploadedFile.uploadedById field has a FK constraint to
 * User.id, so creating an UploadedFile record with this UUID will fail.
 *
 * isBugCondition: hasFiles AND NOT EXISTS(User WHERE id == SYSTEM_UPLOAD_USER_ID)
 *
 * This test verifies the bug by reading the seed file content (imported as raw text)
 * and checking whether SYSTEM_UPLOAD_USER_ID is seeded.
 *
 * EXPECTED: These tests FAIL on unfixed code — failure confirms the bug exists.
 */
import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import seedContent from '../../../apps/api/prisma/seed.ts?raw';

const SYSTEM_UPLOAD_USER_ID = '00000000-0000-0000-0000-000000000000';

// --- Arbitraries ---

const mimeTypeArb = fc.constantFrom(
  'application/pdf',
  'image/jpeg',
  'image/png',
  'application/msword',
);

const fileNameArb = fc.tuple(
  fc.stringMatching(/^[a-z0-9]{1,15}$/),
  fc.constantFrom('.pdf', '.jpg', '.png', '.doc'),
).map(([name, ext]) => `${name}${ext}`);

const fileSizeArb = fc.integer({ min: 1, max: 5 * 1024 * 1024 });

/** Arbitrary for a simulated uploaded file metadata */
const uploadedFileArb = fc.tuple(fileNameArb, fileSizeArb, mimeTypeArb).map(
  ([originalName, sizeBytes, mimeType]) => ({
    originalName,
    sizeBytes,
    mimeType,
    entityType: 'MEMBERSHIP_APPLICATION' as const,
    entityId: crypto.randomUUID(),
    uploadedById: SYSTEM_UPLOAD_USER_ID,
  }),
);

const uploadedFileListArb = fc.array(uploadedFileArb, { minLength: 1, maxLength: 5 });

// --- Tests ---

describe('Bug Condition Exploration: Backend FK constraint on SYSTEM_UPLOAD_USER_ID', () => {
  /**
   * **Validates: Requirements 1.3**
   *
   * Property: The seed file SHOULD create a user record with SYSTEM_UPLOAD_USER_ID
   * so that UploadedFile records can reference it via the FK constraint.
   *
   * In unfixed code: The seed file only creates roles and a super admin user.
   * SYSTEM_UPLOAD_USER_ID is never seeded → FK constraint violation when uploading files.
   * This test is EXPECTED TO FAIL on unfixed code.
   */
  it('should have SYSTEM_UPLOAD_USER_ID seeded in the database seed file (property-based)', async () => {
    await fc.assert(
      fc.asyncProperty(uploadedFileListArb, async (fileRecords) => {
        // The seed file should contain a user upsert/create with SYSTEM_UPLOAD_USER_ID
        const containsSystemUserId = seedContent.includes(SYSTEM_UPLOAD_USER_ID);
        const containsUserUpsertForSystemId =
          containsSystemUserId &&
          (seedContent.includes('user.upsert') || seedContent.includes('user.create'));

        // For each file record that would be created with SYSTEM_UPLOAD_USER_ID,
        // the seed must ensure this user exists
        for (const record of fileRecords) {
          expect(record.uploadedById).toBe(SYSTEM_UPLOAD_USER_ID);
        }

        // This assertion will FAIL on unfixed code because the seed doesn't
        // create a user with SYSTEM_UPLOAD_USER_ID
        expect(containsSystemUserId).toBe(true);
        expect(containsUserUpsertForSystemId).toBe(true);
      }),
      { numRuns: 10, verbose: 2 },
    );
  });

  /**
   * **Validates: Requirements 1.3**
   *
   * Concrete example: Simulates what happens when the service tries to create
   * an UploadedFile record with SYSTEM_UPLOAD_USER_ID that doesn't exist.
   *
   * This models the FK constraint violation at the application level.
   */
  it('should not fail with FK constraint when creating UploadedFile with SYSTEM_UPLOAD_USER_ID', () => {
    // Extract user IDs that would be created by the seed
    // In unfixed code: only the super admin (auto-generated UUID) is created
    const systemUserSeeded = seedContent.includes(SYSTEM_UPLOAD_USER_ID);

    // Simulate FK check: does the user exist?
    // This models: NOT EXISTS(User WHERE id == SYSTEM_UPLOAD_USER_ID)
    const userExists = systemUserSeeded;

    // In unfixed code, this will be false → FK constraint would fail
    // The test expects the user to exist (which it doesn't in unfixed code)
    expect(userExists).toBe(true);
  });
});
