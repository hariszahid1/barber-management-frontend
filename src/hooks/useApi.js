import { useCallback, useEffect, useRef, useState } from 'react';

// Fetch helper with loading/error state. `fn` returns a promise of data.
export default function useApi(fn, deps = [], { enabled = true } = {}) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState(null);
  const seq = useRef(0);

  const run = useCallback(
    async ({ silent = false } = {}) => {
      const id = ++seq.current;
      if (!silent) setLoading(true);
      setError(null);
      try {
        const result = await fn();
        if (id === seq.current) setData(result);
        return result;
      } catch (e) {
        if (id === seq.current) setError(e.message || 'Something went wrong');
        return null;
      } finally {
        if (id === seq.current) setLoading(false);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    deps
  );

  useEffect(() => {
    if (enabled) run();
  }, [run, enabled]);

  return { data, setData, loading, error, reload: run };
}
