/** The side of the body a series belongs to. `d` is right (direita), `e` is left (esquerda). */
export type Side = 'right' | 'left';

/** What a series measures. */
export type SeriesKind =
  | 'thumbDirection'
  | 'indexDirection'
  | 'middleDirection'
  | 'ringDirection'
  | 'pinkyDirection'
  | 'palmDirection'
  | 'palmPosition'
  | 'palmVelocity';

/** The unit of a series' x, y, z values. */
export type SeriesUnit = 'unit-vector' | 'mm' | 'mm/s';

/** Describes one of the 16 series a capture holds. */
export interface SeriesDefinition {
  readonly code: SeriesCode;
  readonly side: Side;
  readonly kind: SeriesKind;
  readonly unit: SeriesUnit;
}

const KINDS: readonly [string, SeriesKind, SeriesUnit][] = [
  ['1', 'thumbDirection', 'unit-vector'],
  ['2', 'indexDirection', 'unit-vector'],
  ['3', 'middleDirection', 'unit-vector'],
  ['4', 'ringDirection', 'unit-vector'],
  ['5', 'pinkyDirection', 'unit-vector'],
  ['d', 'palmDirection', 'unit-vector'],
  ['p', 'palmPosition', 'mm'],
  ['v', 'palmVelocity', 'mm/s'],
];

/**
 * The 16 series codes, in the legacy column order that the analysis scripts
 * depend on: right hand first (`d1`..`dv`), then left (`e1`..`ev`).
 */
export const SERIES_CODES = [
  'd1',
  'd2',
  'd3',
  'd4',
  'd5',
  'dd',
  'dp',
  'dv',
  'e1',
  'e2',
  'e3',
  'e4',
  'e5',
  'ed',
  'ep',
  'ev',
] as const;

/** One of the 16 series codes. */
export type SeriesCode = (typeof SERIES_CODES)[number];

/** The catalog of all series, in {@link SERIES_CODES} order. */
export const SERIES: readonly SeriesDefinition[] = (['d', 'e'] as const).flatMap((prefix) =>
  KINDS.map(([suffix, kind, unit]) => ({
    code: `${prefix}${suffix}` as SeriesCode,
    side: prefix === 'd' ? ('right' as const) : ('left' as const),
    kind,
    unit,
  })),
);
