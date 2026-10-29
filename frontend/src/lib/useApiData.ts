import { useCallback, useEffect, useState } from 'react';
import { ApiError } from './api';

export interface ApiData<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
  /** HTTP status of a failed request, so pages can tell 404 from a network error. */
  errorStatus: number | null;
  reload: () => void;
}

interface Snapshot<T> {
  version: number;
  data: T | null;
  error: string | null;
  errorStatus: number | null;
}

const EMPTY_SNAPSHOT: Snapshot<never> = {
  version: -1,
  data: null,
  error: null,
  errorStatus: null,
};

/**
 * Loads data from the API with visible loading and error states.
 * `load` must be a stable function (a module-level API method or `useCallback`).
 * Previous data stays on screen while a reload is in flight.
 */
export function useApiData<T>(load: () => Promise<T>): ApiData<T> {
  const [version, setVersion] = useState(0);
  const [snapshot, setSnapshot] = useState<Snapshot<T>>(EMPTY_SNAPSHOT);

  useEffect(() => {
    let cancelled = false;

    load()
      .then((value) => {
        if (!cancelled) {
          setSnapshot({ version, data: value, error: null, errorStatus: null });
        }
      })
      .catch((cause: unknown) => {
        if (!cancelled) {
          setSnapshot({
            version,
            data: null,
            error: cause instanceof ApiError ? cause.message : 'تعذر تحميل البيانات.',
            errorStatus: cause instanceof ApiError ? cause.status : null,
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
    errorStatus: snapshot.errorStatus,
    reload,
  };
}
