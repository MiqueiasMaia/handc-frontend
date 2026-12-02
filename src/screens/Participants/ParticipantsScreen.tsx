import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Participant } from '../../client/api/types';
import { ActionButton } from '../../components/ActionButton/ActionButton';
import { disabledWhen } from '../../components/ActionButton/disabledWhen';
import { Card } from '../../components/Card/Card';
import { useRoute } from '../../support/routerContext';
import { useServices } from '../../support/services';
import { RegisterForm } from './RegisterForm';
import styles from './Participants.module.css';

/** How many participants a page shows. */
export const PAGE_SIZE = 20;

type Load =
  | { readonly status: 'loading' }
  | { readonly status: 'error' }
  | { readonly status: 'ready'; readonly items: readonly Participant[] };

/** The participants, newest first, and the form to register one. */
export function ParticipantsScreen() {
  const { t, i18n } = useTranslation();
  const { api } = useServices();
  const { navigate } = useRoute();
  const [offset, setOffset] = useState(0);
  const [reload, setReload] = useState(0);
  const [load, setLoad] = useState<Load>({ status: 'loading' });
  const [adding, setAdding] = useState(false);
  const [registered, setRegistered] = useState<Participant | null>(null);

  const fetchPage = useCallback(async () => {
    setLoad({ status: 'loading' });
    try {
      setLoad({ status: 'ready', items: await api.listParticipants({ limit: PAGE_SIZE, offset }) });
    } catch {
      setLoad({ status: 'error' });
    }
  }, [api, offset]);

  useEffect(() => {
    void fetchPage();
  }, [fetchPage, reload]);

  const date = new Intl.DateTimeFormat(i18n.language, { dateStyle: 'short', timeStyle: 'short' });

  return (
    <>
      <div className={styles.header}>
        <h1 className={styles.title}>{t('participants.title')}</h1>
        {!adding && (
          <ActionButton
            variant="primary"
            label={t('participants.add')}
            onClick={() => setAdding(true)}
          />
        )}
      </div>

      {registered !== null && (
        <p role="status" className={styles.notice}>
          {t('participants.registered', { studyId: registered.studyId })}
        </p>
      )}

      {adding && (
        <RegisterForm
          onCancel={() => setAdding(false)}
          onRegistered={(participant) => {
            setAdding(false);
            setRegistered(participant);
            setOffset(0);
            setReload((n) => n + 1);
          }}
        />
      )}

      <Card>
        {load.status === 'loading' && <p className={styles.support}>{t('participants.loading')}</p>}
        {load.status === 'error' && (
          <div className={styles.stack}>
            <p role="alert" className={styles.problem}>
              {t('participants.loadError')}
            </p>
            <ActionButton
              variant="secondary"
              label={t('participants.retry')}
              onClick={() => void fetchPage()}
            />
          </div>
        )}
        {load.status === 'ready' && load.items.length === 0 && (
          <p className={styles.support}>{t('participants.empty')}</p>
        )}
        {load.status === 'ready' && load.items.length > 0 && (
          <table className={styles.table}>
            <thead>
              <tr>
                <th>{t('participants.studyId')}</th>
                <th>{t('participants.age')}</th>
                <th>{t('participants.encephalopathy')}</th>
                <th>{t('participants.registeredAt')}</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {load.items.map((p) => (
                <tr key={p.id}>
                  <td>{p.studyId}</td>
                  <td>{p.baseline.age}</td>
                  <td>{t(`options.encephalopathy.${p.baseline.encephalopathy}`)}</td>
                  <td>{date.format(new Date(p.registeredAt))}</td>
                  <td>
                    <ActionButton
                      variant="secondary"
                      label={t('participants.capture')}
                      ariaLabel={`${t('participants.capture')}: ${p.studyId}`}
                      onClick={() => navigate(`/capture/${encodeURIComponent(p.id)}`)}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {load.status === 'ready' && (offset > 0 || load.items.length === PAGE_SIZE) && (
          <div className={styles.pager}>
            <ActionButton
              variant="ghost"
              label={t('participants.newer')}
              {...disabledWhen(offset === 0 ? t('participants.firstPage') : null)}
              onClick={() => setOffset(Math.max(0, offset - PAGE_SIZE))}
            />
            <ActionButton
              variant="ghost"
              label={t('participants.older')}
              {...disabledWhen(load.items.length < PAGE_SIZE ? t('participants.lastPage') : null)}
              onClick={() => setOffset(offset + PAGE_SIZE)}
            />
          </div>
        )}
      </Card>
    </>
  );
}
