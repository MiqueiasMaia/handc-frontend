import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { setLanguage, type Language } from '../../i18n';
import { ActionButton } from '../ActionButton/ActionButton';
import styles from './AppShell.module.css';

/** Props for {@link AppShell}. */
export interface AppShellProps {
  children: ReactNode;
  /** Present when someone is signed in: shows the sign-out action. */
  onSignOut?: () => void;
}

/** The page frame: the wordmark, the language choice, sign-out and the content. */
export function AppShell({ children, onSignOut }: AppShellProps) {
  const { t, i18n } = useTranslation();
  const other: Language = i18n.language === 'en' ? 'pt-BR' : 'en';
  return (
    <div className="app-canvas" data-area="management">
      <header className={styles.bar}>
        <span className={styles.wordmark}>{t('app.name')}</span>
        <div className={styles.actions}>
          <ActionButton
            label={other === 'en' ? 'English' : 'Português'}
            variant="ghost"
            ariaLabel={`${t('app.language')}: ${other === 'en' ? 'English' : 'Português'}`}
            onClick={() => setLanguage(other)}
          />
          {onSignOut !== undefined && (
            <ActionButton label={t('app.signOut')} variant="secondary" onClick={onSignOut} />
          )}
        </div>
      </header>
      <main className={styles.content}>{children}</main>
    </div>
  );
}
