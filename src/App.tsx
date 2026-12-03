import { useCallback, useEffect, useMemo, useState } from 'react';
import { frameViewLabel } from './areas';
import { AnalysisScreen } from './screens/Analysis/AnalysisScreen';
import { CaptureScreen } from './screens/Capture/CaptureScreen';
import { AppFrame } from './screens/Frame/AppFrame';
import type { TrailStep } from './screens/Frame/TopBar';
import { useAreaLanguage } from './screens/Frame/useAreaLanguage';
import { LoginScreen } from './screens/Login/LoginScreen';
import { ParticipantScreen } from './screens/Participant/ParticipantScreen';
import { ParticipantsScreen } from './screens/Participants/ParticipantsScreen';
import { CrumbContext } from './support/crumbContext';
import { paths, routeOf } from './support/paths';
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
  const [crumb, setCrumb] = useState<string | null>(null);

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

  const route = useMemo(() => routeOf(path), [path]);

  if (session === 'checking') return null;
  if (session === 'signedOut') return <LoginScreen onSignedIn={() => void enter()} />;

  // The rail's only built area is Participants.
  const goTo = () => navigate(paths.participants());
  const list: TrailStep = {
    label: frameViewLabel('participants', language),
    onGo: () => navigate(paths.participants()),
  };
  const who = (participantId: string): TrailStep => ({
    label: crumb ?? '…',
    onGo: () => navigate(paths.participant(participantId)),
  });
  const trail: readonly TrailStep[] =
    route.view === 'participants'
      ? [frameViewLabel('participants', language)]
      : route.view === 'participant'
        ? [list, crumb ?? '…']
        : [
            list,
            who(route.participantId),
            frameViewLabel(route.view === 'capture' ? 'capture' : 'analysis', language),
          ];

  // On the phone the way back is the bar itself, named after where it leads.
  const back =
    route.view === 'participants'
      ? undefined
      : route.view === 'participant'
        ? {
            label: frameViewLabel('participants', language),
            onBack: () => navigate(paths.participants()),
          }
        : {
            label: crumb ?? frameViewLabel('participants', language),
            onBack: () => navigate(paths.participant(route.participantId)),
          };

  return (
    <CrumbContext.Provider value={setCrumb}>
      <AppFrame
        area="participants"
        trail={trail}
        back={back}
        staffName={staffName}
        onSelect={goTo}
        onSignOut={signOut}
      >
        {route.view === 'participants' && <ParticipantsScreen />}
        {route.view === 'participant' && (
          <ParticipantScreen key={route.participantId} participantId={route.participantId} />
        )}
        {route.view === 'capture' && (
          <CaptureScreen key={route.participantId} participantId={route.participantId} />
        )}
        {route.view === 'analysis' && (
          <AnalysisScreen
            key={route.captureId}
            participantId={route.participantId}
            captureId={route.captureId}
          />
        )}
      </AppFrame>
    </CrumbContext.Provider>
  );
}
