import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { MoreIcon } from '../icons';
import { Sheet } from '../Dialog/Sheet';
import { usePhone } from '../../support/widths';
import styles from './OverflowMenu.module.css';

/** One action of an {@link OverflowMenu}. */
export interface OverflowMenuItem {
  /** Its label, the whole of its name. */
  label: string;
  onSelect: () => void;
  /** A final action (a withdrawal): drawn in the danger colour; it opens its own confirmation. */
  danger?: boolean;
}

/** Props for {@link OverflowMenu}. */
export interface OverflowMenuProps {
  /** The button's accessible name and tooltip ("More actions"). */
  label: string;
  items: readonly OverflowMenuItem[];
  /**
   * What the button shows in place of ⋯, as the top bar's name (decision 945 of `visual-v3.md`); it then names the
   * button itself, and `label` is its tooltip.
   */
  trigger?: ReactNode;
}

/**
 * A page's secondary actions behind one ⋯ button (decision 607 of `docs/console/proposals/visual-v2.md`), in the WAI
 * menu-button pattern: the button says it opens a menu and whether it is open; the menu's items are `menuitem`s;
 * opening moves the focus to the first item, the arrows move between them, Escape closes it and gives the focus back
 * to the button, and a click outside closes it.
 *
 * @remarks
 * An item closes the menu before it acts, so the dialog it may open takes the focus. A final action is never done
 * from here: it opens its confirmation. On the phone the menu rises as a bottom sheet (decision 872 of
 * `docs/console/proposals/visual-v3.md`), keeping the same menu and keyboard.
 */
export function OverflowMenu({ label, items, trigger }: OverflowMenuProps) {
  const [open, setOpen] = useState(false);
  // Where the menu opens, against the window: under the button, its right edge on the button's (desktop only).
  const [place, setPlace] = useState<{ top: number; right: number } | null>(null);
  const phone = usePhone();
  const menuId = useId();
  const button = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLUListElement>(null);
  const entries = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    if (!open) return undefined;
    // The menu is placed against the window, so a container that scrolls (a table's sideways scroll) neither
    // clips it nor scrolls to show it; focusing it must not scroll anything either.
    entries.current[0]?.focus({ preventScroll: true });
    const outside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (!menu.current?.contains(target) && !button.current?.contains(target)) setOpen(false);
    };
    // Once the page or a container scrolls, or the window changes size, the menu would float away from its button.
    const away = (event: Event) => {
      if (event.target instanceof Node && menu.current?.contains(event.target)) return;
      setOpen(false);
    };
    document.addEventListener('mousedown', outside);
    window.addEventListener('scroll', away, true);
    window.addEventListener('resize', away);
    return () => {
      document.removeEventListener('mousedown', outside);
      window.removeEventListener('scroll', away, true);
      window.removeEventListener('resize', away);
    };
  }, [open]);

  const toggle = () => {
    if (open) {
      setOpen(false);
      return;
    }
    const rect = button.current?.getBoundingClientRect();
    setPlace(rect ? { top: rect.bottom, right: window.innerWidth - rect.right } : null);
    setOpen(true);
  };

  const close = () => {
    setOpen(false);
    button.current?.focus();
  };

  const move = (event: KeyboardEvent, index: number) => {
    const last = items.length - 1;
    const next =
      event.key === 'ArrowDown'
        ? index === last
          ? 0
          : index + 1
        : event.key === 'ArrowUp'
          ? index === 0
            ? last
            : index - 1
          : event.key === 'Home'
            ? 0
            : event.key === 'End'
              ? last
              : null;
    if (event.key === 'Escape' || event.key === 'Tab') {
      if (event.key === 'Escape') event.preventDefault();
      close();
      return;
    }
    if (next === null) return;
    event.preventDefault();
    entries.current[next]?.focus();
  };

  const list = (
    <ul
      ref={menu}
      id={menuId}
      role="menu"
      aria-label={label}
      className={phone ? styles.sheetMenu : styles.menu}
      style={phone || place === null ? undefined : { top: place.top, right: place.right }}
    >
      {items.map((item, index) => (
        <li key={item.label} role="none">
          <button
            ref={(element) => {
              entries.current[index] = element;
            }}
            type="button"
            role="menuitem"
            className={item.danger ? `${styles.item} ${styles.danger}` : styles.item}
            onKeyDown={(event) => move(event, index)}
            onClick={() => {
              setOpen(false);
              item.onSelect();
            }}
          >
            {item.label}
          </button>
        </li>
      ))}
    </ul>
  );

  return (
    <div className={styles.holder}>
      <button
        ref={button}
        type="button"
        className={trigger === undefined ? styles.button : styles.textButton}
        {...(trigger === undefined ? { 'aria-label': label } : {})}
        title={label}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={toggle}
      >
        {trigger ?? <MoreIcon />}
      </button>
      {open &&
        (phone ? (
          <Sheet label={label} onClose={() => setOpen(false)}>
            {list}
          </Sheet>
        ) : (
          list
        ))}
    </div>
  );
}
