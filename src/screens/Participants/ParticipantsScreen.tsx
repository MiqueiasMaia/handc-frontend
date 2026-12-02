import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Participant } from '../../client/api/types';
import { ActionButton } from '../../components/ActionButton/ActionButton';
import { disabledWhen } from '../../components/ActionButton/disabledWhen';
import { IconButton } from '../../components/IconButton/IconButton';
import { PageHeader } from '../../components/PageHeader/PageHeader';
import { PlusIcon, RefreshIcon } from '../../components/icons';
import { paths } from '../../support/paths';
import { useRoute } from '../../support/routerContext';
import { useServices } from '../../support/services';
import { RegisterDialog } from './RegisterDialog';
import styles from './Participants.module.css';

/** How many participants a page shows. */
export const PAGE_SIZE = 20;

type Load =
  | { readonly status: 'loading' }
  | { readonly status: 'error' }
  | { readonly status: 'ready'; readonly items: readonly Participant[] };

/** The participants, newest first, and the dialog to register one. */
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
  const open = () => setAdding(true);

  return (
    <div className={styles.participants}>
      <PageHeader
        title={t('participants.title')}
        lead={t('participants.lead')}
        actions={
          <IconButton
            label={t('participants.refresh')}
            icon={<RefreshIcon />}
            variant="secondary"
            onClick={() => setReload((n) => n + 1)}
          />
        }
      />

      {registered !== null && (
        <p role="status" className={styles.notice}>
          {t('participants.registered', { studyId: registered.studyId })}
        </p>
      )}

      <div className={styles.main}>
        <div className={styles.toolbar}>
          <ActionButton
            variant="primary"
            icon={<PlusIcon />}
            label={t('participants.add')}
            onClick={open}
          />
        </div>

        {load.status === 'loading' && (
          <p className={styles.countLine}>{t('participants.loading')}</p>
        )}
        {load.status === 'error' && (
          <div className={styles.empty}>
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
          <div className={styles.empty}>
            <p className={styles.emptyText}>{t('participants.empty')}</p>
          </div>
        )}
        {load.status === 'ready' && load.items.length > 0 && (
          <>
            <p className={styles.countLine}>
              {t('participants.shown', { count: load.items.length })}
            </p>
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
                    <td>
                      <button
                        type="button"
                        className={styles.open}
                        onClick={() => navigate(paths.participant(p.id))}
                      >
                        {p.studyId}
                      </button>
                    </td>
                    <td>{p.baseline.age}</td>
                    <td>{t(`options.encephalopathy.${p.baseline.encephalopathy}`)}</td>
                    <td>{date.format(new Date(p.registeredAt))}</td>
                    <td className={styles.actionCell}>
                      <ActionButton
                        variant="secondary"
                        label={t('participants.capture')}
                        ariaLabel={`${t('participants.capture')}: ${p.studyId}`}
                        onClick={() => navigate(paths.capture(p.id))}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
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
      </div>

      {adding && (
        <RegisterDialog
          onCancel={() => setAdding(false)}
          onRegistered={(participant) => {
            setAdding(false);
            setRegistered(participant);
            setOffset(0);
            setReload((n) => n + 1);
          }}
        />
      )}
    </div>
  );
}
