import { render } from '@testing-library/react';
import { StrictMode, type ReactNode } from 'react';
import '../../src/i18n';
import { Router } from '../../src/support/router';
import { ServicesProvider } from '../../src/support/ServicesProvider';
import type { Services } from '../../src/support/services';
import { at } from './builders';
import { FakeApi, FakeAuth, FakeSensor } from './fakes';

/** The fakes, and a deterministic id and clock. */
export function fakeServices(): Services & { api: FakeApi; auth: FakeAuth; sensor: FakeSensor } {
  let n = 0;
  return {
    api: new FakeApi(),
    auth: new FakeAuth(),
    sensor: new FakeSensor(),
    newId: () => `capture-id-${++n}`,
    now: () => at(1),
  };
}

/** Renders `ui` inside the services and the router, in StrictMode like the real app. */
export function renderWith(services: Services, ui: ReactNode) {
  return render(
    <StrictMode>
      <ServicesProvider services={services}>
        <Router>{ui}</Router>
      </ServicesProvider>
    </StrictMode>,
  );
}
