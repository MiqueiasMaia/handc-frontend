import { useTranslation } from 'react-i18next';
import markUrl from '../../assets/brand/handc-mark.svg';
import { OverflowMenu } from '../../components/OverflowMenu/OverflowMenu';
import { setLanguage, type Language } from '../../i18n';
import { initialsOf } from './initials';
import styles from './PhoneFrame.module.css';

/** Props for {@link PhoneTopBar}. */
export interface PhoneTopBarProps {
  /** On a detail screen: where back goes, named (`‹ Participantes`). The bar is then only this. */
  back?: { label: string; onBack: () => void };
  /** On the list: the person, and what the account menu does. */
  home?: { name: string; onSignOut: () => void };
}

/**
 * The top of a phone screen. On the list: the mark and the name, and the person's initials, which open the account
 * menu (the other language, and sign out: the phone has no top bar of PT/EN and density). On a detail screen: its way
 * back, named after where it leads, on the page itself.
 */
export function PhoneTopBar({ back, home }: PhoneTopBarProps) {
  const { t, i18n } = useTranslation();
  if (back) {
    return (
      <div className={styles.backRow}>
        <button
          type="button"
          className={styles.back}
          aria-label={t('frame.backTo', { label: back.label })}
          onClick={back.onBack}
        >
          <span aria-hidden="true">‹</span> {back.label}
        </button>
      </div>
    );
  }
  if (home === undefined) return null;
  const other: Language = i18n.language === 'en' ? 'pt-BR' : 'en';
  return (
    <header className={styles.homeBar}>
      <span className={styles.brand}>
        <img className={styles.mark} src={markUrl} alt="" />
        {t('app.title')}
      </span>
      <OverflowMenu
        label={t('topBar.accountMenu')}
        trigger={
          <>
            <span className={styles.initials} aria-hidden="true">
              {initialsOf(home.name)}
            </span>
            <span className={styles.visuallyHidden}>
              {t('topBar.signedInAs', { name: home.name })}
            </span>
          </>
        }
        items={[
          { label: other === 'en' ? 'English' : 'Português', onSelect: () => setLanguage(other) },
          { label: t('topBar.signOut'), onSelect: home.onSignOut, danger: true },
        ]}
      />
    </header>
  );
}
