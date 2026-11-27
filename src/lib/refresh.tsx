import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import { getMatchdays } from './api';
import type { Matchday } from './types';

interface RefreshContextValue {
  matchdays: Matchday[];
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
}

const RefreshContext = createContext<RefreshContextValue | null>(null);

export function RefreshProvider({ children }: { children: ReactNode }) {
  const [matchdays, setMatchdays] = useState<Matchday[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      setError(null);
      const data = await getMatchdays();
      setMatchdays(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load data');
    } finally {
      setLoading(false);
    }
  }, []);

  return (
    <RefreshContext.Provider value={{ matchdays, loading, error, refresh }}>
      {children}
    </RefreshContext.Provider>
  );
}

export function useRefresh() {
  const ctx = useContext(RefreshContext);
  if (!ctx) throw new Error('useRefresh must be used within RefreshProvider');
  return ctx;
}

export function useMutation() {
  const { refresh } = useRefresh();
  const [isPending, setIsPending] = useState(false);

  const run = useCallback(
    async (fn: () => Promise<unknown>) => {
      setIsPending(true);
      try {
        await fn();
        await refresh();
      } finally {
        setIsPending(false);
      }
    },
    [refresh]
  );

  return { isPending, run };
}
