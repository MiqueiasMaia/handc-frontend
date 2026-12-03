import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ApiError, type Participant } from '../../client/api/types';
import type { SensorStatus } from '../../client/leap/SensorPort';
import { ActionButton } from '../../components/ActionButton/ActionButton';
import { disabledWhen } from '../../components/ActionButton/disabledWhen';
import { Card } from '../../components/Card/Card';
import { PageHeader } from '../../components/PageHeader/PageHeader';
import { StatusPill } from '../../components/StatusPill/StatusPill';
import { TextField } from '../../components/TextField/TextField';
import { captureReducer, DEFAULT_TARGET_FRAMES, IDLE } from '../../domain/captureSession';
import { useCrumb } from '../../support/crumbContext';
import { paths } from '../../support/paths';
import { useRoute } from '../../support/routerContext';
import { useServices } from '../../support/services';
import { usePhone } from '../../support/widths';
import styles from './CaptureScreen.module.css';

/** Props for {@link CaptureScreen}. */
export interface CaptureScreenProps {
  participantId: string;
}

type Send =
  | { readonly status: 'none' }
  | { readonly status: 'sending' }
  | { readonly status: 'sent'; readonly alreadyRecorded: boolean }
  | { readonly status: 'failed'; readonly conflict: boolean };

const SENSOR_TONE = { connecting: 'warn', connected: 'ok', disconnected: 'error' } as const;

/**
 * Whether Space means something else to the focused element: a text field takes it as a
 * character, a list and a button as a choice. A number field has no use for it, so Space
 * there starts the capture (right after typing the length is when it is wanted).
 */
const spaceBelongsTo = (target: EventTarget | null): boolean =>
  target instanceof HTMLElement &&
  (['SELECT', 'TEXTAREA', 'BUTTON'].includes(target.tagName) ||
    (target instanceof HTMLInputElement && target.type !== 'number'));

/**
 * Runs a capture for one participant. Space starts and stops it, as in the legacy app.
 *
 * @remarks
 * - A finished capture gets its id **once**; "try again" resends the same id, so a retry
 *   after a lost answer can never store the capture twice (the backend's `PUT` is idempotent).
 * - The frames stay on screen until the backend has confirmed them.
 */
