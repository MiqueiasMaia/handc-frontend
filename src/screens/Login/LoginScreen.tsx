import { useRef, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { ActionButton } from '../../components/ActionButton/ActionButton';
import { disabledWhen } from '../../components/ActionButton/disabledWhen';
import { LanguageToggle } from '../../components/LanguageToggle/LanguageToggle';
import logoUrl from '../../assets/brand/handc-logo.svg';
import logoLightUrl from '../../assets/brand/handc-logo-light.svg';
import { useServices } from '../../support/services';
import styles from './LoginScreen.module.css';

/** Props for {@link LoginScreen}. */
export interface LoginScreenProps {
  onSignedIn: () => void;
}

/**
 * The sign-in, in the stroke project's layout: the dark panel with the brand beside the form.
 * A refusal never says which of e-mail and password was wrong. Below 760 px the panel is left out
 * and the brand sits above the form.
 */
export function LoginScreen({ onSignedIn }: LoginScreenProps) {
  const { t } = useTranslation();
  const { auth } = useServices();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [problem, setProblem] = useState<string | null>(null);
  const [refused, setRefused] = useState(false);
  const [busy, setBusy] = useState(false);
  // A ref, not the state: two submits in the same tick would both see `busy` as false.
  const inFlight = useRef(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (inFlight.current) return;
    if (email.trim() === '' || password === '') {
      setRefused(false);
      setProblem(t('login.needCredentials'));
      return;
    }
    inFlight.current = true;
    setBusy(true);
    setProblem(null);
    const result = await auth.signIn(email.trim(), password).finally(() => {
      inFlight.current = false;
    });
    setBusy(false);
    if (result.kind === 'signedIn') {
      onSignedIn();
      return;
    }
    setRefused(result.kind === 'refused');
    setProblem(t(`login.${result.kind}`));
  };

  return (
    <div className={styles.screen}>
      <div className={styles.panel}>
        <Brand className={styles.panelBrand} onDark />
      </div>
      <main className={styles.side}>
        <div className={styles.language}>
          <LanguageToggle />
        </div>
        <form
          className={styles.form}
          noValidate
          aria-busy={busy}
          onSubmit={(event) => void submit(event)}
        >
          <Brand className={styles.narrowBrand} />
          <h1 className={styles.title}>{t('login.title')}</h1>
          <p className={styles.hint}>{t('login.hint')}</p>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="login-email">
              {t('login.email')}
            </label>
            <input
              id="login-email"
              className={styles.input}
              type="email"
              autoComplete="username"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </div>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="login-password">
              {t('login.password')}
            </label>
            <input
              id="login-password"
              className={styles.input}
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </div>
          {problem !== null && (
            <p
              role="alert"
              className={[styles.message, refused ? styles.refused : undefined]
                .filter(Boolean)
                .join(' ')}
            >
              {problem}
            </p>
          )}
          <ActionButton
            type="submit"
            variant="primary"
            label={busy ? t('login.submitting') : t('login.submit')}
            className={styles.submit}
            onClick={() => undefined}
            {...disabledWhen(busy ? t('login.submitting') : null)}
          />
        </form>
      </main>
    </div>
  );
}

/** The logo and the tagline, as the brand shows them everywhere; the white logo on the dark panel. */
function Brand({ className, onDark = false }: { className: string | undefined; onDark?: boolean }) {
  const { t } = useTranslation();
  return (
    <div className={className}>
      <img className={styles.logo} src={onDark ? logoLightUrl : logoUrl} alt={t('app.title')} />
      <p className={styles.tagline}>{t('app.tagline')}</p>
    </div>
  );
}
