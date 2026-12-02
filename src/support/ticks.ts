/** Axis ticks for a data range, and the range widened to the first and last tick. */
export interface Ticks {
  readonly ticks: readonly number[];
  readonly min: number;
  readonly max: number;
}

/** The "nice" number (1, 2 or 5 times a power of ten) at or above `value` (rounded when `round`: the nearest). */
function niceNumber(value: number, round: boolean): number {
  const exponent = Math.floor(Math.log10(value));
  const fraction = value / 10 ** exponent;
  let nice: number;
  if (round) nice = fraction < 1.5 ? 1 : fraction < 3 ? 2 : fraction < 7 ? 5 : 10;
  else nice = fraction <= 1 ? 1 : fraction <= 2 ? 2 : fraction <= 5 ? 5 : 10;
  return nice * 10 ** exponent;
}

/**
 * About `target` round ticks covering `min` to `max`. A range of no width is opened to one with width, and
 * anything that is not a finite number gives 0 to 1, so a chart always has an axis to draw.
 */
export function niceTicks(min: number, max: number, target = 5): Ticks {
  if (!Number.isFinite(min) || !Number.isFinite(max)) return { ticks: [0, 1], min: 0, max: 1 };
  let low = Math.min(min, max);
  let high = Math.max(min, max);
  if (low === high) {
    if (low === 0) high = 1;
    else {
      const pad = Math.abs(low) * 0.1;
      low -= pad;
      high += pad;
    }
  }
  const step = niceNumber(niceNumber(high - low, false) / Math.max(1, target - 1), true);
  const first = Math.floor(low / step) * step;
  const last = Math.ceil(high / step) * step;
  const decimals = Math.max(0, -Math.floor(Math.log10(step)));
  const ticks: number[] = [];
  for (let i = 0; first + i * step <= last + step / 2; i++)
    ticks.push(Number((first + i * step).toFixed(decimals)));
  return { ticks, min: ticks[0] ?? first, max: ticks[ticks.length - 1] ?? last };
}
