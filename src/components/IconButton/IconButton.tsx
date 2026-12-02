import { useId, type ReactNode } from 'react';
import type { ActionButtonDisabledProps } from '../ActionButton/ActionButton';
import styles from './IconButton.module.css';

/** Props for {@link IconButton}. */
export type IconButtonProps = ActionButtonDisabledProps & {
  /** The accessible name and the tooltip: always complete, since nothing else names the button. */
  label: string;
  /** One icon from `../icons`. */
  icon: ReactNode;
  variant: 'primary' | 'secondary' | 'ghost' | 'danger';
  onClick: () => void;
  /** `submit` makes it its form's submit button. Defaults to `button`. */
  type?: 'button' | 'submit';
  /** For a toggle (a history shown or hidden): its state, said to a screen reader. */
  pressed?: boolean;
};

/**
 * An action drawn as an icon alone (`docs/console/design.md`, "IconButton", decisions 295, 425 and 426): a row
 * action, or a secondary action whose icon says it plainly; never a region's own primary action, a form's
 * Save/Confirm/Cancel, or anything in execution mode. Keeps the 48px target; the name is both its accessible name
 * and its tooltip.
 *
 * @remarks
 * Disabled the way `ActionButton` is: `aria-disabled` (it stays focusable), the click is a no-op, and the reason
 * replaces the name in the tooltip and is read after it.
 */
export function IconButton(props: IconButtonProps) {
  const { label, icon, variant, onClick, type = 'button', pressed } = props;
  const disabled = props.disabled ?? false;
  const disabledReason = props.disabled ? props.disabledReason : undefined;
  const reasonId = useId();
  return (
    <>
      <button
        type={type}
        className={`${styles.button} ${styles[variant]}`}
        aria-label={label}
        title={disabledReason ?? label}
        aria-disabled={disabled || undefined}
        aria-describedby={disabledReason !== undefined ? reasonId : undefined}
        {...(pressed === undefined ? {} : { 'aria-pressed': pressed })}
        onClick={disabled ? (event) => event.preventDefault() : onClick}
      >
        {icon}
      </button>
      {disabledReason !== undefined && (
        <span id={reasonId} className={styles.visuallyHidden}>
          {disabledReason}
        </span>
      )}
    </>
  );
}
