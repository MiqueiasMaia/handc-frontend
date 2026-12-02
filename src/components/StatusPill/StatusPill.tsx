import type { Tone } from '../tone';
import styles from './StatusPill.module.css';

/** Props for {@link StatusPill}. */
export interface StatusPillProps {
  /** Always required — the dot alone never carries meaning. */
  label: string;
  tone: Tone;
  className?: string;
}

const PILL_TONE_CLASS: Record<Tone, string | undefined> = {
  ok: styles.pillOk,
  warn: styles.pillWarn,
  error: styles.pillError,
  idle: styles.pillIdle,
};

const DOT_TONE_CLASS: Record<Tone, string | undefined> = {
  ok: styles.dotOk,
  warn: styles.dotWarn,
  error: styles.dotError,
  idle: styles.dotIdle,
};

/**
 * Dot plus label, pill radius, tinted background from the state colour.
 * Used for connection, activity state, and trial state.
 *
 * @remarks
 * **[R]** Never the dot alone (design.md, "Base components"): `label` is
 * required, and the dot itself is `aria-hidden` since the text already
 * carries the meaning. The label is set in `--fg`, not the tone
 * colour, so contrast against the low-opacity tinted background stays
 * comfortably above WCAG AA regardless of tone.
 */
export function StatusPill({ label, tone, className }: StatusPillProps) {
  const classes = [styles.pill, PILL_TONE_CLASS[tone], className].filter(Boolean).join(' ');
  const dotClasses = [styles.dot, DOT_TONE_CLASS[tone]].join(' ');

  return (
    <span className={classes}>
      <span className={dotClasses} aria-hidden="true" />
      <span className={styles.label}>{label}</span>
    </span>
  );
}
