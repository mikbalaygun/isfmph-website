import { useMemo } from 'react';

import { createApiClient, type ApiClient } from '../lib/apiClient';
import { useAuth } from './useAuth';

/**
 * Creates an ApiClient instance wired to the current AuthContext.
 * Re-creates only when the relevant auth callbacks change.
 */
export function useAdminApi(): ApiClient {
  const { accessToken, refreshToken, logout } = useAuth();

  return useMemo(
    () =>
      createApiClient({
        getAccessToken: () => accessToken,
        onTokenRefresh: refreshToken,
        onAuthFailure: () => {
          void logout();
        },
      }),
    [accessToken, refreshToken, logout],
  );
}
