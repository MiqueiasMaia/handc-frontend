import type { ActionButtonDisabledProps } from './ActionButton';

/**
 * The `disabled` props of an `ActionButton`: disabled with its reason when `reason` is a text,
 * enabled when it is `null`. A disabled button always says why.
 */
export function disabledWhen(reason: string | null): ActionButtonDisabledProps {
  return reason === null ? { disabled: false } : { disabled: true, disabledReason: reason };
}
