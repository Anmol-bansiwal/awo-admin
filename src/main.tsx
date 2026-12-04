import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import './index.css';
import App from './App.tsx';

/**
 * Shared TanStack Query client configured with conservative retry and caching defaults
 * to avoid redundant fetches during route navigation across the admin portal.
 */
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
      staleTime: 30 * 1000, // 30 seconds fresh cache prevents duplicate requests on route changes
      gcTime: 5 * 60 * 1000, // 5 minutes garbage collection
    },
    mutations: {
      retry: 0,
    },
  },
});

// Mount the root React tree wrapped in StrictMode and TanStack Query provider
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>
  </StrictMode>
);
