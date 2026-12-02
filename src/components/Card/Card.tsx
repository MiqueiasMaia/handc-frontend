import type { ReactNode } from 'react';
import styles from './Card.module.css';

/** Props for {@link Card}. */
export interface CardProps {
  /** Header title. Omitting it omits the header entirely — a header only exists when there is a title. */
  title?: string;
  /** At most one header action, shown next to the title. Ignored when `title` is absent. */
  action?: ReactNode;
  /** The card's content. */
  children: ReactNode;
  /** Additional class name for layout positioning by the consumer (e.g. grid placement) — never for overriding token-based styling. */
  className?: string;
}

/**
 * The base surface for every region of the layout: `--surface`, square
 * corners, a 1px `--line` border and no shadow, 24px padding, with an optional header
 * carrying a title and at most one action.
 *
 * @remarks
 * See docs/console/design.md, "Base components": "Every region of the
 * layout is a card."
 */
export function Card({ title, action, children, className }: CardProps) {
  const classes = className ? `${styles.card} ${className}` : styles.card;

  return (
    <div className={classes}>
      {title !== undefined && (
        <div className={styles.header}>
          <h2 className={styles.title}>{title}</h2>
          {action !== undefined && <div className={styles.action}>{action}</div>}
        </div>
      )}
      {children}
    </div>
  );
}
