import type { Frame } from '../../domain/Frame';
import { SERIES_CODES } from '../../domain/series';

/**
 * The body of `PUT /captures/:id`: each frame as `{ t, d1: [x, y, z], ... }`, the same shape
 * as the backend's `frames.json`. Who recorded it is not sent: the backend takes it from the token.
 */
export function captureBody(input: {
  participantId: string;
  startedAt: Date;
  frames: readonly Frame[];
}): unknown {
  return {
    participantId: input.participantId,
    startedAt: input.startedAt.toISOString(),
    frames: input.frames.map((frame) => ({
      t: frame.timeUs,
      ...Object.fromEntries(
        SERIES_CODES.map((code) => {
          const v = frame.samples[code];
          return [code, [v.x, v.y, v.z]];
        }),
      ),
    })),
  };
}
