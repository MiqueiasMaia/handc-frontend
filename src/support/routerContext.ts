import { createContext, useContext } from 'react';

/** The current path and a way to change it. */
export interface RouterValue {
  readonly path: string;
  readonly navigate: (path: string) => void;
}

/** The context the router fills; use {@link useRoute} to read it. */
export const RouterContext = createContext<RouterValue | null>(null);

/** The current path and a way to change it; throws outside a `Router`. */
export function useRoute(): RouterValue {
  const value = useContext(RouterContext);
  if (value === null) throw new Error('useRoute needs a Router');
  return value;
}
