import { useCallback, useEffect, useState } from 'react';

interface FetchState<T> {
  loading: boolean;
  error: Error | null;
  data: T | undefined;
}

/** A tiny data hook, standing in for React Query / SWR in a real app. */
export function useFetch<T>(url: string) {
  const [state, setState] = useState<FetchState<T>>({
    loading: true,
    error: null,
    data: undefined,
  });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setState((s) => ({ ...s, loading: true, error: null }));
    fetch(url, { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error(`Request failed with status ${res.status}`);
        return res.json() as Promise<T>;
      })
      .then(
        (data) => setState({ loading: false, error: null, data }),
        (error: Error) => {
          if (error.name === 'AbortError') return;
          setState({ loading: false, error, data: undefined });
        },
      );
    return () => controller.abort();
  }, [url, attempt]);

  const reload = useCallback(() => setAttempt((n) => n + 1), []);
  return { ...state, reload };
}
