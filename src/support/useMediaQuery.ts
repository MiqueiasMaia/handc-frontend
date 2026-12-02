import { useEffect, useState } from 'react';

/** Whether `query` matches now; false where the browser has no `matchMedia` (jsdom). */
function matches(query: string): boolean {
  return typeof window.matchMedia === 'function' && window.matchMedia(query).matches;
}

/**
 * Whether the CSS media `query` matches, kept current as the window changes.
 *
 * @remarks
 * Where `matchMedia` is missing (jsdom) it answers false, so a layout that depends on it falls back
 * to its default.
 */
export function useMediaQuery(query: string): boolean {
  const [matched, setMatched] = useState(() => matches(query));
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const list = window.matchMedia(query);
    const update = () => setMatched(list.matches);
    update();
    list.addEventListener('change', update);
    return () => list.removeEventListener('change', update);
  }, [query]);
  return matched;
}
