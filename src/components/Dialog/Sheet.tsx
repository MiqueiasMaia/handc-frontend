import { useRef, type ReactNode } from 'react';
import { useSwipeToClose } from './useSwipeToClose';
import styles from './Dialog.module.css';

/** Props for {@link Sheet}. */
export interface SheetProps {
  /** What the sheet holds, shown as its title ("Mais ações", "Escolher dia"). */
  label: string;
  /** A tap outside or a swipe down from the handle and title: the caller closes it (nothing is saved). */
  onClose: () => void;
  children: ReactNode;
}

/**
 * A bottom sheet on the phone, for what floats under its trigger on wider screens: the ⋯ menu and the date fields'
 * calendar (decision 872 of `docs/console/proposals/visual-v3.md`). The caller keeps its own semantics (a `menu`, a
 * `dialog`) and keyboard; the sheet only places it, with the same handle and closing as a dialog's (decision 873).
 *
 * @remarks
 * **[R]** A swipe down closes it only from the handle and the title, never from the content.
 */
export function Sheet({ label, onClose, children }: SheetProps) {
  const panel = useRef<HTMLDivElement>(null);
  const swipe = useSwipeToClose(panel, onClose, true);
  return (
    <div
      className={`${styles.backdrop} ${styles.sheetBackdrop}`}
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <div ref={panel} className={`${styles.panel} ${styles.sheetPanel}`} style={swipe.style}>
        <div className={styles.head} {...swipe.grip}>
          <span className={styles.handle} aria-hidden="true" />
          <p className={styles.sheetTitle} aria-hidden="true">
            {label}
          </p>
        </div>
        {children}
      </div>
    </div>
  );
}
