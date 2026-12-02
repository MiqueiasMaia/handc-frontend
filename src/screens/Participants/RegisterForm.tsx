import { useRef, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { ApiError, type Baseline, type Participant } from '../../client/api/types';
import { ActionButton } from '../../components/ActionButton/ActionButton';
import { disabledWhen } from '../../components/ActionButton/disabledWhen';
import { Card } from '../../components/Card/Card';
import { SelectField } from '../../components/SelectField/SelectField';
import { TextField } from '../../components/TextField/TextField';
import {
  CAUSE_CODES,
  DEXTERITY_CODES,
  EDUCATION_CODES,
  ENCEPHALOPATHY_CODES,
  GENDER_CODES,
} from '../../domain/codes';
import { useServices } from '../../support/services';
import styles from './Participants.module.css';

/** Props for {@link RegisterForm}. */
export interface RegisterFormProps {
  onRegistered: (participant: Participant) => void;
  onCancel: () => void;
}

type Field = keyof Baseline;

/** The registration form. It has no name field, by design: only the study identifier is kept. */
export function RegisterForm({ onRegistered, onCancel }: RegisterFormProps) {
  const { t } = useTranslation();
  const { api } = useServices();
  const [age, setAge] = useState('');
  const [codes, setCodes] = useState<
    Record<'gender' | 'dexterity' | 'education' | 'encephalopathy' | 'cause', number | null>
  >({
    gender: null,
    dexterity: null,
    education: null,
    encephalopathy: null,
    cause: null,
  });
  const [text, setText] = useState({ pastEncephalopathy: '', child: '', meld: '' });
  const [errors, setErrors] = useState<ReadonlySet<Field>>(new Set());
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // A ref, not the state: two submits in the same tick would both see `busy` as false.
  const inFlight = useRef(false);

  const options = (group: keyof typeof codes, list: readonly number[]) =>
    list.map((value) => ({ value, label: t(`options.${group}.${value}`) }));

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (inFlight.current) return;
    const ageNumber = Number(age);
    const invalid = new Set<Field>();
    if (age.trim() === '' || !Number.isInteger(ageNumber) || ageNumber < 0 || ageNumber > 120) {
      invalid.add('age');
    }
    for (const key of ['gender', 'dexterity', 'education', 'encephalopathy', 'cause'] as const) {
      if (codes[key] === null) invalid.add(key);
    }
    for (const key of ['pastEncephalopathy', 'child', 'meld'] as const) {
      if (text[key].trim() === '') invalid.add(key);
    }
    setErrors(invalid);
    if (invalid.size > 0) {
      setProblem(t('register.invalid'));
      return;
    }
    inFlight.current = true;
    setBusy(true);
    setProblem(null);
    try {
      const participant = await api.registerParticipant({
        age: ageNumber,
        gender: codes.gender ?? 0,
        dexterity: codes.dexterity ?? 0,
        education: codes.education ?? 0,
        encephalopathy: codes.encephalopathy ?? 0,
        cause: codes.cause ?? 0,
        pastEncephalopathy: text.pastEncephalopathy.trim(),
        child: text.child.trim(),
        meld: text.meld.trim(),
      });
      onRegistered(participant);
    } catch (error) {
      setProblem(
        error instanceof ApiError && error.code === 'network'
          ? t('register.network')
          : t('register.error'),
      );
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  };

  const err = (field: Field) => (errors.has(field) ? t('register.invalid') : undefined);
  const select = (field: keyof typeof codes, list: readonly number[]) => (
    <SelectField
      label={t(`register.${field}`)}
      placeholder={t('register.choose')}
      value={codes[field]}
      options={options(field, list)}
      error={err(field)}
      onChange={(value) => setCodes((c) => ({ ...c, [field]: value }))}
    />
  );

  return (
    <Card title={t('register.title')}>
      <form className={styles.form} noValidate onSubmit={(event) => void submit(event)}>
        <p className={styles.hint}>{t('register.hint')}</p>
        <div className={styles.grid}>
          <TextField
            label={t('register.age')}
            type="number"
            min={0}
            max={120}
            value={age}
            error={err('age')}
            onChange={setAge}
          />
          {select('gender', GENDER_CODES)}
          {select('dexterity', DEXTERITY_CODES)}
          {select('education', EDUCATION_CODES)}
          {select('encephalopathy', ENCEPHALOPATHY_CODES)}
          {select('cause', CAUSE_CODES)}
          <TextField
            label={t('register.pastEncephalopathy')}
            value={text.pastEncephalopathy}
            error={err('pastEncephalopathy')}
            onChange={(v) => setText((s) => ({ ...s, pastEncephalopathy: v }))}
          />
          <TextField
            label={t('register.child')}
            value={text.child}
            error={err('child')}
            onChange={(v) => setText((s) => ({ ...s, child: v }))}
          />
          <TextField
            label={t('register.meld')}
            value={text.meld}
            error={err('meld')}
            onChange={(v) => setText((s) => ({ ...s, meld: v }))}
          />
        </div>
        {problem !== null && (
          <p role="alert" className={styles.problem}>
            {problem}
          </p>
        )}
        <div className={styles.actions}>
          <ActionButton variant="secondary" label={t('register.cancel')} onClick={onCancel} />
          <ActionButton
            type="submit"
            variant="primary"
            label={busy ? t('register.submitting') : t('register.submit')}
            onClick={() => undefined}
            {...disabledWhen(busy ? t('register.submitting') : null)}
          />
        </div>
      </form>
    </Card>
  );
}
