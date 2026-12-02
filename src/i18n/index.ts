import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from './locales/en/common.json';
import ptBR from './locales/pt-BR/common.json';

/** The two languages: Brazilian Portuguese is the default and the reference for tone. */
export type Language = 'pt-BR' | 'en';

const STORAGE_KEY = 'handc.language';

function persisted(): Language {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored === 'en' ? 'en' : 'pt-BR';
  } catch {
    return 'pt-BR';
  }
}

/** Switches the language and remembers it; presentation only, never a confirmation. */
export function setLanguage(language: Language): void {
  void i18n.changeLanguage(language);
  try {
    localStorage.setItem(STORAGE_KEY, language);
  } catch {
    // Storage unavailable (private window): the choice lasts until the page closes.
  }
}

void i18n.use(initReactI18next).init({
  resources: { 'pt-BR': { common: ptBR }, en: { common: en } },
  lng: persisted(),
  fallbackLng: 'pt-BR',
  defaultNS: 'common',
  interpolation: { escapeValue: false },
});

export default i18n;
