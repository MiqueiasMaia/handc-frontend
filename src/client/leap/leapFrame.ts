import type { HandPose, TrackedFrame } from '../../domain/captureSession';
import type { Vec3 } from '../../domain/Frame';

type Triple = readonly [number, number, number] | readonly number[];

/** The part of a `leapjs` hand the app reads. */
export interface LeapHand {
  readonly type: string;
  readonly thumb: { readonly direction: Triple };
  readonly indexFinger: { readonly direction: Triple };
  readonly middleFinger: { readonly direction: Triple };
  readonly ringFinger: { readonly direction: Triple };
  readonly pinky: { readonly direction: Triple };
  readonly direction: Triple;
  readonly palmPosition: Triple;
  readonly palmVelocity: Triple;
}

/** The part of a `leapjs` frame the app reads. `timestamp` is in microseconds. */
export interface LeapFrame {
  readonly timestamp: number;
  readonly hands: readonly LeapHand[];
}

function vec(triple: Triple): Vec3 {
  const [x, y, z] = triple;
  return { x: x ?? NaN, y: y ?? NaN, z: z ?? NaN };
}

function poseOf(hand: LeapHand): HandPose | null {
  if (hand.type !== 'right' && hand.type !== 'left') return null;
  return {
    side: hand.type,
    samples: {
      '1': vec(hand.thumb.direction),
      '2': vec(hand.indexFinger.direction),
      '3': vec(hand.middleFinger.direction),
      '4': vec(hand.ringFinger.direction),
      '5': vec(hand.pinky.direction),
      d: vec(hand.direction),
      p: vec(hand.palmPosition),
      v: vec(hand.palmVelocity),
    },
  };
}

/**
 * Reads a `leapjs` frame into the app's own shape. Values are copied, never altered:
 * the legacy app pushed the timestamp onto the Leap's own arrays, which changed the
 * sensor's objects and made every sample four numbers long.
 *
 * A hand whose side is unknown is left out, so the frame then fails the two-hands rule.
 */
export function trackedFrameOf(frame: LeapFrame): TrackedFrame {
  const hands = frame.hands.map(poseOf).filter((h): h is HandPose => h !== null);
  return { timeUs: frame.timestamp, hands: hands.length === frame.hands.length ? hands : [] };
}
