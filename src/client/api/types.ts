import type { SeriesCode } from '../../domain/series';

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

/** A page of participants, with what a list screen needs around it. */
export interface ParticipantPage {
  readonly participants: readonly Participant[];
  /** How many participants the query matches, whatever the page. */
  readonly total: number;
  /** For every encephalopathy class, how many participants the search alone matches (what its chip would give). */
  readonly counts: Readonly<Record<number, number>>;
}

/** What narrows and pages the participants list. */
export interface ParticipantQuery {
  readonly limit: number;
  readonly offset: number;
  /** Part of the study identifier. */
  readonly q?: string;
  /** Only this encephalopathy class. */
  readonly encephalopathy?: number;
}

/** One of a participant's captures, as the list shows it. */
export interface CaptureListItem {
  readonly id: string;
  readonly startedAt: string;
  readonly frameCount: number;
  readonly recordedAt: string;
}

/** What one series comes to: its dispersion (x, y of every frame) and its DAB over the kept frames. */
export interface SeriesAnalysis {
  readonly x: readonly number[];
  readonly y: readonly number[];
  /** The DAB of the kept frames, from `window.skipStart` onwards. */
  readonly dab: readonly number[];
  readonly summary: { readonly median: number; readonly mean: number; readonly max: number };
  /** The same DAB divided by the time between the two frames it spans (distance per second). */
  readonly perSecond: { readonly median: number; readonly mean: number; readonly max: number };
}

/** A capture analysed over a window. */
export interface CaptureAnalysis {
  readonly id: string;
  readonly participantId: string;
  readonly startedAt: string;
  readonly frameCount: number;
  readonly window: { readonly skipStart: number; readonly skipEnd: number };
  readonly timesUs: readonly number[];
  /** The time between the kept frames, in milliseconds: how regular the sampling was. */
  readonly intervalMs: { readonly median: number; readonly min: number; readonly max: number };
  readonly series: Readonly<Record<SeriesCode, SeriesAnalysis>>;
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
