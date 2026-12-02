import type { HandcApi } from '../../src/client/api/HandcApi';
import { ApiError, type Baseline, type Participant } from '../../src/client/api/types';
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

/** An in-memory backend; each behaviour can be changed by the test. */
export class FakeApi implements HandcApi {
  participants: Participant[] = [];
  registered: Baseline[] = [];
  listCalls: { limit: number; offset: number }[] = [];
  captureCalls: CaptureCall[] = [];
  listError = false;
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

  listParticipants: HandcApi['listParticipants'] = (page) => {
    this.listCalls.push(page);
    if (this.listError) return Promise.reject(new ApiError(0, 'network'));
    return Promise.resolve(this.participants.slice(page.offset, page.offset + page.limit));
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