function CaptureRunner({ participantId }: CaptureScreenProps) {
  const { t } = useTranslation();
  const { api, sensor, newId, now } = useServices();
  const { navigate } = useRoute();
  const [state, dispatch] = useReducer(captureReducer, IDLE);
  const [sensorStatus, setSensorStatus] = useState<SensorStatus>('connecting');
  const [participant, setParticipant] = useState<Participant | null | 'loading'>('loading');
  const [targetText, setTargetText] = useState(String(DEFAULT_TARGET_FRAMES));
  const [send, setSend] = useState<Send>({ status: 'none' });
  const captureId = useRef<string | null>(null);
  useCrumb(participant === 'loading' || participant === null ? null : participant.studyId);

  const target = Number(targetText);
  const targetValid = targetText.trim() !== '' && Number.isInteger(target) && target >= 2;

  useEffect(() => {
    let active = true;
    api
      .getParticipant(participantId)
      .then((found) => active && setParticipant(found))
      .catch(() => active && setParticipant(null));
    return () => {
      active = false;
    };
  }, [api, participantId]);

  useEffect(
    () =>
      sensor.connect({
        onFrame: (frame) => dispatch({ type: 'tracking', frame, at: now() }),
        onStatus: setSensorStatus,
      }),
    [sensor, now],
  );

  const upload = useCallback(
    async (frames: Parameters<typeof api.recordCapture>[0]['frames'], startedAt: Date) => {
      captureId.current ??= newId();
      setSend({ status: 'sending' });
      try {
        const { alreadyRecorded } = await api.recordCapture({
          captureId: captureId.current,
          participantId,
          startedAt,
          frames,
        });
        setSend({ status: 'sent', alreadyRecorded });
      } catch (error) {
        setSend({
          status: 'failed',
          conflict: error instanceof ApiError && error.code === 'capture-conflict',
        });
      }
    },
    [api, newId, participantId],
  );

  // A finished capture is sent as soon as it finishes. The effect only runs again if `state` or
  // `upload` changes, and neither does while it is shown; a resend would be safe anyway (same id).
  useEffect(() => {
    if (state.status === 'finished') void upload(state.frames, state.startedAt);
  }, [state, upload]);

  const canStart = sensorStatus === 'connected' && targetValid;
  const toggle = useCallback(() => {
    if (state.status === 'capturing') dispatch({ type: 'stop' });
    else if (state.status === 'idle' && canStart) dispatch({ type: 'start', target });
  }, [state.status, canStart, target]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.code !== 'Space' || spaceBelongsTo(event.target)) return;
      event.preventDefault();
      toggle();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [toggle]);

  const again = () => {
    captureId.current = null;
    setSend({ status: 'none' });
    dispatch({ type: 'stop' });
  };

  const message = (() => {
    if (state.status === 'capturing')
      return t('capture.capturing', { count: state.frames.length, target: state.target });
    if (state.status === 'finished') return t('capture.finished', { count: state.frames.length });
    return sensorStatus === 'connected' ? t('capture.ready') : t('capture.needSensor');
  })();

  const sendMessage =
    send.status === 'sending'
      ? t('capture.sending')
      : send.status === 'sent'
        ? t(send.alreadyRecorded ? 'capture.alreadySent' : 'capture.sent')
        : send.status === 'failed'
          ? t(send.conflict ? 'capture.conflict' : 'capture.failed')
          : null;

  return (
    <div className={styles.capture}>
      <PageHeader
        title={t('capture.title')}
        lead={
          participant === 'loading' || participant === null
            ? undefined
            : t('capture.participant', { studyId: participant.studyId })
        }
        status={
          <StatusPill
            tone={SENSOR_TONE[sensorStatus]}
            label={t(`capture.sensor.${sensorStatus}`)}
          />
        }
        back={{
          label: t('capture.back'),
          onBack: () => navigate(paths.participant(participantId)),
        }}
      />

      <Card>
        {participant === null && (
          <p role="alert" className={styles.problem}>
            {t('capture.participantMissing')}
          </p>
        )}
        {participant !== null && (
          <div className={styles.body}>
            <div className={styles.controls}>
              <TextField
                label={t('capture.target')}
                type="number"
                min={2}
                value={targetText}
                disabled={state.status !== 'idle'}
                error={targetValid ? undefined : t('capture.invalidTarget')}
                onChange={setTargetText}
              />
              {state.status === 'capturing' ? (
                <ActionButton variant="danger" label={t('capture.stop')} onClick={toggle} />
              ) : (
                state.status === 'idle' && (
                  <ActionButton
                    variant="primary"
                    label={t('capture.start')}
                    onClick={toggle}
                    {...disabledWhen(
                      !targetValid
                        ? t('capture.invalidTarget')
                        : sensorStatus !== 'connected'
                          ? t('capture.needSensor')
                          : null,
                    )}
                  />
                )
              )}
            </div>

            <p role="status" className={styles.message}>
              {message}
            </p>

            {state.status === 'capturing' && (
              <>
                <progress
                  className={styles.progress}
                  max={state.target}
                  value={state.frames.length}
                  aria-label={message}
                />
                <p className={styles.support}>{t('capture.keepHands')}</p>
                {state.restarts > 0 && (
                  <p className={styles.warning}>
                    {t('capture.restarts', { count: state.restarts })}
                  </p>
                )}
              </>
            )}

            {sendMessage !== null && (
              <p
                role={send.status === 'failed' ? 'alert' : 'status'}
                className={send.status === 'failed' ? styles.problem : styles.message}
              >
                {sendMessage}
              </p>
            )}

            {state.status === 'finished' && (
              <div className={styles.controls}>
                {send.status === 'failed' && !send.conflict && (
                  <ActionButton
                    variant="primary"
                    label={t('capture.retry')}
                    onClick={() => void upload(state.frames, state.startedAt)}
                  />
                )}
                <ActionButton
                  variant="secondary"
                  label={t('capture.again')}
                  onClick={again}
                  {...disabledWhen(
                    send.status === 'sending'
                      ? t('capture.sending')
                      : send.status === 'failed' && !send.conflict
                        ? t('capture.failed')
                        : null,
                  )}
                />
              </div>
            )}
          </div>
        )}
      </Card>
    </div>
  );
}

/**
 * The capture screen. On the phone it is only a notice: a capture needs the Leap Motion plugged into a computer, so
 * the sensor is not even listened to there.
 */
export function CaptureScreen(props: CaptureScreenProps) {
  return usePhone() ? <PhoneCaptureNotice {...props} /> : <CaptureRunner {...props} />;
}

/** The phone's stand-in for the capture. It still names the participant, so the way back is named after where it leads. */
function PhoneCaptureNotice({ participantId }: CaptureScreenProps) {
  const { t } = useTranslation();
  const { api } = useServices();
  const { navigate } = useRoute();
  const [studyId, setStudyId] = useState<string | null>(null);
  useCrumb(studyId);
  useEffect(() => {
    let active = true;
    api.getParticipant(participantId).then(
      (p) => active && setStudyId(p?.studyId ?? null),
      () => undefined,
    );
    return () => {
      active = false;
    };
  }, [api, participantId]);
  return (
    <div className={styles.capture}>
      <PageHeader
        title={t('capture.title')}
        back={{
          label: t('capture.back'),
          onBack: () => navigate(paths.participant(participantId)),
        }}
      />
      <Card>
        <p role="status" className={styles.message}>
          {t('capture.onComputer')}
        </p>
      </Card>
    </div>
  );
}
