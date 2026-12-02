import { useRef, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { ActionButton } from '../../components/ActionButton/ActionButton';
import { disabledWhen } from '../../components/ActionButton/disabledWhen';
import { Card } from '../../components/Card/Card';
import { TextField } from '../../components/TextField/TextField';
import { useServices } from '../../support/services';
import styles from './LoginScreen.module.css';

/** Props for {@link LoginScreen}. */
export interface LoginScreenProps {
  onSignedIn: () => void;
}

/** E-mail and password sign-in. A refusal never says which of the two was wrong. */
export function LoginScreen({ onSignedIn }: LoginScreenProps) {
  const { t } = useTranslation();
  const { auth } = useServices();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // A ref, not the state: two submits in the same tick would both see `busy` as false.
  const inFlight = useRef(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setProblem(null);
    const result = await auth.signIn(email.trim(), password).finally(() => {
      inFlight.current = false;
    });
    setBusy(false);
    if (result.kind === 'signedIn') onSignedIn();
    else setProblem(t(`login.${result.kind}`));
  };

  return (
    <div className={styles.page}>
      <Card title={t('login.title')}>
        <form className={styles.form} noValidate onSubmit={(event) => void submit(event)}>
          <TextField
            label={t('login.email')}
            type="email"
            autoComplete="username"
            value={email}
            onChange={setEmail}
          />
          <TextField
            label={t('login.password')}
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={setPassword}
          />
          {problem !== null && (
            <p role="alert" className={styles.problem}>
              {problem}
            </p>
          )}
          <ActionButton
            type="submit"
            variant="primary"
            label={busy ? t('login.submitting') : t('login.submit')}
            onClick={() => undefined}
            {...disabledWhen(
              busy
                ? t('login.submitting')
                : email.trim() === '' || password === ''
                  ? t('login.needCredentials')
                  : null,
            )}
          />
        </form>
      </Card>
    </div>
  );
}
