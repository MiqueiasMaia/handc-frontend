import type { HandcApi } from '../../src/client/api/HandcApi';
import {
  ApiError,
  type Baseline,
  type CaptureAnalysis,
  type CaptureListItem,
  type Participant,
  type ParticipantQuery,
  type SeriesAnalysis,
} from '../../src/client/api/types';
import { SERIES_CODES, type SeriesCode } from '../../src/domain/series';
import type { SignInResult, StaffAuth } from '../../src/client/auth/StaffAuth';
import type { Sensor, SensorStatus } from '../../src/client/leap/SensorPort';
import type { TrackedFrame } from '../../src/domain/captureSession';
import type { Frame } from '../../src/domain/Frame';

export const baseline: Baseline = {
  age: 54,
  gender: 1,
  dexterity: 1,
  education: 4,
  encephalopathy: 3,
  pastEncephalopathy: 'no',
  child: 'B',
  meld: '14',
  cause: 3,
};

export const participant = (n: number): Participant => ({
  id: `p-${n}`,
  studyId: `HC-${String(n).padStart(4, '0')}`,
  baseline,
  registeredBy: 'staff-1',
  registeredAt: '2026-12-02T10:00:00.000Z',
});

/** A sensor the test drives by hand. */
export class FakeSensor implements Sensor {
  private handlers: Parameters<Sensor['connect']>[0] | null = null;
  connects = 0;
  stops = 0;

  connect: Sensor['connect'] = (handlers) => {
    this.connects++;
    this.handlers = handlers;
    return () => {
      this.stops++;
      this.handlers = null;
    };
  };

  status(status: SensorStatus): void {
    this.handlers?.onStatus(status);
  }

  frame(frame: TrackedFrame | null): void {
    this.handlers?.onFrame(frame);
  }
}

/** One recorded `recordCapture` call. */
export interface CaptureCall {
  captureId: string;
  participantId: string;
  startedAt: Date;
  frames: readonly Frame[];
}

/**
 * An analysis the tests can read by eye: series number i (in the catalog order) has the DAB `(i + 1) / 2` in every
 * kept frame, so its median, mean and maximum are all `(i + 1) / 2`, and its dispersion is x = frame + i, y = 2 * frame.
 */
export function analysisOf(
  captureId: string,
  frameCount: number,
  window: { skipStart: number; skipEnd: number },
  intervalMs: { median: number; min: number; max: number } = { median: 10, min: 10, max: 10 },
): CaptureAnalysis {
  const kept = frameCount - window.skipStart - window.skipEnd;
  const series = {} as Record<SeriesCode, SeriesAnalysis>;
  SERIES_CODES.forEach((code, i) => {
    const value = (i + 1) / 2;
    series[code] = {
      x: Array.from({ length: frameCount }, (_, frame) => frame + i),
      y: Array.from({ length: frameCount }, (_, frame) => 2 * frame),
      dab: Array.from({ length: kept }, () => value),
      summary: { median: value, mean: value, max: value },
      // Frames 10 ms apart: the distance per second is the DAB times 100.
      perSecond: { median: value * 100, mean: value * 100, max: value * 100 },
    };
  });
  return {
    id: captureId,
    participantId: 'p-1',
    startedAt: '2026-12-02T10:00:00.000Z',
    frameCount,
    window,
    timesUs: Array.from({ length: frameCount }, (_, frame) => 1_000_000 + frame * 10_000),
    intervalMs,
    series,
  };
}

/** An in-memory backend; each behaviour can be changed by the test. */
export class FakeApi implements HandcApi {
  participants: Participant[] = [];
  registered: Baseline[] = [];
  listCalls: ParticipantQuery[] = [];
  captureCalls: CaptureCall[] = [];
  listError = false;
  /** The captures of each participant, as the list returns them. */
  captures: Record<string, CaptureListItem[]> = {};
  /** The frame count of each capture the analysis knows; any other capture is unknown (404). */
  frameCounts: Record<string, number> = {};
  analysisCalls: {
    captureId: string;
    window: { skipStart?: number; skipEnd?: number } | undefined;
  }[] = [];
  analysisError: ApiError | null = null;
  /** The interval summary a capture's analysis reports; 10 ms steady when not set. */
  intervals: Record<string, { median: number; min: number; max: number }> = {};
  /** Called for each recordCapture; throw to simulate a failure. */
  onRecord: (call: CaptureCall) => { alreadyRecorded: boolean } = () => ({
    alreadyRecorded: false,
  });

