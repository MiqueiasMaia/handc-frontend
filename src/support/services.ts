import { createContext, useContext } from 'react';
import type { HandcApi } from '../client/api/HandcApi';
import type { StaffAuth } from '../client/auth/StaffAuth';
import type { Sensor } from '../client/leap/SensorPort';

/** Everything with a side effect or a clock, injected so no screen reaches the outside world itself. */
export interface Services {
  readonly api: HandcApi;
  readonly auth: StaffAuth;
  readonly sensor: Sensor;
  /** A new identifier, safe as a capture id (letters, digits, `-`). */
  readonly newId: () => string;
  readonly now: () => Date;
}

/** The context the provider fills; use {@link useServices} to read it. */
export const ServicesContext = createContext<Services | null>(null);

/** The services; throws when used outside a `ServicesProvider`. */
export function useServices(): Services {
  const services = useContext(ServicesContext);
  if (services === null) throw new Error('useServices needs a ServicesProvider');
  return services;
}
