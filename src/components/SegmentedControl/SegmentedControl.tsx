import styles from './SegmentedControl.module.css';

/** One choice of a {@link SegmentedControl}. */
export interface SegmentedOption<Value extends string> {
  value: Value;
  label: string;
}

/** Props for {@link SegmentedControl}. */
export interface SegmentedControlProps<Value extends string> {
  /** Names the group, for the eye and for a screen reader. */
  legend: string;
  /** Keeps the legend for screen readers only: where a table's first column already names the choice (decision 924). */
  hideLegend?: boolean;
  /** A note beside the legend, muted, as "(obrigatório)" (decision 930 of `visual-v3.md`). */
  note?: string;
  /** Said under the control while nothing is chosen, as "Nenhuma escolhida" (decision 930). */
  emptyText?: string;
  /** Groups the radios; unique on the screen. */
  name: string;
  options: readonly SegmentedOption<Value>[];
  /** The chosen value; `null` when none is chosen yet (a choice that has no default, decision 577). */
  value: Value | null;
  onChange: (value: Value) => void;
}

/**
 * A choice of one among a few, as joined buttons in the system's colours
 * (`docs/console/proposals/setup-redesign.md`, decision 259).
 *
 * @remarks
 * Native radio inputs underneath, hidden but focusable, so the arrow keys,
 * the group's name and the checked state are the browser's own and a screen
 * reader says them as it does for any radio group; only the drawing is ours.
 */
export function SegmentedControl<Value extends string>({
  legend,
  hideLegend = false,
  note,
  emptyText,
  name,
  options,
  value,
  onChange,
}: SegmentedControlProps<Value>) {
  return (
    <fieldset className={styles.fieldset}>
      <legend className={hideLegend ? styles.visuallyHidden : styles.legend}>
        {legend}
        {note !== undefined && <span className={styles.note}> {note}</span>}
      </legend>
      <div className={styles.group}>
        {options.map((option) => (
          <label key={option.value} className={styles.segment}>
            <input
              type="radio"
              className={styles.input}
              name={name}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
            />
            <span className={styles.face}>{option.label}</span>
          </label>
        ))}
      </div>
      {emptyText !== undefined && value === null && (
        <span className={styles.empty}>{emptyText}</span>
      )}
    </fieldset>
  );
}
