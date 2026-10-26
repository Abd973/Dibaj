import { useCallback, useEffect, useState } from 'react';
import { ApiError } from './api';

export interface ApiData<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
  reload: () => void;
}

interface Snapshot<T> {
  version: number;
  data: T | null;
  error: string | null;
}

/**
 * Loads data from the API with visible loading and error states.
 * `load` must be a stable function (a module-level API method or `useCallback`).
 * Previous data stays on screen while a reload is in flight.
 */
export function useApiData<T>(load: () => Promise<T>): ApiData<T> {
  const [version, setVersion] = useState(0);
  const [snapshot, setSnapshot] = useState<Snapshot<T>>({ version: -1, data: null, error: null });

  useEffect(() => {
    let cancelled = false;

    load()
      .then((value) => {
        if (!cancelled) {
          setSnapshot({ version, data: value, error: null });
        }
      })
      .catch((cause: unknown) => {
        if (!cancelled) {
          setSnapshot({
            version,
            data: null,
            error: cause instanceof ApiError ? cause.message : 'تعذر تحميل البيانات.',
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [load, version]);

  const reload = useCallback(() => setVersion((current) => current + 1), []);

  return {
    data: snapshot.data,
    loading: snapshot.version !== version,
    error: snapshot.error,
    reload,
  };
}
