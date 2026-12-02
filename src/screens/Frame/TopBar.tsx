import { useTranslation } from 'react-i18next';
import { DensityToggle } from '../../components/DensityToggle/DensityToggle';
import type { Density } from '../../support/density';
import { LanguageToggle } from '../../components/LanguageToggle/LanguageToggle';
import { OverflowMenu } from '../../components/OverflowMenu/OverflowMenu';
import { ChevronIcon } from '../../components/icons';
import styles from './TopBar.module.css';

/** One step of the breadcrumb: its name, or its name and the way back to it. */
export type TrailStep = string | { label: string; onGo: () => void };

/** Props for {@link TopBar}. */
export type TopBarProps = {
  /**
   * Where the therapist is, outermost first — module › entity › page. An earlier step with somewhere to go back to
   * carries its way there and reads as a link; the last is where the therapist is.
   */
  trail: readonly TrailStep[];
  /** The signed-in person's name, as the backend answered it. */
  staffName: string;
  /** The account's menu under the name: Sign out. */
  account?: { onSignOut: () => void };
  /** The tables' density and its change, beside the language. */
  density?: { value: Density; onChange: (density: Density) => void };
};

/**
 * The top bar: the breadcrumb, with a 1 px bottom border, and at its right end the
 * signed-in person's name (with the account menu), the table density and the language.
 */
export function TopBar({ trail, staffName, density, account }: TopBarProps) {
  const { t } = useTranslation();

  return (
    <header className={styles.bar}>
      <nav aria-label={t('breadcrumb.label')} className={styles.breadcrumb}>
        <ol className={styles.trail}>
          {trail.map((step, index) => {
            const last = index === trail.length - 1;
            const label = typeof step === 'string' ? step : step.label;
            const onGo = typeof step === 'string' ? undefined : step.onGo;
            return (
              <li key={`${index}-${label}`} className={styles.step}>
                {index > 0 && (
                  <span className={styles.separator} aria-hidden="true">
                    ›
                  </span>
                )}
                {!last && onGo !== undefined ? (
                  <button type="button" className={styles.link} onClick={onGo}>
                    {label}
                  </button>
                ) : (
                  <span
                    className={last ? styles.current : undefined}
                    aria-current={last ? 'page' : undefined}
                  >
                    {label}
                  </span>
                )}
              </li>
            );
          })}
        </ol>
      </nav>
      <div className={styles.end}>
        {account ? (
          // The name opens the account's menu: About and Sign out (decision 945 of visual-v3.md).
          <div className={styles.account}>
            <OverflowMenu
              label={t('topBar.accountMenu')}
              trigger={
                <>
                  <span aria-hidden="true">{staffName}</span>
                  <span className={styles.visuallyHidden}>
                    {t('topBar.signedInAs', { name: staffName })}
                  </span>
                  <ChevronIcon />
                </>
              }
              items={[{ label: t('topBar.signOut'), onSelect: account.onSignOut, danger: true }]}
            />
          </div>
        ) : (
          <p className={styles.staff} title={t('topBar.signedInAs', { name: staffName })}>
            <span aria-hidden="true">{staffName}</span>
            <span className={styles.visuallyHidden}>
              {t('topBar.signedInAs', { name: staffName })}
            </span>
          </p>
        )}
        {density && <DensityToggle value={density.value} onChange={density.onChange} />}
        <LanguageToggle />
      </div>
    </header>
  );
}
