import type { ReactNode } from 'react';
import { IconButton } from '../IconButton/IconButton';
import { BackIcon } from '../icons';
import styles from './PageHeader.module.css';

/** Props for {@link PageHeader}. */
export interface PageHeaderProps {
  /** The page's name, as its level-one heading. */
  title: string;
  /** One line under the title: what the page is, or the facts that place it. */
  lead?: string;
  /** Drawn beside the title, typically the status pill. */
  status?: ReactNode;
  /** A way back, as an icon button named by `label`. */
  back?: { label: string; onBack: () => void };
  /** At the right: the page's actions, its primary last. */
  actions?: ReactNode;
}

/**
 * The header of a management page (decisions 425, 428 and 437): an optional way back, the title large with its
 * status beside it, one line under it, and the page's actions at the right.
 *
 * @remarks
 * For the management areas only; execution mode has its own header strip. The title is the page's only `h1`.
 */
export function PageHeader({ title, lead, status, back, actions }: PageHeaderProps) {
  return (
    <div className={styles.header}>
      <div className={styles.start}>
        {/* On the phone the top bar carries the way back (decision 854 of visual-v3.md): this one would repeat it. */}
        {back && (
          <span className={styles.back}>
            <IconButton
              label={back.label}
              icon={<BackIcon />}
              variant="ghost"
              onClick={back.onBack}
            />
          </span>
        )}
        <div className={styles.heading}>
          <div className={styles.titleLine}>
            <h1 className={styles.title}>{title}</h1>
            {status}
          </div>
          {lead && <p className={styles.lead}>{lead}</p>}
        </div>
      </div>
      {actions && <div className={styles.actions}>{actions}</div>}
    </div>
  );
}
