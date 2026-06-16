import { QueryClient } from '@tanstack/react-query';

/** Polling interval (ms) for availability/notification queries. */
export const POLL_INTERVAL_MS = 15000;

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 30 * 1000,
      refetchOnWindowFocus: false,
    },
  },
});
