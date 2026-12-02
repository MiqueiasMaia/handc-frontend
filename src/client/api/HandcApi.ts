import type { Baseline, CaptureRecord, Participant } from './types';
import type { Frame } from '../../domain/Frame';

/** The backend, as the screens need it. Every call carries the signed-in staff member's token. */
export interface HandcApi {
  registerParticipant(baseline: Baseline): Promise<Participant>;
  getParticipant(id: string): Promise<Participant | null>;
  /** A page of participants, the most recently registered first. */
  listParticipants(page: { limit: number; offset: number }): Promise<readonly Participant[]>;
  /** Sends a capture under a client-chosen id; sending it again is safe. */
  recordCapture(input: {
    captureId: string;
    participantId: string;
    startedAt: Date;
    frames: readonly Frame[];
  }): Promise<{ record: CaptureRecord; alreadyRecorded: boolean }>;
}
