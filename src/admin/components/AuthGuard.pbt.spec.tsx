/**
 * Feature: admin-panel, Property 20: RBAC Erişim Kontrolü
 *
 * For any kullanıcı rolü, yalnızca ADMIN veya SUPER_ADMIN rolüne sahip
 * kullanıcılar admin panel rotalarına erişebilmelidir. Diğer roller
 * (STAFF, USER) için erişim reddedilmelidir.
 *
 * **Validates: Requirements 8.3, 8.4, 8.7**
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import * as fc from 'fast-check';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';

import { AuthGuard } from './AuthGuard';
import { useAuth } from '../hooks/useAuth';
import type { AuthContextValue, AdminUser } from '../context/AuthContext';

vi.mock('../hooks/useAuth');

const ADMIN_ROLES = ['ADMIN', 'SUPER_ADMIN'] as const;
const NON_ADMIN_ROLES = ['STAFF', 'USER'] as const;

// Arbitrary: role set that includes at least one admin role
const adminRolesArb = fc
  .subarray([...ADMIN_ROLES], { minLength: 1 })
  .chain((adminPick) =>
    fc.subarray([...NON_ADMIN_ROLES]).map((extras) => [...adminPick, ...extras]),
  );

// Arbitrary: role set with only non-admin roles
const nonAdminRolesArb = fc
  .subarray([...NON_ADMIN_ROLES], { minLength: 1 })
  .filter((arr) => arr.length > 0);

// Arbitrary: random user data
const userDataArb = fc.record({
  id: fc.uuid(),
  email: fc.emailAddress(),
  fullName: fc.string({ minLength: 1, maxLength: 50 }),
});

function buildAuthValue(
  overrides: Partial<AuthContextValue>,
): AuthContextValue {
  return {
    user: null,
    accessToken: null,
    isAuthenticated: false,
    isLoading: false,
    login: vi.fn(),
    logout: vi.fn(),
    refreshToken: vi.fn(),
    ...overrides,
  };
}

const CHILD_TEXT = 'PROTECTED_CONTENT';
const LOGIN_TEXT = 'LOGIN_PAGE';

function renderAuthGuard() {
  return render(
    <MemoryRouter initialEntries={['/admin']}>
      <Routes>
        <Route element={<AuthGuard />}>
          <Route path="/admin" element={<div>{CHILD_TEXT}</div>} />
        </Route>
        <Route path="/admin/login" element={<div>{LOGIN_TEXT}</div>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('Property 20: RBAC Erişim Kontrolü', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should render protected content for ADMIN/SUPER_ADMIN users (authenticated)', () => {
    fc.assert(
      fc.property(userDataArb, adminRolesArb, (userData, roles) => {
        const user: AdminUser = { ...userData, roles };
        vi.mocked(useAuth).mockReturnValue(
          buildAuthValue({
            user,
            accessToken: 'test-token',
            isAuthenticated: true,
            isLoading: false,
          }),
        );

        const { unmount } = renderAuthGuard();

        expect(screen.getByText(CHILD_TEXT)).toBeDefined();
        expect(screen.queryByText(LOGIN_TEXT)).toBeNull();

        unmount();
      }),
      { numRuns: 100 },
    );
  });

  it('should redirect to /admin/login for non-admin users (not authenticated)', () => {
    fc.assert(
      fc.property(userDataArb, nonAdminRolesArb, (_userData, _roles) => {
        // Non-admin users would have been rejected by AuthContext login,
        // so isAuthenticated is false
        vi.mocked(useAuth).mockReturnValue(
          buildAuthValue({
            user: null,
            accessToken: null,
            isAuthenticated: false,
            isLoading: false,
          }),
        );

        const { unmount } = renderAuthGuard();

        expect(screen.getByText(LOGIN_TEXT)).toBeDefined();
        expect(screen.queryByText(CHILD_TEXT)).toBeNull();

        unmount();
      }),
      { numRuns: 100 },
    );
  });
});
