import styles from './Chip.module.css';

/** Props for {@link Chip}. */
export interface ChipProps {
  label: string;
  /**
   * Presence makes the chip interactive (rendered as a keyboard-reachable
   * `<button>` with visible focus); absence makes it read-only (rendered
   * as a `<span>`).
   */
  onClick?: () => void;
  className?: string;
}

/**
 * A compact, neutral value chip — assessed limb, current item, session
 * phase. Read-only unless explicitly interactive.
 *
 * @remarks
 * No tone/variant prop: this is a deliberate choice, not an oversight.
 * design.md describes only Chip's neutral default and does not specify
 * alternate tones for it. If a future need arises — e.g. distinguishing a
 * paused session phase — that is a new, explicit decision for whoever adds
 * it, not a gap filled speculatively here.
 *
 * Shape: square corners, like every other compact control — a Chip is
 * neither a pill nor a badge, the only fully rounded elements
 * (docs/console/visual-reference.md, "Shape and depth"; decision 67).
 *
 * See docs/console/design.md, "Base components".
 */
export function Chip({ label, onClick, className }: ChipProps) {
  const classes = [styles.chip, className].filter(Boolean).join(' ');

  if (onClick) {
    return (
      <button type="button" className={classes} onClick={onClick}>
        {label}
      </button>
    );
  }

  return <span className={classes}>{label}</span>;
}
