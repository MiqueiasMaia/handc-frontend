const STORAGE_KEY = 'console.density';

/** A table's density (decisions 849, 904 and 905 of `docs/console/proposals/visual-v3.md`): rows of 44 or 36 px. */
export type Density = 'comfortable' | 'compact';

/**
 * The density last chosen in this browser (decision 906). *Confortável* when nothing is stored, when what is stored
 * is not a density, or when storage is unavailable, rather than failing to render.
 */
export function readDensity(): Density {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'compact' ? 'compact' : 'comfortable';
  } catch {
    return 'comfortable';
  }
}

/** Remembers the density in this browser; it still holds for this page if storage is unavailable (decision 906). */
export function writeDensity(density: Density): void {
  try {
    localStorage.setItem(STORAGE_KEY, density);
  } catch {
    // Storage unavailable: the density still holds until the page reloads.
  }
}
