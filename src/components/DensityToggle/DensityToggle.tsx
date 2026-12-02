import { useTranslation } from 'react-i18next';
import type { Density } from '../../support/density';
import styles from '../LanguageToggle/LanguageToggle.module.css';

const DENSITIES: Density[] = ['comfortable', 'compact'];

/** Props for {@link DensityToggle}. */
export interface DensityToggleProps {
  value: Density;
  onChange: (density: Density) => void;
}

/**
 * "Confortável | Compacta", the tables' density (decisions 904–906 of `docs/console/proposals/visual-v3.md`), drawn
 * as the language toggle beside it: two states, switched at once, presentation only.
 */
export function DensityToggle({ value, onChange }: DensityToggleProps) {
  const { t } = useTranslation();
  return (
    <div className={styles.toggle} role="group" aria-label={t('density.groupLabel')}>
      {DENSITIES.map((density) => (
        <button
          key={density}
          type="button"
          className={styles.option}
          aria-pressed={density === value}
          onClick={() => onChange(density)}
        >
          {t(`density.${density}`)}
        </button>
      ))}
    </div>
  );
}
