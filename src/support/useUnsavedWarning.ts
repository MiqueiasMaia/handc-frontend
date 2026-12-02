import { useCallback, useEffect, useState } from 'react';

/**
 * The warning before leaving with a form changed and not saved (decisions 855 and 878 of
 * `docs/console/proposals/visual-v3.md`).
 *
 * @remarks
 * **[R]** Only a form changed since it opened warns: spread `onChangeCapture` on the form's region, and any field
 * changed in it marks it changed. While it is, closing, reloading or leaving the page asks the browser's own question;
 * once the form goes (saved, cancelled), so does the warning. Nothing is kept on the device (855).
 */
export function useUnsavedWarning(): { changed: boolean; onChangeCapture: () => void } {
  const [changed, setChanged] = useState(false);
  useEffect(() => {
    if (!changed) return undefined;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      // Older browsers ask only when a value is set.
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [changed]);
  const onChangeCapture = useCallback(() => setChanged(true), []);
  return { changed, onChangeCapture };
}
