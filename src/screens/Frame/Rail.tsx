import { useId, useState } from 'react';
import type { ComponentType, FocusEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { AREAS, NAV_LABEL } from '../../areas';
import type { AreaId, FrameView } from '../../areas';
import { DataIcon, ParticipantsIcon, PinIcon, PredictionIcon } from '../../components/icons';
import type { IconProps } from '../../components/icons';
import markUrl from '../../assets/brand/handc-mark.svg';
import { useAreaLanguage } from './useAreaLanguage';
import { readRailPinned, writeRailPinned } from './railPin';
import { useMediaQuery } from '../../support/useMediaQuery';
import { TABLET_QUERY } from '../../support/widths';
import styles from './Rail.module.css';

const AREA_ICON: Record<AreaId, ComponentType<IconProps>> = {
  participants: ParticipantsIcon,
  data: DataIcon,
  analysis: PredictionIcon,
};

/** Areas shown but not yet built: disabled, with the "coming soon" hint. */
const COMING_SOON: ReadonlySet<AreaId> = new Set<AreaId>(['data', 'analysis']);

/** Props for {@link Rail}. */
export type RailProps = {
  /** The area the frame shows. */
  current: AreaId;
  onSelect: (view: FrameView) => void;
};

/**
 * The management areas' left rail (the stroke project's pattern):
 * the mark and the name, one item per area in `src/areas.ts`, and the pin.
 *
 * @remarks
 * 72 px wide at rest; 260 px while pinned, hovered, or holding keyboard
 * focus. Icons sit in a fixed 56 px slot, so they never move; labels stay in
 * the DOM and are only veiled while collapsed, so every item keeps its
 * accessible name and works collapsed. The pin is remembered per
 * installation (`railPin.ts`).
 *
 * A module expands into its sub-items only when it has more than one; no
 * area has any yet, so every module is a single item. In the footer, About
 * is selectable (decision 92); Installation is not built yet.
 *
 * **[R]** Never rendered in execution mode (decision 61): `App` renders the
 * rail only in the frame.
 */
export function Rail({ current, onSelect }: RailProps) {
  const { t } = useTranslation();
  const language = useAreaLanguage();
  const comingSoonId = useId();
  const [pinned, setPinned] = useState(readRailPinned);
  const [hovering, setHovering] = useState(false);
  const [focusWithin, setFocusWithin] = useState(false);
  // On a tablet (768–1199 px) the rail stays icons only: touch has no hover, and the content needs the width
  // (decision 854 of `docs/console/proposals/visual-v3.md`). The labels stay in the DOM, so every item keeps its name.
  const tablet = useMediaQuery(TABLET_QUERY);
  const expanded = !tablet && (pinned || hovering || focusWithin);

  const togglePinned = () => {
    setPinned((was) => {
      writeRailPinned(!was);
      return !was;
    });
  };

  const onBlur = (event: FocusEvent<HTMLElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget)) {
      setFocusWithin(false);
    }
  };

  return (
    <div
      className={[styles.dock, pinned && !tablet ? styles.dockPinned : undefined]
        .filter(Boolean)
        .join(' ')}
    >
      <nav
        aria-label={NAV_LABEL[language]}
        className={[
          styles.rail,
          expanded ? styles.expanded : undefined,
          expanded && !pinned ? styles.floating : undefined,
        ]
          .filter(Boolean)
          .join(' ')}
        data-expanded={expanded}
        onMouseEnter={() => setHovering(true)}
        onMouseLeave={() => setHovering(false)}
        onFocus={() => setFocusWithin(true)}
        onBlur={onBlur}
      >
        <div className={styles.brand}>
          <span className={styles.slot}>
            <img src={markUrl} alt="" width={26} height={26} />
          </span>
          <span className={`${styles.label} ${styles.brandName}`}>{t('app.title')}</span>
        </div>

        <ul className={styles.items}>
          {AREAS.map((area) => {
            const Glyph = AREA_ICON[area.id];
            const comingSoon = COMING_SOON.has(area.id);
            return (
              <li key={area.id}>
                <button
                  type="button"
                  className={styles.item}
                  aria-current={area.id === current ? 'page' : undefined}
                  aria-disabled={comingSoon || undefined}
                  aria-describedby={comingSoon ? `${comingSoonId}-${area.id}` : undefined}
                  title={comingSoon ? t('rail.comingSoon') : undefined}
                  onClick={comingSoon ? undefined : () => onSelect(area.id)}
                >
                  <span className={styles.slot}>
                    <Glyph />
                  </span>
                  <span className={styles.label}>{area.label[language]}</span>
                </button>
                {/* Why it is off, for assistive technology as the tooltip says it (decision 946 of visual-v3.md). */}
                {comingSoon && (
                  <span id={`${comingSoonId}-${area.id}`} className={styles.visuallyHidden}>
                    {t('rail.comingSoon')}
                  </span>
                )}
              </li>
            );
          })}
        </ul>

        <div className={styles.footer}>
          {/* Nothing to pin on a tablet: the rail stays icons only there. */}
          {!tablet && (
            <button
              type="button"
              className={styles.item}
              aria-pressed={pinned}
              onClick={togglePinned}
            >
              <span className={styles.slot}>
                <PinIcon />
              </span>
              <span className={styles.label}>{t('rail.pin')}</span>
            </button>
          )}
        </div>

        <span id={comingSoonId} className={styles.visuallyHidden}>
          {t('rail.comingSoon')}
        </span>
      </nav>
    </div>
  );
}
