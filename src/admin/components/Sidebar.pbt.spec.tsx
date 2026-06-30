/**
 * Feature: admin-panel, Property 25: Sidebar Rol Bazlı Görünürlük
 *
 * For any SUPER_ADMIN olmayan kullanıcı, admin panel sidebar'ında
 * "Roller" menü öğesi görünmemelidir.
 *
 * **Validates: Requirements 17.6**
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import * as fc from 'fast-check';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

import { Sidebar } from './Sidebar';
import { useAuth } from '../hooks/useAuth';
import type { AuthContextValue, AdminUser } from '../context/AuthContext';

vi.mock('../hooks/useAuth');

const NON_SUPER_ADMIN_ROLES = ['ADMIN', 'STAFF', 'USER'] as const;

// Arbitrary: non-empty subset of non-SUPER_ADMIN roles
const nonSuperAdminRolesArb = fc
  .subarray([...NON_SUPER_ADMIN_ROLES], { minLength: 1 })
  .filter((arr) => arr.length > 0);

// Arbitrary: role set that always includes SUPER_ADMIN (plus optional others)
const superAdminRolesArb = fc
  .subarray([...NON_SUPER_ADMIN_ROLES])
  .map((extras) => ['SUPER_ADMIN', ...extras]);

// Arbitrary: simple user data
const userDataArb = fc.record({
  id: fc.uuid(),
  email: fc.emailAddress(),
  fullName: fc.string({ minLength: 1, maxLength: 50 }),
});

function buildAuthValue(user: AdminUser): AuthContextValue {
  return {
    user,
    isAuthenticated: true,
    isLoading: false,
    accessToken: 'test-token',
    login: vi.fn(),
    logout: vi.fn(),
    refreshToken: vi.fn(),
  };
}

function renderSidebar() {
  return render(
    <MemoryRouter>
      <Sidebar open={true} onClose={vi.fn()} />
    </MemoryRouter>,
  );
}

describe('Property 25: Sidebar Rol Bazlı Görünürlük', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should NOT show "Roller" menu item for non-SUPER_ADMIN users', () => {
    fc.assert(
      fc.property(
        userDataArb,
        nonSuperAdminRolesArb,
        (userData, roles) => {
          const user: AdminUser = { ...userData, roles };
          vi.mocked(useAuth).mockReturnValue(buildAuthValue(user));

          const { unmount } = renderSidebar();

          const rollerLink = screen.queryByText('Roller');
          expect(rollerLink).toBeNull();

          unmount();
        },
      ),
      { numRuns: 100 },
    );
  });

  it('should show "Roller" menu item for SUPER_ADMIN users', () => {
    fc.assert(
      fc.property(
        userDataArb,
        superAdminRolesArb,
        (userData, roles) => {
          const user: AdminUser = { ...userData, roles };
          vi.mocked(useAuth).mockReturnValue(buildAuthValue(user));

          const { unmount } = renderSidebar();

          const rollerLink = screen.getByText('Roller');
          expect(rollerLink).toBeDefined();

          unmount();
        },
      ),
      { numRuns: 100 },
    );
  });
});
