import { useId } from 'react';
import styles from './TextField.module.css';

/** Props for {@link TextField}. */
export interface TextFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: 'text' | 'number' | 'email' | 'password';
  disabled?: boolean;
  autoComplete?: string;
  /** Shown under the field and announced with it; its presence marks the field invalid. */
  error?: string;
  min?: number;
  max?: number;
}

/** A labelled text input; the label is always visible and tied to the input. */
export function TextField({
  label,
  value,
  onChange,
  type = 'text',
  disabled = false,
  autoComplete,
  error,
  min,
  max,
}: TextFieldProps) {
  const id = useId();
  const errorId = `${id}-error`;
  return (
    <div className={styles.field}>
      <label className={styles.label} htmlFor={id}>
        {label}
      </label>
      <input
        id={id}
        className={styles.input}
        type={type}
        value={value}
        disabled={disabled}
        autoComplete={autoComplete}
        min={min}
        max={max}
        aria-invalid={error !== undefined}
        aria-describedby={error === undefined ? undefined : errorId}
        onChange={(event) => onChange(event.target.value)}
      />
      {error !== undefined && (
        <p id={errorId} className={styles.error}>
          {error}
        </p>
      )}
    </div>
  );
}
