import { renderHook, act, waitFor } from '@testing-library/react';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import type { ReactNode } from 'react';

import { AuthProvider, ApiError } from './AuthContext';
import { useAuth } from '../hooks/useAuth';

// --- Test helpers ---

const API_BASE = 'http://localhost:3000';

const mockAdminUser = {
  id: 'user-1',
  email: 'admin@test.com',
  fullName: 'Admin User',
  isActive: true,
  roles: ['ADMIN'],
  createdAt: '2024-01-01T00:00:00Z',
};

const mockTokens = {
  accessToken: 'access-token-123',
  refreshToken: 'refresh-token-456',
};

function wrapper({ children }: { children: ReactNode }) {
  return <AuthProvider>{children}</AuthProvider>;
}

const fetchMock = vi.fn();

function mockFetchResponses(responses: Array<{ ok: boolean; data?: unknown; status?: number }>) {
  for (const resp of responses) {
    fetchMock.mockResolvedValueOnce({
      ok: resp.ok,
      status: resp.status ?? (resp.ok ? 200 : 400),
      json: () =>
        Promise.resolve(
          resp.ok ? { success: true, data: resp.data } : { message: 'Error' },
        ),
    });
  }
}

beforeEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
});

describe('AuthContext', () => {
  describe('initial state', () => {
    it('starts unauthenticated when no tokens in localStorage', async () => {
      const { result } = renderHook(() => useAuth(), { wrapper });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(result.current.isAuthenticated).toBe(false);
      expect(result.current.user).toBeNull();
      expect(result.current.accessToken).toBeNull();
    });

    it('restores session from localStorage on mount', async () => {
      localStorage.setItem('admin_access_token', mockTokens.accessToken);
      localStorage.setItem('admin_refresh_token', mockTokens.refreshToken);

      mockFetchResponses([{ ok: true, data: mockAdminUser }]);

      const { result } = renderHook(() => useAuth(), { wrapper });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(result.current.isAuthenticated).toBe(true);
      expect(result.current.user).toEqual({
        id: mockAdminUser.id,
        email: mockAdminUser.email,
        fullName: mockAdminUser.fullName,
        roles: mockAdminUser.roles,
      });

      expect(fetchMock).toHaveBeenCalledWith(
        `${API_BASE}/auth/me`,
        expect.objectContaining({
          headers: expect.objectContaining({
            Authorization: `Bearer ${mockTokens.accessToken}`,
          }),
        }),
      );
    });

    it('clears tokens if session restore fails', async () => {
      localStorage.setItem('admin_access_token', 'expired-token');
      localStorage.setItem('admin_refresh_token', 'old-refresh');

      mockFetchResponses([{ ok: false, status: 401 }]);

      const { result } = renderHook(() => useAuth(), { wrapper });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(result.current.isAuthenticated).toBe(false);
      expect(localStorage.getItem('admin_access_token')).toBeNull();
      expect(localStorage.getItem('admin_refresh_token')).toBeNull();
    });
  });

  describe('login', () => {
    it('authenticates with valid admin credentials', async () => {
      mockFetchResponses([
        { ok: true, data: mockTokens },   // POST /auth/login
        { ok: true, data: mockAdminUser }, // GET /auth/me
      ]);

      const { result } = renderHook(() => useAuth(), { wrapper });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      await act(async () => {
        await result.current.login('admin@test.com', 'password123');
      });

      expect(result.current.isAuthenticated).toBe(true);
      expect(result.current.user?.email).toBe('admin@test.com');
      expect(localStorage.getItem('admin_access_token')).toBe(mockTokens.accessToken);
      expect(localStorage.getItem('admin_refresh_token')).toBe(mockTokens.refreshToken);
    });

    it('rejects users without ADMIN or SUPER_ADMIN role', async () => {
      const staffUser = { ...mockAdminUser, roles: ['STAFF'] };

      mockFetchResponses([
        { ok: true, data: mockTokens },
        { ok: true, data: staffUser },
      ]);

      const { result } = renderHook(() => useAuth(), { wrapper });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      await expect(
        act(async () => {
          await result.current.login('staff@test.com', 'password123');
        }),
      ).rejects.toThrow('Unauthorized access');

      expect(result.current.isAuthenticated).toBe(false);
      expect(localStorage.getItem('admin_access_token')).toBeNull();
    });

    it('allows SUPER_ADMIN role', async () => {
      const superAdminUser = { ...mockAdminUser, roles: ['SUPER_ADMIN'] };

      mockFetchResponses([
        { ok: true, data: mockTokens },
        { ok: true, data: superAdminUser },
      ]);

      const { result } = renderHook(() => useAuth(), { wrapper });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      await act(async () => {
        await result.current.login('superadmin@test.com', 'password123');
      });

      expect(result.current.isAuthenticated).toBe(true);
      expect(result.current.user?.roles).toContain('SUPER_ADMIN');
    });

    it('throws on invalid credentials', async () => {
      mockFetchResponses([{ ok: false, status: 401 }]);

      const { result } = renderHook(() => useAuth(), { wrapper });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      await expect(
        act(async () => {
          await result.current.login('wrong@test.com', 'wrong');
        }),
      ).rejects.toThrow(ApiError);

      expect(result.current.isAuthenticated).toBe(false);
    });
  });

  describe('logout', () => {
    it('clears session and calls server logout', async () => {
      localStorage.setItem('admin_access_token', mockTokens.accessToken);
      localStorage.setItem('admin_refresh_token', mockTokens.refreshToken);

      mockFetchResponses([{ ok: true, data: mockAdminUser }]);

      const { result } = renderHook(() => useAuth(), { wrapper });

      await waitFor(() => {
        expect(result.current.isAuthenticated).toBe(true);
      });

      mockFetchResponses([{ ok: true, data: { message: 'Logged out' } }]);

      await act(async () => {
        await result.current.logout();
      });

      expect(result.current.isAuthenticated).toBe(false);
      expect(result.current.user).toBeNull();
      expect(localStorage.getItem('admin_access_token')).toBeNull();
      expect(localStorage.getItem('admin_refresh_token')).toBeNull();
    });

    it('clears client state even if server logout fails', async () => {
      localStorage.setItem('admin_access_token', mockTokens.accessToken);
      localStorage.setItem('admin_refresh_token', mockTokens.refreshToken);

      mockFetchResponses([{ ok: true, data: mockAdminUser }]);

      const { result } = renderHook(() => useAuth(), { wrapper });

      await waitFor(() => {
        expect(result.current.isAuthenticated).toBe(true);
      });

      mockFetchResponses([{ ok: false, status: 500 }]);

      await act(async () => {
        await result.current.logout();
      });

      expect(result.current.isAuthenticated).toBe(false);
      expect(localStorage.getItem('admin_access_token')).toBeNull();
    });
  });

  describe('refreshToken', () => {
    it('refreshes tokens and updates state', async () => {
      localStorage.setItem('admin_access_token', mockTokens.accessToken);
      localStorage.setItem('admin_refresh_token', mockTokens.refreshToken);

      mockFetchResponses([{ ok: true, data: mockAdminUser }]);

      const { result } = renderHook(() => useAuth(), { wrapper });

      await waitFor(() => {
        expect(result.current.isAuthenticated).toBe(true);
      });

      const newTokens = {
        accessToken: 'new-access-token',
        refreshToken: 'new-refresh-token',
      };

      mockFetchResponses([{ ok: true, data: newTokens }]);

      let newAccessToken: string | null = null;
      await act(async () => {
        newAccessToken = await result.current.refreshToken();
      });

      expect(newAccessToken).toBe('new-access-token');
      expect(localStorage.getItem('admin_access_token')).toBe('new-access-token');
      expect(localStorage.getItem('admin_refresh_token')).toBe('new-refresh-token');
    });

    it('logs out when refresh fails', async () => {
      localStorage.setItem('admin_access_token', mockTokens.accessToken);
      localStorage.setItem('admin_refresh_token', mockTokens.refreshToken);

      mockFetchResponses([{ ok: true, data: mockAdminUser }]);

      const { result } = renderHook(() => useAuth(), { wrapper });

      await waitFor(() => {
        expect(result.current.isAuthenticated).toBe(true);
      });

      mockFetchResponses([{ ok: false, status: 401 }]);

      let newAccessToken: string | null = null;
      await act(async () => {
        newAccessToken = await result.current.refreshToken();
      });

      expect(newAccessToken).toBeNull();
      expect(result.current.isAuthenticated).toBe(false);
      expect(localStorage.getItem('admin_access_token')).toBeNull();
    });

    it('returns null when no refresh token in storage', async () => {
      const { result } = renderHook(() => useAuth(), { wrapper });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      let newAccessToken: string | null = 'not-null';
      await act(async () => {
        newAccessToken = await result.current.refreshToken();
      });

      expect(newAccessToken).toBeNull();
    });
  });
});

describe('useAuth', () => {
  it('throws when used outside AuthProvider', () => {
    expect(() => {
      renderHook(() => useAuth());
    }).toThrow('useAuth must be used within an AuthProvider');
  });
});