  registerParticipant: HandcApi['registerParticipant'] = (b) => {
    this.registered.push(b);
    const created = { ...participant(this.participants.length + 1), baseline: b };
    this.participants.unshift(created);
    return Promise.resolve(created);
  };

  getParticipant: HandcApi['getParticipant'] = (id) =>
    Promise.resolve(this.participants.find((p) => p.id === id) ?? null);

  /** Searches, filters, counts and pages as the backend does (D23, D24). */
  listParticipants: HandcApi['listParticipants'] = (query) => {
    this.listCalls.push(query);
    if (this.listError) return Promise.reject(new ApiError(0, 'network'));
    const matching = this.participants.filter(
      (p) => query.q === undefined || p.studyId.toLowerCase().includes(query.q.toLowerCase()),
    );
    const counts: Record<number, number> = Object.fromEntries(
      [1, 2, 3, 4, 5, 6, 8].map((code) => [code, 0]),
    );
    for (const p of matching)
      counts[p.baseline.encephalopathy] = (counts[p.baseline.encephalopathy] ?? 0) + 1;
    const chosen = matching.filter(
      (p) =>
        query.encephalopathy === undefined || p.baseline.encephalopathy === query.encephalopathy,
    );
    return Promise.resolve({
      participants: chosen.slice(query.offset, query.offset + query.limit),
      total: chosen.length,
      counts,
    });
  };

  listCaptures: HandcApi['listCaptures'] = (participantId) =>
    Promise.resolve(this.captures[participantId] ?? []);

  analyzeCapture: HandcApi['analyzeCapture'] = (captureId, window) => {
    this.analysisCalls.push({ captureId, window });
    if (this.analysisError !== null) return Promise.reject(this.analysisError);
    const frames = this.frameCounts[captureId];
    if (frames === undefined) return Promise.reject(new ApiError(404, 'capture-not-found'));
    const edge = Math.floor(frames / 12);
    const used = {
      skipStart: window?.skipStart ?? Math.max(1, edge),
      skipEnd: window?.skipEnd ?? edge,
    };
    if (used.skipStart < 1 || used.skipEnd < 0 || used.skipStart + used.skipEnd >= frames) {
      return Promise.reject(new ApiError(400, 'invalid-dab-window'));
    }
    return Promise.resolve(analysisOf(captureId, frames, used, this.intervals[captureId]));
  };

  recordCapture: HandcApi['recordCapture'] = (input) => {
    this.captureCalls.push(input);
    try {
      const { alreadyRecorded } = this.onRecord(input);
      return Promise.resolve({
        record: {
          id: input.captureId,
          participantId: input.participantId,
          frameCount: input.frames.length,
          framesSha256: 'x',
        },
        alreadyRecorded,
      });
    } catch (error) {
      return Promise.reject(error instanceof Error ? error : new Error('failed'));
    }
  };
}

/** Auth with a controllable session. */
export class FakeAuth implements StaffAuth {
  token: string | null;
  result: SignInResult = { kind: 'signedIn' };
  signIns: [string, string][] = [];
  private ended: (() => void) | null = null;

  constructor(token: string | null = 'tok') {
    this.token = token;
  }

  signIn: StaffAuth['signIn'] = (email, password) => {
    this.signIns.push([email, password]);
    if (this.result.kind === 'signedIn') this.token = 'tok';
    return Promise.resolve(this.result);
  };

  signOut: StaffAuth['signOut'] = () => {
    this.token = null;
    return Promise.resolve();
  };

  getAccessToken: StaffAuth['getAccessToken'] = () => Promise.resolve(this.token);

  currentStaff: StaffAuth['currentStaff'] = () =>
    Promise.resolve(this.token === null ? null : { name: 'Ana Souza' });

  onSessionEnded: StaffAuth['onSessionEnded'] = (callback) => {
    this.ended = callback;
    return () => {
      this.ended = null;
    };
  };

  endSession(): void {
    this.token = null;
    this.ended?.();
  }
}
