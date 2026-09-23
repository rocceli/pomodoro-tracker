import type { ReactElement, ReactNode } from 'react';
import { render } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../app/helpers/auth/AuthProvider';

/**
 * A component test renders the real providers, not stand-ins: React Query's cache, the router and
 * AuthProvider all behave as they do in the app. Only the network is replaced, by mocking the
 * service modules - which is the same boundary the Playwright specs stub at.
 */
export const renderWithProviders = (ui: ReactElement, { route = '/' } = {}) => {
  // Retry off and no cache between tests, so a failing request fails once and immediately.
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0, staleTime: 0 },
      mutations: { retry: false },
    },
  });

  const Wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[route]}>
        <AuthProvider>{children}</AuthProvider>
      </MemoryRouter>
    </QueryClientProvider>
  );

  return { queryClient, ...render(ui, { wrapper: Wrapper }) };
};
