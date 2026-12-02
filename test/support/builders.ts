import type { HandPose, TrackedFrame } from '../../src/domain/captureSession';
import type { Vec3 } from '../../src/domain/Frame';

const v = (n: number, k: number): Vec3 => ({ x: n + k, y: n * 2 + k, z: n * 3 + k });

/** A hand whose every series is distinct, so a mix-up between hands or series shows. */
export function hand(side: 'right' | 'left', n: number): HandPose {
  const base = side === 'right' ? 0 : 1000;
  return {
    side,
    samples: {
      '1': v(n, base + 1),
      '2': v(n, base + 2),
      '3': v(n, base + 3),
      '4': v(n, base + 4),
      '5': v(n, base + 5),
      d: v(n, base + 6),
      p: v(n, base + 7),
      v: v(n, base + 8),
    },
  };
}

/** Both hands tracked at sensor time `timeUs`. */
export const both = (timeUs: number): TrackedFrame => ({
  timeUs,
  hands: [hand('right', timeUs), hand('left', timeUs)],
});

export const at = (seconds: number): Date => new Date(Date.UTC(2026, 11, 2, 10, 0, seconds));
