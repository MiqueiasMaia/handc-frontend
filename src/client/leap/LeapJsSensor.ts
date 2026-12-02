import Leap from 'leapjs';
import { trackedFrameOf } from './leapFrame';
import type { Sensor } from './SensorPort';

/**
 * The real Leap Motion, through `leapjs`, which talks to the Leap service running on the
 * computer (a WebSocket on the loopback). The connection stays as it was in the legacy app.
 */
export class LeapJsSensor implements Sensor {
  connect: Sensor['connect'] = ({ onFrame, onStatus }) => {
    onStatus('connecting');
    const controller = new Leap.Controller({ enableGestures: false });
    controller.on('connect', () => onStatus('connected'));
    controller.on('deviceStopped', () => onStatus('disconnected'));
    controller.on('disconnect', () => onStatus('disconnected'));
    controller.loop((frame) => {
      onFrame(frame.hands.length === 0 ? null : trackedFrameOf(frame));
    });
    return () => controller.disconnect();
  };
}
