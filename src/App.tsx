import { useCallback, useEffect, useState } from 'react';
import { AppShell } from './components/AppShell/AppShell';
import { CaptureScreen } from './screens/Capture/CaptureScreen';
import { LoginScreen } from './screens/Login/LoginScreen';
import { ParticipantsScreen } from './screens/Participants/ParticipantsScreen';
import { useRoute } from './support/routerContext';
import { useServices } from './support/services';

type Session = 'checking' | 'signedOut' | 'signedIn';

/** The signed-in views, chosen by the URL: `/` lists participants, `/capture/:id` runs a capture. */
function Views() {
  const { path } = useRoute();
  const capture = /^\/capture\/([^/]+)$/.exec(path);
  return capture?.[1] !== undefined ? (
    <CaptureScreen key={capture[1]} participantId={decodeURIComponent(capture[1])} />
  ) : (
    <ParticipantsScreen />
  );
}

/** The gate: nothing but the sign-in is shown until the browser holds a session. */
export function App() {
  const { auth } = useServices();
  const [session, setSession] = useState<Session>('checking');

  useEffect(() => {
    let active = true;
    void auth
      .getAccessToken()
      .then((token) => active && setSession(token === null ? 'signedOut' : 'signedIn'));
    const stop = auth.onSessionEnded(() => setSession('signedOut'));
    return () => {
      active = false;
      stop();
    };
  }, [auth]);

  const signOut = useCallback(() => {
    void auth.signOut().then(() => setSession('signedOut'));
  }, [auth]);

  if (session === 'checking') return null;
  if (session === 'signedOut') {
    return (
      <AppShell>
        <LoginScreen onSignedIn={() => setSession('signedIn')} />
      </AppShell>
    );
  }
  return (
    <AppShell onSignOut={signOut}>
      <Views />
    </AppShell>
  );
}
