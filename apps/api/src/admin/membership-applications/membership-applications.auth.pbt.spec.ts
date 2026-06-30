import * as fc from 'fast-check';
import { ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { GUARDS_METADATA } from '@nestjs/common/constants';
import { ROLES_KEY } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { AdminMembershipApplicationsController } from './membership-applications.controller';

/**
 * Feature: membership-application-file-uploads, Property 12: Authorization enforcement
 * Validates: Requirements 4.1, 4.4
 *
 * For any file download request, if the requester lacks proper authorization
 * (not authenticated or not an admin/reviewer), the system should return an
 * authentication/authorization error and deny access.
 */

// --- Roles that are NOT authorized for file downloads ---
const unauthorizedRoles = [
  'USER',
  'MEMBER',
  'GUEST',
  'EDITOR',
  'MODERATOR',
  'SUPPORT',
  'VIEWER',
  'MANAGER',
  'OPERATOR',
  'ANALYST',
];

const unauthorizedRoleArb = fc.constantFrom(...unauthorizedRoles);

/** Generates a non-empty array of unauthorized roles */
const unauthorizedRoleSetArb = fc
  .uniqueArray(unauthorizedRoleArb, { minLength: 1, maxLength: 4 })
  .filter((arr) => arr.length > 0);

/** Generates a role string that is never ADMIN, REVIEWER, or SUPER_ADMIN */
const randomNonPrivilegedRoleArb = fc
  .stringMatching(/^[A-Z_]{2,20}$/)
  .filter(
    (r) =>
      r !== 'ADMIN' &&
      r !== 'REVIEWER' &&
      r !== 'SUPER_ADMIN' &&
      r.length >= 2,
  );

// --- Helpers ---

function createMockExecutionContext(user: any) {
  const request = { user };
  return {
    switchToHttp: () => ({
      getRequest: () => request,
    }),
    getHandler: () => AdminMembershipApplicationsController.prototype.downloadFile,
    getClass: () => AdminMembershipApplicationsController,
  } as any;
}

// --- Test Suite ---

describe('Property 12: Authorization enforcement', () => {
  let rolesGuard: RolesGuard;
  let reflector: Reflector;

  beforeEach(() => {
    reflector = new Reflector();
    rolesGuard = new RolesGuard(reflector);
  });

  /**
   * Validates: Requirements 4.1, 4.4
   * Verify that JwtAuthGuard and RolesGuard are applied to the controller
   */
  it('should have JwtAuthGuard and RolesGuard applied to the controller class', () => {
    const guards = Reflect.getMetadata(
      GUARDS_METADATA,
      AdminMembershipApplicationsController,
    );

    expect(guards).toBeDefined();
    expect(guards.length).toBeGreaterThanOrEqual(2);

    const guardClasses = guards.map((g: any) => (typeof g === 'function' ? g : g.constructor));
    expect(guardClasses).toContain(JwtAuthGuard);
    expect(guardClasses).toContain(RolesGuard);
  });

  /**
   * Validates: Requirements 4.1, 4.4
   * Verify that the downloadFile endpoint specifies ADMIN and REVIEWER roles
   */
  it('should have ADMIN and REVIEWER roles on the downloadFile endpoint', () => {
    const methodRoles = Reflect.getMetadata(
      ROLES_KEY,
      AdminMembershipApplicationsController.prototype.downloadFile,
    );

    expect(methodRoles).toBeDefined();
    expect(methodRoles).toContain('ADMIN');
    expect(methodRoles).toContain('REVIEWER');
  });

  /**
   * Validates: Requirements 4.1, 4.4
   * Property: For any user without ADMIN or REVIEWER role, the RolesGuard
   * should deny access by throwing ForbiddenException.
   */
  it('should deny access for any user with only non-admin/non-reviewer roles', async () => {
    await fc.assert(
      fc.asyncProperty(unauthorizedRoleSetArb, async (roles) => {
        const user = { userId: 'user-123', email: 'user@test.com', roles };
        const context = createMockExecutionContext(user);

        expect(() => rolesGuard.canActivate(context)).toThrow(
          ForbiddenException,
        );
      }),
      { numRuns: 100 },
    );
  });

  /**
   * Validates: Requirements 4.4
   * Property: For any randomly generated non-privileged role, the RolesGuard
   * should deny access.
   */
  it('should deny access for any randomly generated non-privileged role', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.uniqueArray(randomNonPrivilegedRoleArb, { minLength: 1, maxLength: 3 }),
        async (roles) => {
          const user = { userId: 'user-456', email: 'random@test.com', roles };
          const context = createMockExecutionContext(user);

          expect(() => rolesGuard.canActivate(context)).toThrow(
            ForbiddenException,
          );
        },
      ),
      { numRuns: 100 },
    );
  });

  /**
   * Validates: Requirements 4.4
   * Property: For any request without an authenticated user, the RolesGuard
   * should throw UnauthorizedException.
   */
  it('should throw UnauthorizedException when user is not authenticated', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.constantFrom(null, undefined),
        async (user) => {
          const context = createMockExecutionContext(user);

          expect(() => rolesGuard.canActivate(context)).toThrow(
            UnauthorizedException,
          );
        },
      ),
      { numRuns: 100 },
    );
  });

  /**
   * Validates: Requirements 4.1
   * Verify that ADMIN and REVIEWER users ARE allowed access (sanity check).
   */
  it('should allow access for ADMIN or REVIEWER roles', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.constantFrom('ADMIN', 'REVIEWER'),
        async (role) => {
          const user = { userId: 'admin-1', email: 'admin@test.com', roles: [role] };
          const context = createMockExecutionContext(user);

          const result = rolesGuard.canActivate(context);
          expect(result).toBe(true);
        },
      ),
      { numRuns: 100 },
    );
  });
});
