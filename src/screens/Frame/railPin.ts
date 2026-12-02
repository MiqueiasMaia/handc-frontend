const STORAGE_KEY = 'console.rail.pinned';

/**
 * Whether the rail was left pinned open on this installation
 * (`docs/console/design.md`, "Navigation"). Unpinned — the 72 px rail — when
 * nothing is stored or storage is unavailable, rather than failing to render.
 */
export function readRailPinned(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

/** Remembers the rail's pin on this installation; the pin still applies for this page if storage is unavailable. */
export function writeRailPinned(pinned: boolean): void {
  try {
    localStorage.setItem(STORAGE_KEY, String(pinned));
  } catch {
    // Storage unavailable: the pin still holds until the page reloads.
  }
}
