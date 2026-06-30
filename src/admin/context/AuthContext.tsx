import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useReducer,
  type ReactNode,
} from 'react';

const API_BASE_URL =
  import.meta.env.VITE_API_URL ?? 'http://localhost:3000';

const STORAGE_KEYS = {
  accessToken: 'admin_access_token',
  refreshToken: 'admin_refresh_token',
} as const;

const ADMIN_ROLES = ['ADMIN', 'SUPER_ADMIN'] as const;

// --- Types ---

export interface AdminUser {
  id: string;
  email: string;
  fullName: string;
  roles: string[];
}

export interface AuthState {
  user: AdminUser | null;
  accessToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}

export interface AuthContextValue extends AuthState {
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshToken: () => Promise<string | null>;
}

// --- Reducer ---

type AuthAction =
  | { type: 'AUTH_START' }
  | { type: 'AUTH_SUCCESS'; payload: { user: AdminUser; accessToken: string } }
  | { type: 'AUTH_FAILURE' }
  | { type: 'TOKEN_REFRESHED'; payload: { accessToken: string } }
  | { type: 'LOGOUT' };

const initialState: AuthState = {
  user: null,
  accessToken: null,
  isAuthenticated: false,
  isLoading: true,
};

function authReducer(state: AuthState, action: AuthAction): AuthState {
  switch (action.type) {
    case 'AUTH_START':
      return { ...state, isLoading: true };
    case 'AUTH_SUCCESS':
      return {
        user: action.payload.user,
        accessToken: action.payload.accessToken,
        isAuthenticated: true,
        isLoading: false,
      };
    case 'AUTH_FAILURE':
      return { ...initialState, isLoading: false };
    case 'TOKEN_REFRESHED':
      return { ...state, accessToken: action.payload.accessToken };
    case 'LOGOUT':
      return { ...initialState, isLoading: false };
    default:
      return state;
  }
}

// --- Helpers ---

function hasAdminRole(roles: string[]): boolean {
  return roles.some((role) =>
    (ADMIN_ROLES as readonly string[]).includes(role),
  );
}

function clearStoredTokens(): void {
  localStorage.removeItem(STORAGE_KEYS.accessToken);
  localStorage.removeItem(STORAGE_KEYS.refreshToken);
}

async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 30_000);

  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
    });

    if (!response.ok) {
      const body = await response.json().catch(() => ({}));
      throw new ApiError(
        (body as Record<string, unknown>).message as string ??
          `Request failed with status ${response.status}`,
        response.status,
      );
    }

    const json = (await response.json()) as Record<string, unknown>;
    // Backend wraps responses in { success, data, meta }
    return (json.data ?? json) as T;
  } finally {
    clearTimeout(timeoutId);
  }
}

export class ApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

// --- Context ---

export const AuthContext = createContext<AuthContextValue | null>(null);

// --- Provider ---

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(authReducer, initialState);

  const fetchCurrentUser = useCallback(
    async (token: string): Promise<AdminUser> => {
      const data = await apiFetch<{
        id: string;
        email: string;
        fullName: string;
        roles: string[];
      }>('/auth/me', {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!hasAdminRole(data.roles)) {
        throw new Error(
          'Unauthorized access: only users with ADMIN or SUPER_ADMIN roles can sign in.',
        );
      }

      return {
        id: data.id,
        email: data.email,
        fullName: data.fullName,
        roles: data.roles,
      };
    },
    [],
  );

  // Restore session on mount
  useEffect(() => {
    const storedAccessToken = localStorage.getItem(STORAGE_KEYS.accessToken);
    if (!storedAccessToken) {
      dispatch({ type: 'AUTH_FAILURE' });
      return;
    }

    fetchCurrentUser(storedAccessToken)
      .then((user) => {
        dispatch({
          type: 'AUTH_SUCCESS',
          payload: { user, accessToken: storedAccessToken },
        });
      })
      .catch(() => {
        clearStoredTokens();
        dispatch({ type: 'AUTH_FAILURE' });
      });
  }, [fetchCurrentUser]);

  const login = useCallback(
    async (email: string, password: string): Promise<void> => {
      dispatch({ type: 'AUTH_START' });

      try {
        const tokens = await apiFetch<{
          accessToken: string;
          refreshToken: string;
        }>('/auth/login', {
          method: 'POST',
          body: JSON.stringify({ email, password }),
        });

        localStorage.setItem(STORAGE_KEYS.accessToken, tokens.accessToken);
        localStorage.setItem(STORAGE_KEYS.refreshToken, tokens.refreshToken);

        const user = await fetchCurrentUser(tokens.accessToken);

        dispatch({
          type: 'AUTH_SUCCESS',
          payload: { user, accessToken: tokens.accessToken },
        });
      } catch (error) {
        clearStoredTokens();
        dispatch({ type: 'AUTH_FAILURE' });
        throw error;
      }
    },
    [fetchCurrentUser],
  );

  const logout = useCallback(async (): Promise<void> => {
    const storedRefreshToken = localStorage.getItem(STORAGE_KEYS.refreshToken);
    const currentAccessToken = state.accessToken;

    // Best-effort server-side logout
    if (storedRefreshToken && currentAccessToken) {
      try {
        await apiFetch('/auth/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${currentAccessToken}` },
          body: JSON.stringify({ refreshToken: storedRefreshToken }),
        });
      } catch {
        // Logout should always succeed client-side even if server call fails
      }
    }

    clearStoredTokens();
    dispatch({ type: 'LOGOUT' });
  }, [state.accessToken]);

  const handleRefreshToken = useCallback(async (): Promise<string | null> => {
    const storedRefreshToken = localStorage.getItem(STORAGE_KEYS.refreshToken);
    if (!storedRefreshToken) {
      clearStoredTokens();
      dispatch({ type: 'LOGOUT' });
      return null;
    }

    try {
      const tokens = await apiFetch<{
        accessToken: string;
        refreshToken: string;
      }>('/auth/refresh', {
        method: 'POST',
        body: JSON.stringify({ refreshToken: storedRefreshToken }),
      });

      localStorage.setItem(STORAGE_KEYS.accessToken, tokens.accessToken);
      localStorage.setItem(STORAGE_KEYS.refreshToken, tokens.refreshToken);

      dispatch({
        type: 'TOKEN_REFRESHED',
        payload: { accessToken: tokens.accessToken },
      });

      return tokens.accessToken;
    } catch {
      clearStoredTokens();
      dispatch({ type: 'LOGOUT' });
      return null;
    }
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      ...state,
      login,
      logout,
      refreshToken: handleRefreshToken,
    }),
    [state, login, logout, handleRefreshToken],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
