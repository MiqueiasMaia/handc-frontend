import type { TrackedFrame } from '../../domain/captureSession';

/** What the sensor link reports besides frames. */
export type SensorStatus = 'connecting' | 'connected' | 'disconnected';

/** The Leap Motion link, as the app needs it. */
export interface Sensor {
  /** Starts listening; `onFrame` gets every frame, `null` when nothing is tracked. Returns a stop function. */
  connect(handlers: {
    onFrame: (frame: TrackedFrame | null) => void;
    onStatus: (status: SensorStatus) => void;
  }): () => void;
}
