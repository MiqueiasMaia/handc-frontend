/** The address of each view. The URL holds the view, so these are the only places a path is written. */
export const paths = {
  participants: () => '/',
  participant: (id: string) => `/participants/${encodeURIComponent(id)}`,
  capture: (participantId: string) => `/participants/${encodeURIComponent(participantId)}/capture`,
  analysis: (participantId: string, captureId: string) =>
    `/participants/${encodeURIComponent(participantId)}/captures/${encodeURIComponent(captureId)}`,
};

/** The view a path names, with the identifiers it carries; `null` for a path that names none. */
export type Route =
  | { readonly view: 'participants' }
  | { readonly view: 'participant'; readonly participantId: string }
  | { readonly view: 'capture'; readonly participantId: string }
  | { readonly view: 'analysis'; readonly participantId: string; readonly captureId: string };

/** Reads a path into a {@link Route}; anything unknown is the participants list. */
export function routeOf(path: string): Route {
  const part = '([^/]+)';
  const analysis = new RegExp(`^/participants/${part}/captures/${part}$`).exec(path);
  if (analysis?.[1] !== undefined && analysis[2] !== undefined) {
    return {
      view: 'analysis',
      participantId: decodeURIComponent(analysis[1]),
      captureId: decodeURIComponent(analysis[2]),
    };
  }
  const capture = new RegExp(`^/participants/${part}/capture$`).exec(path);
  if (capture?.[1] !== undefined)
    return { view: 'capture', participantId: decodeURIComponent(capture[1]) };
  const participant = new RegExp(`^/participants/${part}$`).exec(path);
  if (participant?.[1] !== undefined)
    return { view: 'participant', participantId: decodeURIComponent(participant[1]) };
  return { view: 'participants' };
}
