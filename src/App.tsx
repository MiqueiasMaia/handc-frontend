import { useCallback, useEffect, useState } from 'react';
import { AppFrame } from './screens/Frame/AppFrame';
import type { TrailStep } from './screens/Frame/TopBar';
import { frameViewLabel, type FrameView } from './areas';
import { CaptureScreen } from './screens/Capture/CaptureScreen';
import { LoginScreen } from './screens/Login/LoginScreen';
import { ParticipantsScreen } from './screens/Participants/ParticipantsScreen';
import { useAreaLanguage } from './screens/Frame/useAreaLanguage';
import { useRoute } from './support/routerContext';
import { useServices } from './support/services';

type Session = 'checking' | 'signedOut' | 'signedIn';

/** The gate: nothing but the sign-in is shown until the browser holds a session. */
export function App() {
  const { auth } = useServices();
  const { path, navigate } = useRoute();
  const language = useAreaLanguage();
  const [session, setSession] = useState<Session>('checking');
  const [staffName, setStaffName] = useState('');

  const enter = useCallback(async () => {
    const staff = await auth.currentStaff();
    setStaffName(staff?.name ?? '');
    setSession(staff === null ? 'signedOut' : 'signedIn');
  }, [auth]);

  useEffect(() => {
    void enter();
    return auth.onSessionEnded(() => setSession('signedOut'));
  }, [auth, enter]);

  const signOut = useCallback(() => {
    void auth.signOut().then(() => setSession('signedOut'));
  }, [auth]);

  if (session === 'checking') return null;
  if (session === 'signedOut') return <LoginScreen onSignedIn={() => void enter()} />;

  const capture = /^\/capture\/([^/]+)$/.exec(path);
  const goTo = (view: FrameView) => navigate(view === 'participants' ? '/' : '/');
  const trail: readonly TrailStep[] =
    capture?.[1] !== undefined
      ? [
          { label: frameViewLabel('participants', language), onGo: () => navigate('/') },
          frameViewLabel('capture', language),
        ]
      : [frameViewLabel('participants', language)];

  return (
    <AppFrame
      area="participants"
      trail={trail}
      staffName={staffName}
      onSelect={goTo}
      onSignOut={signOut}
    >
      {capture?.[1] !== undefined ? (
        <CaptureScreen key={capture[1]} participantId={decodeURIComponent(capture[1])} />
      ) : (
        <ParticipantsScreen />
      )}
    </AppFrame>
  );
}
