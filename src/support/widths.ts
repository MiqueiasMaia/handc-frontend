import { useMediaQuery } from './useMediaQuery';

/** The phone's width: below 768 px (decision 854 of `docs/console/proposals/visual-v3.md`). */
export const PHONE_QUERY = '(max-width: 767px)';

/** A tablet's width: from 768 to 1199 px (decision 854). */
export const TABLET_QUERY = '(min-width: 768px) and (max-width: 1199px)';

/** Whether the window is a phone's (decision 854); false where there is no `matchMedia` (jsdom), the desktop. */
export function usePhone(): boolean {
  return useMediaQuery(PHONE_QUERY);
}
