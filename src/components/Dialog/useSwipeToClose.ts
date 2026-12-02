import { useRef, useState, type CSSProperties, type RefObject, type TouchEvent } from 'react';

/** What {@link useSwipeToClose} hands the sheet: the handlers for its grip, and the panel's offset while dragged. */
export interface SwipeToClose {
  /** Spread on the part that can be dragged — the handle and the title, never the content (decision 873). */
  grip: {
    onTouchStart: (event: TouchEvent) => void;
    onTouchMove: (event: TouchEvent) => void;
    onTouchEnd: () => void;
    onTouchCancel: () => void;
  };
  /** The panel's style while dragged: it follows the finger down, never up. */
  style: CSSProperties | undefined;
}

/**
 * A bottom sheet's swipe down (decision 873 of `docs/console/proposals/visual-v3.md`).
 *
 * @remarks
 * **[R]** Only the grip it is spread on starts the gesture, so scrolling the content never closes the sheet. Let go
 * past a third of the panel's height, the sheet closes through `onClose` (which saves nothing); short of it, it springs
 * back. With `enabled` false (a window wider than a phone's) the handlers do nothing.
 */
export function useSwipeToClose(
  panel: RefObject<HTMLElement | null>,
  onClose: () => void,
  enabled: boolean,
): SwipeToClose {
  const start = useRef<number | null>(null);
  const [offset, setOffset] = useState(0);

  const end = () => {
    if (start.current === null) return;
    start.current = null;
    const height = panel.current?.offsetHeight ?? 0;
    if (offset > 0 && offset > height / 3) {
      onClose();
    }
    setOffset(0);
  };

  return {
    grip: {
      onTouchStart: (event) => {
        if (!enabled) return;
        start.current = event.touches[0]?.clientY ?? null;
      },
      onTouchMove: (event) => {
        if (start.current === null) return;
        const y = event.touches[0]?.clientY;
        if (y !== undefined) setOffset(Math.max(0, y - start.current));
      },
      onTouchEnd: end,
      onTouchCancel: () => {
        start.current = null;
        setOffset(0);
      },
    },
    style:
      offset > 0 ? { transform: `translateY(${String(offset)}px)`, transition: 'none' } : undefined,
  };
}
