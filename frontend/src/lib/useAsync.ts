import { useEffect, useRef, useState } from 'react';
import { apiError } from './format';

type AsyncState<T> = { data?: T; loading: boolean; error?: string; reload: () => void };

export function useAsync<T>(fn: () => Promise<T>, deps: unknown[] = []): AsyncState<T> {
  const fnRef = useRef(fn);
  fnRef.current = fn;

  const [data, setData] = useState<T>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>();
  const [tick, setTick] = useState(0);

  const depKey = JSON.stringify(deps);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(undefined);
    fnRef
      .current()
      .then((result) => {
        if (active) setData(result);
      })
      .catch((err) => {
        if (active) setError(apiError(err));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [depKey, tick]);

  return { data, loading, error, reload: () => setTick((value) => value + 1) };
}
