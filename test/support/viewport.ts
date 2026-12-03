import { PHONE_QUERY } from '../../src/support/widths';

/** Makes `window.matchMedia` answer as a phone's window (below 768 px), or as the computer's when `phone` is false. */
export function setViewport(phone: boolean): void {
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: (query: string) => ({
      matches: phone && query === PHONE_QUERY,
      media: query,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    }),
  });
}

/** Back to a jsdom with no `matchMedia`: the computer's layout. Call it in `afterEach`. */
export function resetViewport(): void {
  Reflect.deleteProperty(window, 'matchMedia');
}
