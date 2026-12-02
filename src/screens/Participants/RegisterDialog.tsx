import { useId, useRef, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { ApiError, type Participant } from '../../client/api/types';
import { ActionButton } from '../../components/ActionButton/ActionButton';
import { Dialog, DialogActions } from '../../components/Dialog/Dialog';
import { SegmentedControl } from '../../components/SegmentedControl/SegmentedControl';
import {
  CAUSE_CODES,
  DEXTERITY_CODES,
  EDUCATION_CODES,
  ENCEPHALOPATHY_CODES,
  GENDER_CODES,
} from '../../domain/codes';
import { useServices } from '../../support/services';
import styles from './Participants.module.css';

/** Props for {@link RegisterDialog}. */
export interface RegisterDialogProps {
  onRegistered: (participant: Participant) => void;
  onCancel: () => void;
}

type Group = 'gender' | 'dexterity' | 'education' | 'encephalopathy' | 'cause';
type Text = 'age' | 'pastEncephalopathy' | 'child' | 'meld';

const LISTS: Record<Group, readonly number[]> = {
  gender: GENDER_CODES,
  dexterity: DEXTERITY_CODES,
  education: EDUCATION_CODES,
  encephalopathy: ENCEPHALOPATHY_CODES,
  cause: CAUSE_CODES,
};

/** The first thing missing, in the order the form asks for it; `null` when the form is complete. */
const ORDER: readonly (Group | Text)[] = [
  'age',
  'gender',
  'dexterity',
  'education',
  'encephalopathy',
  'cause',
  'pastEncephalopathy',
  'child',
  'meld',
];

/**
 * The registration, as a dialog. It has no name, document or contact field, by design: only the study
 * identifier is kept (backend decision D3). The button stays off, saying what is missing, until the form is complete.
 */
export function RegisterDialog({ onRegistered, onCancel }: RegisterDialogProps) {
  const { t } = useTranslation();
  const { api } = useServices();
  const errorId = useId();
  const [text, setText] = useState<Record<Text, string>>({
    age: '',
    pastEncephalopathy: '',
    child: '',
    meld: '',
  });
  const [codes, setCodes] = useState<Record<Group, number | null>>({
    gender: null,
    dexterity: null,
    education: null,
    encephalopathy: null,
    cause: null,
  });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // A ref, not the state: two submits in the same tick would both see `busy` as false.
  const inFlight = useRef(false);

  const age = Number(text.age);
  const ageValid = text.age.trim() !== '' && Number.isInteger(age) && age >= 0 && age <= 120;
  const missing = ORDER.find((field) => {
    if (field === 'age') return !ageValid;
    if (field in codes) return codes[field as Group] === null;
    return text[field as Text].trim() === '';
  });
  const filled = ORDER.filter((field) => !(field === missing)).length;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (inFlight.current || missing !== undefined) return;
    inFlight.current = true;
    setBusy(true);
    setError(null);
    try {
      onRegistered(
        await api.registerParticipant({
          age,
          gender: codes.gender ?? 0,
          dexterity: codes.dexterity ?? 0,
          education: codes.education ?? 0,
          encephalopathy: codes.encephalopathy ?? 0,
          cause: codes.cause ?? 0,
          pastEncephalopathy: text.pastEncephalopathy.trim(),
          child: text.child.trim(),
          meld: text.meld.trim(),
        }),
      );
    } catch (caught) {
      setError(
        caught instanceof ApiError && caught.code === 'network'
          ? t('register.network')
          : t('register.error'),
      );
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  };

  const options = (group: Group) =>
    LISTS[group].map((value) => ({ value: String(value), label: t(`options.${group}.${value}`) }));
  const segmented = (group: 'gender' | 'dexterity') => (
    <div className={styles.wide}>
      <SegmentedControl
        legend={t(`register.${group}`)}
        note={t('register.required')}
        emptyText={t('register.noneChosen')}
        name={group}
        options={options(group)}
        value={codes[group] === null ? null : String(codes[group])}
        onChange={(value) => setCodes((c) => ({ ...c, [group]: Number(value) }))}
      />
    </div>
  );
  const selectField = (group: 'education' | 'encephalopathy' | 'cause') => {
    const id = `register-${group}`;
    return (
      <div className={styles.field}>
        <span className={styles.labelLine}>
          <label htmlFor={id} className={styles.label}>
            {t(`register.${group}`)}
          </label>
          <span className={styles.required}>{t('register.required')}</span>
        </span>
        <select
          id={id}
          className={styles.input}
          aria-required="true"
          value={codes[group] === null ? '' : String(codes[group])}
          onChange={(event) =>
            setCodes((c) => ({
              ...c,
              [group]: event.target.value === '' ? null : Number(event.target.value),
            }))
          }
        >
          <option value="">{t('register.choose')}</option>
          {options(group).map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>
    );
  };
  const textField = (field: Text, type: 'text' | 'number' = 'text') => {
    const id = `register-${field}`;
    return (
      <div className={styles.field}>
        <span className={styles.labelLine}>
          <label htmlFor={id} className={styles.label}>
            {t(`register.${field}`)}
          </label>
          <span className={styles.required}>{t('register.required')}</span>
        </span>
        <input
          id={id}
          className={styles.input}
          type={type}
          min={type === 'number' ? 0 : undefined}
          max={type === 'number' ? 120 : undefined}
          aria-required="true"
          value={text[field]}
          onChange={(event) => setText((s) => ({ ...s, [field]: event.target.value }))}
        />
      </div>
    );
  };

  const reason = busy
    ? t('register.submitting')
    : missing === undefined
      ? null
      : t(`register.need.${missing}`);

  return (
    <Dialog title={t('register.title')} description={t('register.hint')} onClose={onCancel}>
      <form className={styles.form} noValidate onSubmit={(event) => void submit(event)}>
        <div className={styles.formFields}>
          {textField('age', 'number')}
          {selectField('education')}
          {segmented('gender')}
          {segmented('dexterity')}
          {selectField('encephalopathy')}
          {selectField('cause')}
          {textField('pastEncephalopathy')}
          {textField('child')}
          {textField('meld')}
        </div>
        {error !== null && (
          <p id={errorId} role="alert" className={styles.fieldError}>
            {error}
          </p>
        )}
        <DialogActions summary={t('register.summary', { count: filled, total: ORDER.length })}>
          <ActionButton label={t('register.cancel')} variant="ghost" onClick={onCancel} />
          {reason === null ? (
            <ActionButton
              label={t('register.submit')}
              variant="primary"
              type="submit"
              onClick={() => undefined}
            />
          ) : (
            <ActionButton
              label={busy ? t('register.submitting') : t('register.submit')}
              variant="primary"
              type="submit"
              onClick={() => undefined}
              disabled
              disabledReason={reason}
            />
          )}
        </DialogActions>
      </form>
    </Dialog>
  );
}
