import { captureBody } from '../../src/client/api/captureBody';
import { HttpHandcApi } from '../../src/client/api/HttpHandcApi';
import { ApiError } from '../../src/client/api/types';
import { SERIES_CODES } from '../../src/domain/series';
import { toFrame } from '../../src/domain/captureSession';
import { at, both } from '../support/builders';

const frame = (t: number) => {
  const f = toFrame(both(t));
  if (f === null) throw new Error('fixture');
  return f;
};

interface Call {
  url: string;
  init: RequestInit;
}

function api(respond: () => Response, token: string | null = 'tok') {
  const calls: Call[] = [];
  const fetchFake = ((url: string, init: RequestInit) => {
    calls.push({ url, init });
    return Promise.resolve(respond());
  }) as unknown as typeof fetch;
  return { calls, client: new HttpHandcApi(() => Promise.resolve(token), fetchFake) };
}
/** jsdom has no `Response`; the client only reads `ok`, `status` and `json()`. */
const reply = (status: number, body: unknown) => (): Response =>
  ({ ok: status >= 200 && status < 300, status, json: () => Promise.resolve(body) }) as Response;

describe('captureBody', () => {
  it('has t and the 16 series as [x, y, z], and never says who recorded it', () => {
    const body = captureBody({ participantId: 'p-1', startedAt: at(1), frames: [frame(10)] }) as {
      participantId: string;
      startedAt: string;
      frames: Record<string, unknown>[];
    };

    expect(Object.keys(body).sort()).toEqual(['frames', 'participantId', 'startedAt']);
    expect(body.startedAt).toBe('2026-12-02T10:00:01.000Z');
    expect(Object.keys(body.frames[0] ?? {}).sort()).toEqual(['t', ...SERIES_CODES].sort());
    expect(body.frames[0]?.dp).toHaveLength(3);
  });
});

describe('HttpHandcApi', () => {
  it('sends the staff member’s token on every call', async () => {
    const { client, calls } = api(reply(200, { id: 'p-1' }));

    await client.getParticipant('p-1');

    expect(calls[0]?.url).toBe('/api/participants/p-1');
    expect(calls[0]?.init.headers).toMatchObject({ authorization: 'Bearer tok' });
  });

  it('does not call the backend without a token', async () => {
    const { client, calls } = api(reply(200, {}), null);

    await expect(client.getParticipant('p-1')).rejects.toMatchObject({ status: 401 });
    expect(calls).toHaveLength(0);
  });

  it('answers null for an unknown participant', async () => {
    const { client } = api(reply(404, { error: 'participant-not-found' }));

    expect(await client.getParticipant('x')).toBeNull();
  });

  it('PUTs a capture and tells a repeat (200) from a first recording (201)', async () => {
    const first = api(reply(201, { id: 'capture-0001' }));
    const again = api(reply(200, { id: 'capture-0001' }));
    const input = {
      captureId: 'capture-0001',
      participantId: 'p-1',
      startedAt: at(1),
      frames: [frame(10), frame(20)],
    };

    expect((await first.client.recordCapture(input)).alreadyRecorded).toBe(false);
    expect((await again.client.recordCapture(input)).alreadyRecorded).toBe(true);
    expect(first.calls[0]?.init.method).toBe('PUT');
    expect(first.calls[0]?.url).toBe('/api/captures/capture-0001');
  });

  it('turns a refusal into an ApiError carrying the backend’s code', async () => {
    const { client } = api(reply(409, { error: 'capture-conflict' }));

    await expect(
      client.recordCapture({
        captureId: 'capture-0001',
        participantId: 'p',
        startedAt: at(0),
        frames: [],
      }),
    ).rejects.toEqual(expect.objectContaining({ status: 409, code: 'capture-conflict' }));
  });

  it('turns a network failure into ApiError "network"', async () => {
    const client = new HttpHandcApi(
      () => Promise.resolve('tok'),
      () => Promise.reject(new TypeError('offline')),
    );

    await expect(client.registerParticipant({} as never)).rejects.toBeInstanceOf(ApiError);
    await expect(client.registerParticipant({} as never)).rejects.toMatchObject({
      code: 'network',
    });
  });
});
