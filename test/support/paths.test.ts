import { paths, routeOf } from '../../src/support/paths';

describe('routeOf', () => {
  it.each([
    ['/', { view: 'participants' }],
    ['/participants/p-1', { view: 'participant', participantId: 'p-1' }],
    ['/participants/p-1/capture', { view: 'capture', participantId: 'p-1' }],
    [
      '/participants/p-1/captures/c-9',
      { view: 'analysis', participantId: 'p-1', captureId: 'c-9' },
    ],
  ])('reads %s', (path, route) => {
    expect(routeOf(path)).toEqual(route);
  });

  it.each([
    '/nowhere',
    '/participants',
    '/participants/p-1/other',
    '/participants/p-1/captures',
    '/capture/p-1',
    '//',
  ])('shows the participants for the unknown path %s', (path) => {
    expect(routeOf(path)).toEqual({ view: 'participants' });
  });

  it('round-trips every path, whatever characters an identifier has', () => {
    for (const id of ['p-1', 'a b/c', 'ünï', '100%']) {
      expect(routeOf(paths.participant(id))).toEqual({ view: 'participant', participantId: id });
      expect(routeOf(paths.capture(id))).toEqual({ view: 'capture', participantId: id });
      expect(routeOf(paths.analysis(id, `${id}-c`))).toEqual({
        view: 'analysis',
        participantId: id,
        captureId: `${id}-c`,
      });
    }
  });
});
