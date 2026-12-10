import { useEffect, useRef, useState } from 'react';

/**
 * Tracks the offset between the server clock and this device so countdowns line up across screens.
 * Pass every `serverNow` you receive. The smallest observed delay wins (closest to true offset).
 */
export function useServerOffset(serverNow: number | undefined): number {
  const ref = useRef<number | null>(null);
  const [offset, setOffset] = useState(0);
  useEffect(() => {
    if (!serverNow) return;
    const candidate = serverNow - Date.now();
    // Prefer the largest candidate: network delay can only make the observed offset smaller.
    if (ref.current === null || candidate > ref.current || Math.abs(candidate - ref.current) > 2000) {
      ref.current = candidate;
      setOffset(candidate);
    }
  }, [serverNow]);
  return offset;
}

/** Re-renders every `interval` ms and returns ms remaining until `deadline` (server time). */
export function useRemaining(deadline: number | null | undefined, offset: number, interval = 100): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!deadline) return;
    const id = setInterval(() => setNow(Date.now()), interval);
    return () => clearInterval(id);
  }, [deadline, interval]);
  if (!deadline) return 0;
  return Math.max(0, deadline - (now + offset));
}
