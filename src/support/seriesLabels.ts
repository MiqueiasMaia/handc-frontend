import type { TFunction } from 'i18next';
import { SERIES, type SeriesCode } from '../domain/series';

/**
 * A series' name for a person: `Mão direita · Polegar (direção)`, or without the hand when the chart already
 * says which hand it is about.
 */
export function seriesName(code: SeriesCode, t: TFunction, withHand = true): string {
  const series = SERIES.find((s) => s.code === code);
  if (series === undefined) return code;
  const kind = t(`series.kind.${series.kind}`);
  return withHand ? `${t(`series.side.${series.side}`)} · ${kind}` : kind;
}

/** A series' unit, written out. */
export function unitName(code: SeriesCode, t: TFunction): string {
  return t(`series.unit.${SERIES.find((s) => s.code === code)?.unit ?? 'mm'}`);
}
