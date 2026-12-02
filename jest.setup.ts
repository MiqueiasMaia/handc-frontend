import '@testing-library/jest-dom';
import { toHaveNoViolations } from 'jest-axe';

expect.extend(toHaveNoViolations);

// The URL holds the view (decision 891): each test starts at the page's root, whatever the last one left there.
beforeEach(() => {
  if (typeof window !== 'undefined') window.history.replaceState(null, '', '/');
});
