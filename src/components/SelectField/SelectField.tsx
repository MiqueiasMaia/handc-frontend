import { useId } from 'react';
import styles from '../TextField/TextField.module.css';

/** One choice of a {@link SelectField}. */
export interface SelectOption {
  readonly value: number;
  readonly label: string;
}

/** Props for {@link SelectField}. */
export interface SelectFieldProps {
  label: string;
  /** The chosen value, or `null` when nothing is chosen yet. */
  value: number | null;
  options: readonly SelectOption[];
  /** The text of the empty first choice. */
  placeholder: string;
  onChange: (value: number | null) => void;
  error?: string;
}

/** A labelled select with an empty first choice, so nothing is chosen by default. */
export function SelectField({
  label,
  value,
  options,
  placeholder,
  onChange,
  error,
}: SelectFieldProps) {
  const id = useId();
  const errorId = `${id}-error`;
  return (
    <div className={styles.field}>
      <label className={styles.label} htmlFor={id}>
        {label}
      </label>
      <select
        id={id}
        className={styles.input}
        value={value === null ? '' : String(value)}
        aria-invalid={error !== undefined}
        aria-describedby={error === undefined ? undefined : errorId}
        onChange={(event) =>
          onChange(event.target.value === '' ? null : Number(event.target.value))
        }
      >
        <option value="">{placeholder}</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {error !== undefined && (
        <p id={errorId} className={styles.error}>
          {error}
        </p>
      )}
    </div>
  );
}
