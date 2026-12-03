import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { CaptureListItem, Participant } from '../../client/api/types';
import { ActionButton } from '../../components/ActionButton/ActionButton';
import { Card } from '../../components/Card/Card';
import { PageHeader } from '../../components/PageHeader/PageHeader';
import { PlusIcon } from '../../components/icons';
import { useCrumb } from '../../support/crumbContext';
import { paths } from '../../support/paths';
import { useRoute } from '../../support/routerContext';
import { useServices } from '../../support/services';
import { usePhone } from '../../support/widths';
import styles from './ParticipantScreen.module.css';

/** Props for {@link ParticipantScreen}. */
export interface ParticipantScreenProps {
  participantId: string;
}

type Loaded<T> =
  | { readonly status: 'loading' }
  | { readonly status: 'error' }
  | { readonly status: 'ready'; readonly value: T };

/** One participant: the clinical baseline, and their captures with a way into each one's analysis. */
export function ParticipantScreen({ participantId }: ParticipantScreenProps) {
  const { t, i18n } = useTranslation();
  const { api } = useServices();
  const { navigate } = useRoute();
  const phone = usePhone();
  const [participant, setParticipant] = useState<Loaded<Participant | null>>({ status: 'loading' });
  const [captures, setCaptures] = useState<Loaded<readonly CaptureListItem[]>>({
    status: 'loading',
  });
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let active = true;
    setParticipant({ status: 'loading' });
    setCaptures({ status: 'loading' });
    api.getParticipant(participantId).then(
      (value) => active && setParticipant({ status: 'ready', value }),
      () => active && setParticipant({ status: 'error' }),
    );
    api.listCaptures(participantId).then(
      (value) => active && setCaptures({ status: 'ready', value }),
      () => active && setCaptures({ status: 'error' }),
    );
    return () => {
      active = false;
    };
  }, [api, participantId, reload]);

  const found = participant.status === 'ready' ? participant.value : null;
  useCrumb(found?.studyId ?? null);

  const dateTime = new Intl.DateTimeFormat(i18n.language, {
    dateStyle: 'short',
    timeStyle: 'short',
  });
  const retry = (
    <ActionButton
      variant="secondary"
      label={t('participant.retry')}
      onClick={() => setReload((n) => n + 1)}
    />
  );
  const facts = (p: Participant): [string, string][] => [
    [t('participants.age'), String(p.baseline.age)],
    [t('register.gender'), t(`options.gender.${p.baseline.gender}`)],
    [t('register.dexterity'), t(`options.dexterity.${p.baseline.dexterity}`)],
    [t('register.education'), t(`options.education.${p.baseline.education}`)],
    [t('register.encephalopathy'), t(`options.encephalopathy.${p.baseline.encephalopathy}`)],
    [t('register.pastEncephalopathy'), p.baseline.pastEncephalopathy],
    [t('register.child'), p.baseline.child],
    [t('register.meld'), p.baseline.meld],
    [t('register.cause'), t(`options.cause.${p.baseline.cause}`)],
    [t('participant.registeredAt'), dateTime.format(new Date(p.registeredAt))],
  ];

  return (
    <div className={styles.page}>
      <PageHeader
        title={found?.studyId ?? t('participants.title')}
        lead={found === null ? undefined : t('participant.lead')}
        back={{ label: t('participant.back'), onBack: () => navigate(paths.participants()) }}
        actions={
          phone ? undefined : (
            <ActionButton
              variant="primary"
              icon={<PlusIcon />}
              label={t('participant.newCapture')}
              onClick={() => navigate(paths.capture(participantId))}
            />
          )
        }
      />

      {phone && <p className={styles.support}>{t('participants.captureOnComputer')}</p>}

      {participant.status === 'error' && (
        <Card>
          <p role="alert" className={styles.problem}>
            {t('participant.loadError')}
          </p>
          {retry}
        </Card>
      )}
      {participant.status === 'ready' && found === null && (
        <Card>
          <p role="alert" className={styles.problem}>
            {t('participant.notFound')}
          </p>
        </Card>
      )}

      {found !== null && (
        <Card title={t('participant.clinical')}>
          <dl className={styles.facts}>
            {facts(found).map(([label, value]) => (
              <div key={label} className={styles.fact}>
                <dt className={styles.label}>{label}</dt>
                <dd className={styles.value}>{value}</dd>
              </div>
            ))}
          </dl>
        </Card>
      )}

      <Card title={t('participant.captures')}>
        {captures.status === 'loading' && (
          <p className={styles.support}>{t('participants.loading')}</p>
        )}
        {captures.status === 'error' && (
          <div className={styles.stack}>
            <p role="alert" className={styles.problem}>
              {t('participant.capturesError')}
            </p>
            {retry}
          </div>
        )}
        {captures.status === 'ready' && captures.value.length === 0 && (
          <p className={styles.support}>{t('participant.noCaptures')}</p>
        )}
        {captures.status === 'ready' && captures.value.length > 0 && (
          <div className={styles.scroll}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>{t('participant.started')}</th>
                  <th>{t('participant.frames')}</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {captures.value.map((c) => (
                  <tr key={c.id}>
                    <td>{dateTime.format(new Date(c.startedAt))}</td>
                    <td>{c.frameCount}</td>
                    <td className={styles.actionCell}>
                      <ActionButton
                        variant="secondary"
                        label={t('participant.analyze')}
                        ariaLabel={`${t('participant.analyze')}: ${dateTime.format(new Date(c.startedAt))}`}
                        onClick={() => navigate(paths.analysis(participantId, c.id))}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
