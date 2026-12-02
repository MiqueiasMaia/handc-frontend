import { trackedFrameOf, type LeapFrame } from './leapFrame';
import type { Sensor } from './SensorPort';
// The package's own browser bundle, as a URL. `leapjs` itself requires Node's `events`, which Vite does not
// give the browser (the page then fails to start). The bundle carries its dependencies, but it is written to
// run as a classic <script> that sets the global `Leap`, so it is loaded as one rather than imported.
import leapBundleUrl from 'leapjs/leap-0.6.4.js?url';

/** What the bundle puts on `globalThis`. */
interface LeapGlobal {
  Controller: new (options?: {
    enableGestures?: boolean;
    checkVersion?: boolean;
  }) => LeapController;
}

interface LeapController {
  on(event: string, handler: () => void): void;
  loop(handler: (frame: LeapFrame) => void): void;
  disconnect(): void;
}

let loading: Promise<LeapGlobal> | null = null;

/** Loads the Leap bundle once; every caller shares the same load. */
function loadLeap(): Promise<LeapGlobal> {
  const present = (globalThis as { Leap?: LeapGlobal }).Leap;
  if (present !== undefined) return Promise.resolve(present);
  loading ??= new Promise<LeapGlobal>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = leapBundleUrl;
    script.onload = () => {
      const loaded = (globalThis as { Leap?: LeapGlobal }).Leap;
      if (loaded === undefined) reject(new Error('the Leap bundle did not define Leap'));
      else resolve(loaded);
    };
    script.onerror = () => reject(new Error('the Leap bundle could not be loaded'));
    document.head.appendChild(script);
  }).catch((error: unknown) => {
    loading = null; // a later connect may try again
    throw error;
  });
  return loading;
}

/**
 * The real Leap Motion, through `leapjs`, which talks to the Leap service running on the
 * computer (a WebSocket on the loopback). The connection stays as it was in the legacy app.
 */
export class LeapJsSensor implements Sensor {
  connect: Sensor['connect'] = ({ onFrame, onStatus }) => {
    onStatus('connecting');
    let stopped = false;
    let controller: LeapController | null = null;
    loadLeap().then(
      (Leap) => {
        if (stopped) return;
        // No vendor dialog: `leapjs` would draw an "upgrade" banner over the page when it dislikes the service version.
        controller = new Leap.Controller({ enableGestures: false, checkVersion: false });
        controller.on('connect', () => onStatus('connected'));
        controller.on('deviceStopped', () => onStatus('disconnected'));
        controller.on('disconnect', () => onStatus('disconnected'));
        controller.loop((frame) => {
          onFrame(frame.hands.length === 0 ? null : trackedFrameOf(frame));
        });
      },
      () => {
        if (!stopped) onStatus('disconnected');
      },
    );
    return () => {
      stopped = true;
      controller?.disconnect();
    };
  };
}
