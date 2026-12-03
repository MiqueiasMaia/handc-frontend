import { useState, type ReactNode } from 'react';
import type { AreaId, FrameView } from '../../areas';
import { readDensity, writeDensity, type Density } from '../../support/density';
import { usePhone } from '../../support/widths';
import styles from '../../App.module.css';
import { Rail } from './Rail';
import { PhoneTopBar } from './PhoneTopBar';
import { TopBar, type TrailStep } from './TopBar';

/** Props for {@link AppFrame}. */
export interface AppFrameProps {
  /** The area the rail marks as current. */
  area: AreaId;
  /** Where the person is, outermost first. */
  trail: readonly TrailStep[];
  /** Where back goes on the phone, named; absent on the list (the phone's home). */
  back?: { label: string; onBack: () => void };
  staffName: string;
  onSelect: (view: FrameView) => void;
  onSignOut: () => void;
  children: ReactNode;
}

/**
 * The frame of every signed-in screen, as in the stroke project: the left rail and a content
 * column with the top bar, fixed to the window so each scrolls on its own. It carries the tables'
 * density, which is the computer's alone (the phone keeps its touch rows).
 *
 * @remarks
 * Below 768 px the rail and the top bar give way to the phone's own bar (`PhoneTopBar`): the mark and the account
 * menu on the list, the way back on every other screen. There is no tab bar: handC has one area.
 */
export function AppFrame({
  area,
  trail,
  back,
  staffName,
  onSelect,
  onSignOut,
  children,
}: AppFrameProps) {
  const phone = usePhone();
  const [density, setDensity] = useState<Density>(readDensity);
  const chooseDensity = (next: Density) => {
    writeDensity(next);
    setDensity(next);
  };
  return (
    <div
      className={styles.shell}
      data-area="management"
      data-width={phone ? 'phone' : undefined}
      data-density={phone ? undefined : density}
    >
      {!phone && <Rail current={area} onSelect={onSelect} />}
      <div className={styles.column}>
        {phone ? (
          <PhoneTopBar
            {...(back === undefined ? { home: { name: staffName, onSignOut } } : { back })}
          />
        ) : (
          <TopBar
            trail={trail}
            staffName={staffName}
            account={{ onSignOut }}
            density={{ value: density, onChange: chooseDensity }}
          />
        )}
        <main className={styles.content}>{children}</main>
      </div>
    </div>
  );
}
