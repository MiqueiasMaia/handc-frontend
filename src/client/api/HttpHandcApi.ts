import { captureBody } from './captureBody';
import type { HandcApi } from './HandcApi';
import {
  ApiError,
  type CaptureAnalysis,
  type CaptureListItem,
  type CaptureRecord,
  type Participant,
  type ParticipantPage,
} from './types';

/** Talks to the backend under `/api` (the dev server and the production proxy both forward it). */
export class HttpHandcApi implements HandcApi {
  constructor(
    private readonly getToken: () => Promise<string | null>,
    private readonly fetchFn: typeof fetch = (...args) => fetch(...args),
    private readonly base = '/api',
  ) {}

  registerParticipant: HandcApi['registerParticipant'] = (baseline) =>
    this.send<Participant>('POST', '/participants', baseline).then((r) => r.body);

  listParticipants: HandcApi['listParticipants'] = async (query) => {
    const params = new URLSearchParams({
      limit: String(query.limit),
      offset: String(query.offset),
    });
    if (query.q !== undefined && query.q.trim() !== '') params.set('q', query.q.trim());
    if (query.encephalopathy !== undefined)
      params.set('encephalopathy', String(query.encephalopathy));
    return (await this.send<ParticipantPage>('GET', `/participants?${params.toString()}`)).body;
  };

  listCaptures: HandcApi['listCaptures'] = async (participantId) =>
    (
      await this.send<{ captures: CaptureListItem[] }>(
        'GET',
        `/participants/${encodeURIComponent(participantId)}/captures`,
      )
    ).body.captures;

  analyzeCapture: HandcApi['analyzeCapture'] = async (captureId, window = {}) => {
    const query = new URLSearchParams();
    if (window.skipStart !== undefined) query.set('skipStart', String(window.skipStart));
    if (window.skipEnd !== undefined) query.set('skipEnd', String(window.skipEnd));
    const text = query.toString();
    return (
      await this.send<CaptureAnalysis>(
        'GET',
        `/captures/${encodeURIComponent(captureId)}/analysis${text === '' ? '' : `?${text}`}`,
      )
    ).body;
  };

  getParticipant: HandcApi['getParticipant'] = async (id) => {
    try {
      return (await this.send<Participant>('GET', `/participants/${encodeURIComponent(id)}`)).body;
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) return null;
      throw error;
    }
  };

  recordCapture: HandcApi['recordCapture'] = async (input) => {
    const { status, body } = await this.send<CaptureRecord>(
      'PUT',
      `/captures/${encodeURIComponent(input.captureId)}`,
      captureBody(input),
    );
    return { record: body, alreadyRecorded: status === 200 };
  };

  private async send<T>(
    method: string,
    path: string,
    body?: unknown,
  ): Promise<{ status: number; body: T }> {
    const token = await this.getToken();
    if (token === null) throw new ApiError(401, 'unauthenticated');
    let response: Response;
    try {
      response = await this.fetchFn(`${this.base}${path}`, {
        method,
        headers: {
          authorization: `Bearer ${token}`,
          ...(body === undefined ? {} : { 'content-type': 'application/json' }),
        },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      });
    } catch {
      throw new ApiError(0, 'network');
    }
    if (!response.ok) {
      const payload = (await response.json().catch(() => ({}))) as { error?: string };
      throw new ApiError(response.status, payload.error ?? 'error');
    }
    return { status: response.status, body: (await response.json()) as T };
  }
}
