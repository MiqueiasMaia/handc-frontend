import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { ParticipantPage, Participant } from '../../client/api/types';
import { ActionButton } from '../../components/ActionButton/ActionButton';
import { disabledWhen } from '../../components/ActionButton/disabledWhen';
import { IconButton } from '../../components/IconButton/IconButton';
import { PageHeader } from '../../components/PageHeader/PageHeader';
import { PlusIcon, RefreshIcon, SearchIcon } from '../../components/icons';
import { ENCEPHALOPATHY_CODES } from '../../domain/codes';
import { paths } from '../../support/paths';
import { useRoute } from '../../support/routerContext';
import { useServices } from '../../support/services';
import { usePhone } from '../../support/widths';
import { RegisterDialog } from './RegisterDialog';
import styles from './Participants.module.css';

/** How many participants a page shows. */
export const PAGE_SIZE = 20;
/** How long the search waits after the last key before asking the backend. */
export const SEARCH_DELAY_MS = 300;

type Load =
  | { readonly status: 'loading' }
  | { readonly status: 'error' }
  | { readonly status: 'ready'; readonly page: ParticipantPage };

/**
 * The participants, newest first: a search by identifier, a filter by encephalopathy class (each chip says how
 * many participants it would give), the count, the list and its pager, and the dialog to register one.
 *
 * @remarks
 * Answers that arrive out of order are dropped: only the answer to the latest question is shown. On the phone the
 * table becomes cards and there is no way to start a capture (it needs the Leap Motion on a computer).
 */
export function ParticipantsScreen() {
  const { t, i18n } = useTranslation();
  const { api } = useServices();
  const { navigate } = useRoute();
  const phone = usePhone();
  const [search, setSearch] = useState('');
  const [q, setQ] = useState('');
  const [cls, setCls] = useState<number | null>(null);
  const [offset, setOffset] = useState(0);
  const [reload, setReload] = useState(0);
  const [load, setLoad] = useState<Load>({ status: 'loading' });
  const [adding, setAdding] = useState(false);
  const [registered, setRegistered] = useState<Participant | null>(null);

  // What is typed is asked for only once typing pauses, and then from the first page.
  useEffect(() => {
    if (search.trim() === q) return;
    const timer = setTimeout(() => {
      setQ(search.trim());
      setOffset(0);
    }, SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [search, q]);

  useEffect(() => {
    let current = true;
    setLoad({ status: 'loading' });
    api
      .listParticipants({
        limit: PAGE_SIZE,
        offset,
        ...(q === '' ? {} : { q }),
        ...(cls === null ? {} : { encephalopathy: cls }),
      })
      .then(
        (page) => current && setLoad({ status: 'ready', page }),
        () => current && setLoad({ status: 'error' }),
      );
    return () => {
      current = false;
    };
  }, [api, q, cls, offset, reload]);

  const dateTime = new Intl.DateTimeFormat(i18n.language, {
    dateStyle: 'short',
    timeStyle: 'short',
  });
  const filtered = q !== '' || cls !== null;
  const clearFilters = () => {
    setSearch('');
    setQ('');
    setCls(null);
    setOffset(0);
  };
  const choose = (code: number | null) => {
    setCls(code);
    setOffset(0);
  };

  const page = load.status === 'ready' ? load.page : null;
  const everyone = page === null ? 0 : Object.values(page.counts).reduce((sum, n) => sum + n, 0);

  return (
    <div className={styles.participants}>
      <PageHeader
        title={t('participants.title')}
        lead={t('participants.lead')}
        // On the phone the header stretches its actions across it, which an icon alone cannot bear; a reload does it.
        actions={
          phone ? undefined : (
            <IconButton
              label={t('participants.refresh')}
              icon={<RefreshIcon />}
              variant="secondary"
              onClick={() => setReload((n) => n + 1)}
            />
          )
        }
      />

      {registered !== null && (
        <p role="status" className={styles.notice}>
          {t('participants.registered', { studyId: registered.studyId })}
        </p>
      )}

      {page !== null && (
        <div className={styles.chips} role="group" aria-label={t('participants.filterLabel')}>
          <button
            type="button"
            className={styles.chip}
            aria-pressed={cls === null}
            onClick={() => choose(null)}
          >
            {t('participants.all')} <span className={styles.chipCount}>{everyone}</span>
          </button>
          {ENCEPHALOPATHY_CODES.filter((code) => (page.counts[code] ?? 0) > 0 || cls === code).map(
            (code) => (
              <button
                key={code}
                type="button"
                className={styles.chip}
                aria-pressed={cls === code}
                onClick={() => choose(code)}
              >
                {t(`options.encephalopathy.${code}`)}{' '}
                <span className={styles.chipCount}>{page.counts[code] ?? 0}</span>
              </button>
            ),
          )}
        </div>
      )}

      <div className={styles.main}>
        <div className={styles.toolbar}>
          <div className={styles.search}>
            <span className={styles.searchIcon} aria-hidden="true">
              <SearchIcon />
            </span>
            <input
              className={styles.searchInput}
              type="search"
              aria-label={t('participants.search')}
              placeholder={t('participants.search')}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
          <ActionButton
            variant="primary"
            icon={<PlusIcon />}
            label={t('participants.add')}
            className={styles.add}
            onClick={() => setAdding(true)}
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
              onClick={() => setReload((n) => n + 1)}
            />
          </div>
        )}
        {page !== null && page.total === 0 && (
          <div className={styles.empty}>
            <p className={styles.emptyText}>
              {filtered ? t('participants.noMatch') : t('participants.empty')}
            </p>
            {filtered && (
              <ActionButton
                variant="secondary"
                label={t('participants.clear')}
                onClick={clearFilters}
              />
            )}
          </div>
        )}
        {page !== null && page.total > 0 && (
          <>
            <p className={styles.countLine}>
              {t('participants.range', {
                from: offset + 1,
                to: offset + page.participants.length,
                total: page.total,
              })}
            </p>
            {phone ? (
              <ul className={styles.cards}>
                {page.participants.map((p) => (
                  <li key={p.id} className={styles.card}>
                    <button
                      type="button"
                      className={styles.open}
                      onClick={() => navigate(paths.participant(p.id))}
                    >
                      {p.studyId}
                    </button>
                    <span>{t(`options.encephalopathy.${p.baseline.encephalopathy}`)}</span>
                    <span className={styles.cardLine}>
                      {t('participants.years', { count: p.baseline.age })} ·{' '}
                      {dateTime.format(new Date(p.registeredAt))}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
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
                  {page.participants.map((p) => (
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
                      <td>{dateTime.format(new Date(p.registeredAt))}</td>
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
            )}
            {phone && <p className={styles.countLine}>{t('participants.captureOnComputer')}</p>}
          </>
        )}
        {page !== null && page.total > PAGE_SIZE && (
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
              {...disabledWhen(
                offset + PAGE_SIZE >= page.total ? t('participants.lastPage') : null,
              )}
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
            clearFilters(); // the new participant is the newest: show them, whatever was filtered
            setReload((n) => n + 1);
          }}
        />
      )}
    </div>
  );
}
