/**
 * A dialog's summary line (decision 871 of `docs/console/proposals/visual-v3.md`): the parts chosen so far, joined by
 * " · "; `empty` while nothing is.
 */
export function summaryOf(
  parts: readonly (string | null | undefined | false)[],
  empty: string,
): string {
  const chosen = parts.filter(
    (part): part is string => typeof part === 'string' && part.trim() !== '',
  );
  return chosen.length > 0 ? chosen.join(' · ') : empty;
}
