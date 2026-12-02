/** The clinical baseline, as the backend takes it. There is no name (decision D3). */
export interface Baseline {
  readonly age: number;
  readonly gender: number;
  readonly dexterity: number;
  readonly education: number;
  readonly encephalopathy: number;
  readonly pastEncephalopathy: string;
  readonly child: string;
  readonly meld: string;
  readonly cause: number;
}

/** A participant as the backend returns it, known by the study id only. */
export interface Participant {
  readonly id: string;
  readonly studyId: string;
  readonly baseline: Baseline;
  readonly registeredBy: string;
  readonly registeredAt: string;
}

/** What the backend keeps about a stored capture. */
export interface CaptureRecord {
  readonly id: string;
  readonly participantId: string;
  readonly frameCount: number;
  readonly framesSha256: string;
}

/** The backend refused or could not be reached; `code` is the backend's error code, or `network`. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
  ) {
    super(`${status} ${code}`);
    this.name = 'ApiError';
  }
}
