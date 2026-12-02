import { useEffect, useId, useRef, type KeyboardEvent, type ReactNode } from 'react';
import { usePhone } from '../../support/widths';
import { useSwipeToClose } from './useSwipeToClose';
import { useUnsavedWarning } from '../../support/useUnsavedWarning';
import styles from './Dialog.module.css';

/** Props for {@link Dialog}. */
export interface DialogProps {
  /** The dialog's title: its accessible name too. */
  title: string;
  /** One short line under the title, when the content needs it. */
  description?: string;
  children: ReactNode;
  /** Escape, the backdrop and, on the phone, a swipe down close it: the caller decides what closing means (nothing is saved). */
  onClose: () => void;
}

/** Props for {@link DialogActions}. */
export interface DialogActionsProps {
  /**
   * The choice the actions act on, in one line (decision 871 of `docs/console/proposals/visual-v3.md`): "Ter., 17 nov.
   * · 14:00 · Terapia", what a confirmation confirms and of whom. Shown above the actions on the phone only.
   */
  summary: string;
  children: ReactNode;
}

const FOCUSABLE = 'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';

/**
 * A modal dialog for the management areas (`docs/console/proposals/participants.md`, decision 425): a title, its
 * content, and the page behind left where it was. The overlay is the one place a shadow is allowed
 * (`visual-reference.md`).
 *
 * @remarks
 * Focus moves into the dialog on opening (to the first field) and back to what had it on closing; Tab stays inside
 * it; Escape closes it. The page behind is not moved or reflowed.
 *
 * On the phone it is a bottom sheet (decisions 854, 870 and 873 of `docs/console/proposals/visual-v3.md`): the full
 * width, rising from the bottom, a handle above its title, its {@link DialogActions} fixed at the bottom while the
 * content scrolls. **[R]** It closes by a tap outside, Escape, the caller's own Cancel, or a swipe down from the handle
 * and title only — never from the content, so scrolling a form never closes it.
 *
 * **[R]** Once a field in it changes, leaving the page asks first, until the dialog goes (decision 878).
 */
export function Dialog({ title, description, children, onClose }: DialogProps) {
  const titleId = useId();
  const descriptionId = useId();
  const panel = useRef<HTMLDivElement>(null);
  const phone = usePhone();
  const swipe = useSwipeToClose(panel, onClose, phone);
  // A field changed and not saved warns before the page goes (decision 878 of visual-v3.md).
  const unsaved = useUnsavedWarning();

  useEffect(() => {
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const first =
      panel.current?.querySelector<HTMLElement>('input, select, textarea') ??
      panel.current?.querySelector<HTMLElement>(FOCUSABLE);
    first?.focus();
    return () => previous?.focus();
  }, []);

  const keep = (event: KeyboardEvent) => {
    if (event.key === 'Escape') {
      event.stopPropagation();
      onClose();
      return;
    }
    if (event.key !== 'Tab' || !panel.current) return;
    const items = [...panel.current.querySelectorAll<HTMLElement>(FOCUSABLE)];
    const first = items[0];
    const last = items.at(-1);
    if (!first || !last) return;
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  return (
    <div
      className={styles.backdrop}
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <div
        ref={panel}
        className={styles.panel}
        style={swipe.style}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        {...(description ? { 'aria-describedby': descriptionId } : {})}
        onKeyDown={keep}
        onChangeCapture={unsaved.onChangeCapture}
      >
        <div className={styles.head} {...swipe.grip}>
          {phone && <span className={styles.handle} aria-hidden="true" />}
          <h2 id={titleId} className={styles.title}>
            {title}
          </h2>
          {description && (
            <p id={descriptionId} className={styles.description}>
              {description}
            </p>
          )}
        </div>
        {children}
      </div>
    </div>
  );
}

/**
 * A dialog's actions, in the place the dialog keeps for them (decision 870 of `docs/console/proposals/visual-v3.md`):
 * every dialog's buttons sit in one, wherever in its content they come. On the phone it stays fixed at the bottom of
 * the sheet while the content scrolls, with the choice summarised above the buttons (decision 871).
 */
export function DialogActions({ summary, children }: DialogActionsProps) {
  const phone = usePhone();
  return (
    <div className={styles.actions}>
      {phone && <p className={styles.summary}>{summary}</p>}
      <div className={styles.buttons}>{children}</div>
    </div>
  );
}
