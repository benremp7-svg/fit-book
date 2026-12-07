import { startTransition, useEffect, useState } from 'react';

/**
 * False on first render, then true via an interruptible transition.
 * Lets long lists paint their first screenful immediately and fill in the
 * rest without blocking the main thread.
 */
export function useReady() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => startTransition(() => setReady(true)));
    return () => cancelAnimationFrame(id);
  }, []);
  return ready;
}
