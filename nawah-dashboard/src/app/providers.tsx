/**
 * App-wide providers + auth gate. Wrap each entry root with this:
 *
 *   import { AppProviders } from './app/providers';
 *   root.render(<AppProviders><StudentApp/></AppProviders>);
 *
 * Responsibilities:
 *  - QueryClient.
 *  - On load: silently mint an access token from the refresh cookie (§3), or
 *    restore the offline demo session if one was active.
 *  - GATE: nothing renders without a session — unauthenticated users only ever
 *    see <AuthScreen/> (login / register). The app mounts only when authenticated.
 */
import { useEffect, useState, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { bootstrapAuth, useIsAuthenticated, ApiError } from '@/shared/api';
import { AuthScreen } from '@/features/auth/AuthScreen';
import { PageLoading } from '@/shared/ui/States';
import { ConfirmProvider } from '@/shared/ui/Confirm';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: (failureCount, error) => {
        // Only retry transient/5xx and network errors — never auth/validation/not-found.
        if (error instanceof ApiError && error.status >= 400 && error.status < 500) return false;
        return failureCount < 2;
      },
      refetchOnWindowFocus: false,
    },
  },
});

/** Renders the app only when authenticated; otherwise the login/register screen. */
function AuthGate({ children }: { children: ReactNode }) {
  const authed = useIsAuthenticated();
  return authed ? <>{children}</> : <AuthScreen />;
}

export function AppProviders({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        await bootstrapAuth(); // POST /auth/refresh via httpOnly cookie
      } finally {
        setReady(true);
      }
    })();
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <ConfirmProvider>
        {ready ? <AuthGate>{children}</AuthGate> : <PageLoading label="جارٍ التحميل…" />}
      </ConfirmProvider>
    </QueryClientProvider>
  );
}

export { queryClient };
