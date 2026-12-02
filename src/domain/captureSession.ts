import type { Frame, Vec3 } from './Frame';
import { SERIES_CODES, type SeriesCode } from './series';

/** One hand as the sensor reports it: its side and the eight series it contributes. */
export interface HandPose {
  readonly side: 'right' | 'left';
  /** Keyed by the kind suffix: `1`..`5`, `d`, `p`, `v` (see `SERIES`). */
  readonly samples: Readonly<Record<'1' | '2' | '3' | '4' | '5' | 'd' | 'p' | 'v', Vec3>>;
}

/** What the sensor saw at one instant. */
export interface TrackedFrame {
  /** The sensor's time in microseconds. */
  readonly timeUs: number;
  readonly hands: readonly HandPose[];
}

/** Where a capture is. */
export type CaptureState =
  | { readonly status: 'idle' }
  | {
      readonly status: 'capturing';
      readonly target: number;
      readonly frames: readonly Frame[];
      /** When the first frame of the current uninterrupted run arrived. */
      readonly startedAt: Date | null;
      /** How many times tracking was lost and the run began again. */
      readonly restarts: number;
    }
  | { readonly status: 'finished'; readonly frames: readonly Frame[]; readonly startedAt: Date };

/** What can happen to a capture. */
export type CaptureEvent =
  | { readonly type: 'start'; readonly target: number }
  | { readonly type: 'stop' }
  | { readonly type: 'tracking'; readonly frame: TrackedFrame | null; readonly at: Date };

/** The capture length the legacy app used; now only a default. */
export const DEFAULT_TARGET_FRAMES = 600;

/** The state before anything starts. */
export const IDLE: CaptureState = { status: 'idle' };

/**
 * Joins the right and the left hand into the 16 series of one frame, or `null` when the
 * sensor does not show exactly one right and one left hand.
 *
 * The legacy app filled the series by each hand's side but only checked that two hands
 * were present, so two right hands left the left series empty and broke the upload.
 */
export function toFrame(tracked: TrackedFrame): Frame | null {
  if (tracked.hands.length !== 2) return null;
  const right = tracked.hands.find((h) => h.side === 'right');
  const left = tracked.hands.find((h) => h.side === 'left');
  if (right === undefined || left === undefined) return null;
  const samples = {} as Record<SeriesCode, Vec3>;
  for (const code of SERIES_CODES) {
    const hand = code.startsWith('d') ? right : left;
    samples[code] = hand.samples[code.slice(1) as keyof HandPose['samples']];
  }
  return { timeUs: tracked.timeUs, samples };
}

/**
 * The capture's rules, as a pure function (the clock arrives in the event).
 *
 * - `start` begins a run of `target` frames; a target under 2 or not whole is ignored.
 * - A frame with exactly one right and one left hand is kept; reaching the target finishes.
 * - Losing a hand (or any other tracking that is not a valid pair), or a time that goes
 *   backwards, **discards the run and begins again** (legacy rule), counted in `restarts`.
 * - The same sensor time twice is the same frame: ignored, not a loss.
 * - `stop` discards everything. Nothing is sent from here; finishing hands the frames over.
 */
export function captureReducer(state: CaptureState, event: CaptureEvent): CaptureState {
  switch (event.type) {
    case 'start':
      if (!Number.isInteger(event.target) || event.target < 2) return state;
      return {
        status: 'capturing',
        target: event.target,
        frames: [],
        startedAt: null,
        restarts: 0,
      };
    case 'stop':
      return IDLE;
    case 'tracking': {
      if (state.status !== 'capturing') return state;
      const frame = event.frame === null ? null : toFrame(event.frame);
      const last = state.frames[state.frames.length - 1];
      if (frame === null || (last !== undefined && frame.timeUs < last.timeUs)) {
        return state.frames.length === 0
          ? state
          : { ...state, frames: [], startedAt: null, restarts: state.restarts + 1 };
      }
      if (last !== undefined && frame.timeUs === last.timeUs) return state;
      const frames = [...state.frames, frame];
      const startedAt = state.startedAt ?? event.at;
      return frames.length >= state.target
        ? { status: 'finished', frames, startedAt }
        : { ...state, frames, startedAt };
    }
  }
}
