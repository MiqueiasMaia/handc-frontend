import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { HttpHandcApi } from './client/api/HttpHandcApi';
import { SupabaseStaffAuth, UnconfiguredStaffAuth } from './client/auth/SupabaseStaffAuth';
import { LeapJsSensor } from './client/leap/LeapJsSensor';
import './i18n';
import { Router } from './support/router';
import { ServicesProvider } from './support/ServicesProvider';
import type { Services } from './support/services';
import './styles/fonts';
import './styles/tokens.css';
import './styles/global.css';

const url = import.meta.env.VITE_SUPABASE_URL ?? '';
const publicKey = import.meta.env.VITE_SUPABASE_ANON_KEY ?? '';
const auth =
  url !== '' && publicKey !== ''
    ? new SupabaseStaffAuth({ url, publicKey })
    : new UnconfiguredStaffAuth();

const services: Services = {
  api: new HttpHandcApi(() => auth.getAccessToken()),
  auth,
  sensor: new LeapJsSensor(),
  newId: () => crypto.randomUUID(),
  now: () => new Date(),
};

const root = document.getElementById('root');
if (root === null) throw new Error('index.html has no #root');
createRoot(root).render(
  <StrictMode>
    <ServicesProvider services={services}>
      <Router>
        <App />
      </Router>
    </ServicesProvider>
  </StrictMode>,
);
