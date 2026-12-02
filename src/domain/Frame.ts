import type { SeriesCode } from './series';

/** A three-component sample. Direction vectors are unit vectors; see `SERIES`. */
export interface Vec3 {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/**
 * One tracked instant: the sensor's own time and the 16 samples. The time is
 * kept in microseconds, exactly as the Leap reports it; nothing is converted
 * or discarded in the raw record (decision D11).
 */
export interface Frame {
  readonly timeUs: number;
  readonly samples: Readonly<Record<SeriesCode, Vec3>>;
}
