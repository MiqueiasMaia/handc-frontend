/// <reference types="vite/client" />

/** Build-time settings this app reads (`src/main.tsx`). */
interface ImportMetaEnv {
  /** `'true'` selects the real WebSocket client; anything else, the fake. */
  readonly VITE_USE_REAL_CLIENT?: string;
  /** The backend's browser endpoint; `/console` on the page's own host by default. */
  readonly VITE_CONSOLE_URL?: string;
  /** The Supabase project's URL, for staff sign-in (decision 123). */
  readonly VITE_SUPABASE_URL?: string;
  /** The Supabase project's public (publishable, or legacy anon) key; never the secret one. */
  readonly VITE_SUPABASE_ANON_KEY?: string;
}

interface ImportMetaEnv {
  /** `'true'` selects the real WebSocket client; anything else, the fake. */
  readonly VITE_USE_REAL_CLIENT?: string;
  /** The backend's browser endpoint; `/console` on the page's own host by default. */
  readonly VITE_CONSOLE_URL?: string;
  /** The Supabase project's URL, for staff sign-in (decision 123). */
  readonly VITE_SUPABASE_URL?: string;
  /** The Supabase project's public (publishable, or legacy anon) key; never the secret one. */
  readonly VITE_SUPABASE_ANON_KEY?: string;
}

/** The `leapjs` browser bundle is loaded for its effect (it sets a global); it exports nothing. */
declare module 'leapjs/leap-0.6.4.js';

interface ImportMetaEnv {
  /** `'true'` selects the real WebSocket client; anything else, the fake. */
  readonly VITE_USE_REAL_CLIENT?: string;
  /** The backend's browser endpoint; `/console` on the page's own host by default. */
  readonly VITE_CONSOLE_URL?: string;
  /** The Supabase project's URL, for staff sign-in (decision 123). */
  readonly VITE_SUPABASE_URL?: string;
  /** The Supabase project's public (publishable, or legacy anon) key; never the secret one. */
  readonly VITE_SUPABASE_ANON_KEY?: string;
}

/**
 * `leapjs` ships no types; only what the sensor adapter uses is declared
 * (the frame shape is the app's own, in src/client/leap/leapFrame.ts).
 */
declare module 'leapjs/leap-0.6.4.js' {
  /** Structurally the same as `LeapFrame` in src/client/leap/leapFrame.ts (an ambient module cannot import it). */
  type Triple = readonly number[];
  interface Hand {
    readonly type: string;
    readonly thumb: { readonly direction: Triple };
    readonly indexFinger: { readonly direction: Triple };
    readonly middleFinger: { readonly direction: Triple };
    readonly ringFinger: { readonly direction: Triple };
    readonly pinky: { readonly direction: Triple };
    readonly direction: Triple;
    readonly palmPosition: Triple;
    readonly palmVelocity: Triple;
  }
  interface Frame {
    readonly timestamp: number;
    readonly hands: readonly Hand[];
  }

  interface Controller {
    on(event: string, handler: () => void): void;
    loop(handler: (frame: Frame) => void): void;
    disconnect(): void;
  }
  const Leap: {
    Controller: new (options?: { enableGestures?: boolean }) => Controller;
  };
  export default Leap;
}

interface ImportMetaEnv {
  /** The Supabase project's address (public). */
  readonly VITE_SUPABASE_URL?: string;
  /** The Supabase project's public key (publishable or legacy anon). Never a secret key. */
  readonly VITE_SUPABASE_ANON_KEY?: string;
}
