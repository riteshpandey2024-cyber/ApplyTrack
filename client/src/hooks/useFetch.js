import { useCallback, useEffect, useState } from 'react';
import { toApiError } from '../utils/apiError';

// Runs `fetcher` whenever `cacheKey` changes, and exposes data, loading, error and refetch.
// Existing data stays visible while a refetch runs, which avoids flicker.
//
// Loading is derived from which request the stored result belongs to, rather than by setting state
// at the start of the effect. This avoids an extra render on every fetch.
export const useFetch = (fetcher, cacheKey) => {
  const [version, setVersion] = useState(0);
  const requestKey = `${String(cacheKey)}#${version}`;
  const [result, setResult] = useState({ key: null, data: null, error: null });

  useEffect(() => {
    let active = true;

    fetcher()
      .then((data) => {
        if (active) setResult({ key: requestKey, data, error: null });
      })
      .catch((error) => {
        if (active) setResult({ key: requestKey, data: null, error: toApiError(error) });
      });

    return () => {
      active = false;
    };
    // `fetcher` is read when cacheKey or version changes; callers pass a key that captures its inputs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requestKey]);

  const refetch = useCallback(() => setVersion((value) => value + 1), []);

  const loading = result.key !== requestKey;
  return {
    data: result.data,
    loading,
    // An error from an earlier request is not shown while a newer one is in flight.
    error: loading ? null : result.error,
    refetch,
  };
};
