import type {
  Baseline,
  CaptureAnalysis,
  CaptureListItem,
  CaptureRecord,
  Participant,
  ParticipantPage,
  ParticipantQuery,
} from './types';
import type { Frame } from '../../domain/Frame';

/** The backend, as the screens need it. Every call carries the signed-in staff member's token. */
export interface HandcApi {
  registerParticipant(baseline: Baseline): Promise<Participant>;
  getParticipant(id: string): Promise<Participant | null>;
  /** A page of participants, the most recently registered first, narrowed by a search and a class. */
  listParticipants(query: ParticipantQuery): Promise<ParticipantPage>;
  /** A participant's captures, the most recently started first. */
  listCaptures(participantId: string): Promise<readonly CaptureListItem[]>;
  /**
   * A capture's dispersion and DAB per series. Either end of the window may be left out: the backend then uses
   * its default (a twelfth of the capture at each end).
   */
  analyzeCapture(
    captureId: string,
    window?: { skipStart?: number; skipEnd?: number },
  ): Promise<CaptureAnalysis>;
  /** Sends a capture under a client-chosen id; sending it again is safe. */
  recordCapture(input: {
    captureId: string;
    participantId: string;
    startedAt: Date;
    frames: readonly Frame[];
  }): Promise<{ record: CaptureRecord; alreadyRecorded: boolean }>;
}
