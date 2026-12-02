import { useTranslation } from 'react-i18next';
import type { Language } from '../../i18n';

/**
 * The active language, as `src/areas.ts` keys its labels. `pt-BR` is the
 * default (`src/i18n`), so anything other than `en` reads as `pt-BR`.
 */
export function useAreaLanguage(): Language {
  const { i18n } = useTranslation();
  return i18n.language === 'en' ? 'en' : 'pt-BR';
}
