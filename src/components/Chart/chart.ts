/** One series of a chart. */
export interface ChartSeries {
  readonly key: string;
  /** The legend's text and the series' name for assistive technology. */
  readonly label: string;
}

/** The dash patterns, one per series position, so the lines differ by more than colour. */
export const DASHES = ['', '6 3', '2 3', '8 3 2 3', '1 2', '10 2'] as const;

/** The CSS variable holding the colour of the series at `index` (cycling through the six). */
export const colorVar = (index: number): string => `var(--chart-${(index % 6) + 1})`;

/** The drawing area of every chart: a viewBox that scales to its container. */
export const FRAME = { width: 640, height: 280, left: 56, right: 14, top: 12, bottom: 38 } as const;
