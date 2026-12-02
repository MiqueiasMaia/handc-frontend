import { createContext, useContext, useEffect } from 'react';

/** Lets a screen name, in the breadcrumb, the participant it is about (the study identifier). */
export const CrumbContext = createContext<((label: string | null) => void) | null>(null);

/**
 * Puts `label` in the breadcrumb when the screen is shown and whenever it changes; `null` leaves it empty (the
 * participant is not known yet). Every screen that names a participant calls it as it mounts, so the previous
 * participant's label is gone before the next one's is shown.
 */
export function useCrumb(label: string | null): void {
  const setCrumb = useContext(CrumbContext);
  useEffect(() => {
    setCrumb?.(label);
  }, [label, setCrumb]);
}
