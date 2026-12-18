import { AppState, AppStateStatus, Platform } from 'react-native';
import { QueryClient, focusManager, onlineManager } from '@tanstack/react-query';
import NetInfo from '@react-native-community/netinfo';
import { isApiError } from './apiError';

// Treat "app in foreground" as "window focused" so React Query refetches stale
// data when the app returns to the foreground and pauses refetchInterval polling
// while it is in the background.
if (Platform.OS !== 'web') {
  focusManager.setEventListener(handleFocus => {
    const sub = AppState.addEventListener('change', (status: AppStateStatus) => {
      handleFocus(status === 'active');
    });
    return () => sub.remove();
  });
}

// Let React Query know about connectivity: queries pause while offline and
// refetch automatically when the connection comes back.
onlineManager.setEventListener(setOnline =>
  NetInfo.addEventListener(state => {
    setOnline(state.isConnected !== false && state.isInternetReachable !== false);
  })
);

const MAX_RETRIES = 2;

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      gcTime: 5 * 60_000,
      retry: (failureCount, error) => {
        // Never retry auth failures or other client errors (4xx); retry network/5xx.
        if (isApiError(error)) {
          if (error.code === 'SESSION_EXPIRED') return false;
          if (error.status >= 400 && error.status < 500) return false;
        }
        return failureCount < MAX_RETRIES;
      },
    },
    mutations: {
      retry: false,
    },
  },
});
