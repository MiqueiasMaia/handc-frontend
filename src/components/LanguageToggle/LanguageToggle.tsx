import { useTranslation } from 'react-i18next';
import { setLanguage } from '../../i18n';
import type { Language } from '../../i18n';
import styles from './LanguageToggle.module.css';

const LANGUAGES: Language[] = ['pt-BR', 'en'];
const LABEL: Record<Language, string> = { 'pt-BR': 'PT', en: 'EN' };

/**
 * The compact two-state `PT | EN` control living in the header strip in
 * both lifecycle states (docs/console/design.md, "Base components").
 *
 * @remarks
 * **[R]** Switching is instantaneous and never prompts a confirmation —
 * it changes presentation only, never data. `PT`/`EN` are the language
 * codes themselves, not translated text, so they are the same literal
 * abbreviation regardless of the active locale — the one label pair this
 * console can show without going through the translation layer, since a
 * translated language name would defeat the point of a toggle a therapist
 * reads at a glance in either language.
 */
export function LanguageToggle() {
  const { t, i18n } = useTranslation();
  const current = i18n.language as Language;

  return (
    <div className={styles.toggle} role="group" aria-label={t('languageToggle.groupLabel')}>
      {LANGUAGES.map((language) => (
        <button
          key={language}
          type="button"
          className={styles.option}
          aria-pressed={language === current}
          onClick={() => setLanguage(language)}
        >
          {LABEL[language]}
        </button>
      ))}
    </div>
  );
}
