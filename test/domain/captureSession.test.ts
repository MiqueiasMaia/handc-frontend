import {
  captureReducer,
  DEFAULT_TARGET_FRAMES,
  IDLE,
  toFrame,
  type CaptureEvent,
  type CaptureState,
} from '../../src/domain/captureSession';
import { at, both, hand } from '../support/builders';

const run = (events: CaptureEvent[], from: CaptureState = IDLE): CaptureState =>
  events.reduce(captureReducer, from);

const track = (timeUs: number, seconds = 0): CaptureEvent => ({
  type: 'tracking',
  frame: both(timeUs),
  at: at(seconds),
});
const lost: CaptureEvent = { type: 'tracking', frame: null, at: at(0) };

describe('captureReducer', () => {
  it('keeps the legacy length as a default only', () => {
    expect(DEFAULT_TARGET_FRAMES).toBe(600);
  });

  it('starts empty and collects frames while both hands are tracked', () => {
    const state = run([{ type: 'start', target: 3 }, track(10), track(20)]);

    expect(state).toMatchObject({ status: 'capturing', target: 3, restarts: 0 });
    expect(state.status === 'capturing' && state.frames.map((f) => f.timeUs)).toEqual([10, 20]);
  });

  it('finishes at the target with the first frame’s arrival time, and takes no more frames', () => {
    const done = run([{ type: 'start', target: 3 }, track(10, 1), track(20, 2), track(30, 3)]);

    expect(done.status).toBe('finished');
    expect(done.status === 'finished' && done.startedAt).toEqual(at(1));
    expect(done.status === 'finished' && done.frames).toHaveLength(3);
    expect(run([track(40, 4)], done)).toBe(done); // a finished capture takes no more frames
  });

  it.each([0, 1, 2.5, NaN, -3])('ignores a start with the target %p', (target) => {
    expect(run([{ type: 'start', target }])).toBe(IDLE);
  });

  it('discards the run and begins again when a hand is lost, counting it', () => {
    const state = run([
      { type: 'start', target: 5 },
      track(10),
      track(20),
      { type: 'tracking', frame: { timeUs: 30, hands: [hand('right', 30)] }, at: at(0) },
      track(40, 4),
    ]);

    expect(state).toMatchObject({ status: 'capturing', restarts: 1, startedAt: at(4) });
    expect(state.status === 'capturing' && state.frames.map((f) => f.timeUs)).toEqual([40]);
  });

  it('counts a loss only when there was a run to lose', () => {
    const state = run([{ type: 'start', target: 5 }, lost, lost]);

    expect(state).toMatchObject({ status: 'capturing', restarts: 0 });
  });

  it('treats nothing tracked as a loss too', () => {
    const state = run([{ type: 'start', target: 5 }, track(10), lost]);

    expect(state).toMatchObject({ restarts: 1 });
    expect(state.status === 'capturing' && state.frames).toHaveLength(0);
  });

  it('does not accept two right hands (a legacy defect): that is a loss', () => {
    const twoRight = {
      type: 'tracking' as const,
      frame: { timeUs: 20, hands: [hand('right', 20), hand('right', 21)] },
      at: at(0),
    };

    const state = run([{ type: 'start', target: 5 }, track(10), twoRight]);

    expect(state).toMatchObject({ status: 'capturing', restarts: 1 });
  });

  it('ignores the same sensor time twice, as the same frame', () => {
    const state = run([{ type: 'start', target: 5 }, track(10), track(10), track(20)]);

    expect(state.status === 'capturing' && state.frames.map((f) => f.timeUs)).toEqual([10, 20]);
    expect(state).toMatchObject({ restarts: 0 });
  });

  it('treats a time that goes backwards as a loss', () => {
    const state = run([{ type: 'start', target: 5 }, track(20), track(10)]);

    expect(state).toMatchObject({ restarts: 1 });
  });

  it('stop discards everything', () => {
    expect(run([{ type: 'start', target: 5 }, track(10), { type: 'stop' }])).toBe(IDLE);
  });

  it('ignores tracking when no capture is running', () => {
    expect(run([track(10)])).toBe(IDLE);
  });
});

describe('toFrame', () => {
  it('puts the right hand in the d series and the left in the e series, whatever the order', () => {
    const frame = toFrame({ timeUs: 7, hands: [hand('left', 7), hand('right', 7)] });

    expect(frame?.samples.d1).toEqual(hand('right', 7).samples['1']);
    expect(frame?.samples.dp).toEqual(hand('right', 7).samples.p);
    expect(frame?.samples.e5).toEqual(hand('left', 7).samples['5']);
    expect(frame?.samples.ev).toEqual(hand('left', 7).samples.v);
  });

  it.each([
    ['no hand', []],
    ['one hand', [hand('right', 1)]],
    ['three hands', [hand('right', 1), hand('left', 1), hand('left', 2)]],
    ['two left hands', [hand('left', 1), hand('left', 2)]],
  ])('is null for %s', (_name, hands) => {
    expect(toFrame({ timeUs: 1, hands })).toBeNull();
  });
});
