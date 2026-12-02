import { trackedFrameOf, type LeapFrame, type LeapHand } from '../../src/client/leap/leapFrame';

const finger = (n: number) => ({ direction: Object.freeze([n, n + 0.5, n + 0.25]) });
const leapHand = (type: string, n: number): LeapHand =>
  Object.freeze({
    type,
    thumb: finger(n + 1),
    indexFinger: finger(n + 2),
    middleFinger: finger(n + 3),
    ringFinger: finger(n + 4),
    pinky: finger(n + 5),
    direction: Object.freeze([n + 6, 0, 0]),
    palmPosition: Object.freeze([n + 7, 0, 0]),
    palmVelocity: Object.freeze([n + 8, 0, 0]),
  });

describe('trackedFrameOf', () => {
  it('reads each hand’s eight series and the time in microseconds', () => {
    const frame: LeapFrame = Object.freeze({
      timestamp: 123456,
      hands: Object.freeze([leapHand('right', 0), leapHand('left', 100)]),
    });

    const tracked = trackedFrameOf(frame);

    expect(tracked.timeUs).toBe(123456);
    expect(tracked.hands.map((h) => h.side)).toEqual(['right', 'left']);
    expect(tracked.hands[0]?.samples['1']).toEqual({ x: 1, y: 1.5, z: 1.25 });
    expect(tracked.hands[0]?.samples.p).toEqual({ x: 7, y: 0, z: 0 });
    expect(tracked.hands[1]?.samples.v).toEqual({ x: 108, y: 0, z: 0 });
  });

  it('never alters the sensor’s own arrays (the legacy app pushed the timestamp onto them)', () => {
    const hand = leapHand('right', 0);
    trackedFrameOf({ timestamp: 1, hands: [hand] }); // frozen inputs would throw on a push

    expect(hand.palmPosition).toHaveLength(3);
  });

  it('leaves the frame without hands when a side is unknown, so it fails the two-hands rule', () => {
    const tracked = trackedFrameOf({
      timestamp: 1,
      hands: [leapHand('right', 0), leapHand('unknown', 1)],
    });

    expect(tracked.hands).toEqual([]);
  });
});
