import { useId, type ReactNode } from 'react';
import styles from './ActionButton.module.css';

/**
 * `disabled` and `disabledReason` are a discriminated union: the moment a
 * caller disables the button, `disabledReason` becomes required — design.md
 * requires a disabled `ActionButton` to show its reason on hover/focus, so
 * there is never a disabled button with nothing to say why.
 */
export type ActionButtonDisabledProps =
  { disabled?: false } | { disabled: true; disabledReason: string };

/** Props for {@link ActionButton}. */
export type ActionButtonProps = ActionButtonDisabledProps & {
  /** Always shown in full — no icon-only actions, in any variant. */
  label: string;
  /**
   * `visual-reference.md`, "Buttons". `tertiary` is the earlier name of
   * `ghost`, kept so existing callers keep working (decision 63).
   */
  variant: 'primary' | 'secondary' | 'ghost' | 'danger' | 'tertiary';
  onClick: () => void;
  /**
   * `submit` makes it its form's submit button, so Enter in a field submits
   * too. Defaults to `button`.
   */
  type?: 'button' | 'submit';
  className?: string;
  /**
   * A longer accessible name that begins with the visible `label`, for a
   * button repeated per row ("Remove: grip_cup"). The visible label stays whole.
   */
  ariaLabel?: string;
  /** A decorative icon before the label (`aria-hidden`); the label stays whole and is the button's name. */
  icon?: ReactNode;
};

const VARIANT_CLASS: Record<ActionButtonProps['variant'], string | undefined> = {
  primary: styles.primary,
  secondary: styles.secondary,
  ghost: styles.ghost,
  danger: styles.danger,
  tertiary: styles.ghost,
};

/**
 * A button with a minimum 48px height, square corners, and its full
 * label always visible — no icon-only primary actions. One primary per
 * region is the convention; the rest are secondary (white with border),
 * ghost (text only) or danger (filled red, decision 594).
 *
 * @remarks
 * **[R]** A disabled button uses `aria-disabled`, never the native
 * `disabled` attribute: the native attribute removes the element from the
 * tab order and suppresses focus entirely, which would make it impossible
 * to reveal `disabledReason` on focus and would break keyboard
 * reachability outright. It stays focusable; activation is a no-op. The
 * reason is exposed through a native `title` tooltip on hover and
 * `aria-describedby`, so it reaches keyboard and screen-reader users the
 * same as pointer users; in the management areas its text is also shown
 * under the button, which turns grey (decision 594 of
 * `docs/console/proposals/visual-v2.md`), and in execution mode it stays
 * visually hidden. The button and its reason share one holder whether or
 * not the button is disabled, so enabling it never remounts it and focus
 * stays. A disabled `submit` button cancels its click, so it never submits
 * its form.
 *
 * See docs/console/design.md, "Base components".
 */
export function ActionButton(props: ActionButtonProps) {
  const { label, variant, onClick, type = 'button', className, ariaLabel, icon } = props;
  const disabled = props.disabled ?? false;
  const disabledReason = props.disabled ? props.disabledReason : undefined;
  const reasonId = useId();

  const classes = [
    styles.button,
    VARIANT_CLASS[variant],
    icon ? styles.withIcon : undefined,
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <span
      className={
        disabledReason !== undefined ? `${styles.holder} ${styles.holderWithReason}` : styles.holder
      }
    >
      <button
        type={type}
        className={classes}
        aria-label={ariaLabel}
        aria-disabled={disabled || undefined}
        aria-describedby={disabledReason !== undefined ? reasonId : undefined}
        title={disabledReason}
        // A disabled submit button must not submit its form either: its
        // click, which Enter in a field also sends, is cancelled.
        onClick={disabled ? (event) => event.preventDefault() : onClick}
      >
        {icon && (
          <span className={styles.icon} aria-hidden="true">
            {icon}
          </span>
        )}
        {label}
      </button>
      {disabledReason !== undefined && (
        <span id={reasonId} className={`${styles.visuallyHidden} ${styles.reason}`}>
          {disabledReason}
        </span>
      )}
    </span>
  );
}
