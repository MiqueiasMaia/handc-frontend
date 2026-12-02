import type { ReactNode, SVGProps } from 'react';

/**
 * The console's one icon set (decision 69): inline SVG, 24 px grid,
 * stroke-drawn in `currentColor` at a single weight, so an icon takes its
 * colour from the text it sits beside. Decorative only — every icon is
 * `aria-hidden`; the control it sits in carries the accessible name.
 */
export type IconProps = Omit<SVGProps<SVGSVGElement>, 'children'>;

function Icon({ children, ...props }: IconProps & { children: ReactNode }) {
  return (
    <svg
      width={20}
      height={20}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      {children}
    </svg>
  );
}

/** Overview. */
export function OverviewIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x="3.5" y="3.5" width="7" height="7" />
      <rect x="13.5" y="3.5" width="7" height="7" />
      <rect x="3.5" y="13.5" width="7" height="7" />
      <rect x="13.5" y="13.5" width="7" height="7" />
    </Icon>
  );
}

/** Participants. */
export function ParticipantsIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6" />
      <path d="M16 4.8a3.5 3.5 0 0 1 0 6.4" />
      <path d="M18 14.3c2.1.8 3.5 2.9 3.5 5.7" />
    </Icon>
  );
}

/** Sessions. */
export function SessionsIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x="3.5" y="5" width="17" height="15.5" />
      <path d="M3.5 10h17" />
      <path d="M8 3v4" />
      <path d="M16 3v4" />
    </Icon>
  );
}

/** Protocol. */
export function ProtocolIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x="5" y="4.5" width="14" height="16.5" />
      <path d="M9 3h6v3H9z" />
      <path d="M8.5 11h7" />
      <path d="M8.5 15h7" />
    </Icon>
  );
}

/** Data. */
export function DataIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <ellipse cx="12" cy="5.5" rx="7.5" ry="2.5" />
      <path d="M4.5 5.5v13c0 1.4 3.4 2.5 7.5 2.5s7.5-1.1 7.5-2.5v-13" />
      <path d="M4.5 12c0 1.4 3.4 2.5 7.5 2.5s7.5-1.1 7.5-2.5" />
    </Icon>
  );
}

/** Prediction. */
export function PredictionIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M3.5 20.5h17" />
      <path d="M4.5 16l4.5-5 3.5 3 7-7.5" />
      <path d="M15 6.5h4.5V11" />
    </Icon>
  );
}

/** Installation, in the rail's footer. */
export function InstallationIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1" />
    </Icon>
  );
}

/** Administration, in the rail's footer: a shield. */
export function AdministrationIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M12 3l7 3v5.5c0 4.2-2.8 7.4-7 9.5-4.2-2.1-7-5.3-7-9.5V6z" />
      <path d="M9.5 12l1.8 1.8L15 10" />
    </Icon>
  );
}

/** About, in the rail's footer. */
export function AboutIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5.5" />
      <path d="M12 7.5h.01" />
    </Icon>
  );
}

/** The rail's pin. */
export function PinIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M9 3.5h6" />
      <path d="M10 3.5v5.5l-3 3.5h10l-3-3.5V3.5" />
      <path d="M12 12.5v8" />
    </Icon>
  );
}

/** An accordion header's chevron: points down; the header turns it while closed. */
export function ChevronIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="m6 9 6 6 6-6" />
    </Icon>
  );
}

/** Start (a visit, a session). */
export function PlayIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M7 4.5v15l12-7.5z" />
    </Icon>
  );
}

/** Move (a visit to another time). */
export function MoveIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x="3.5" y="5" width="17" height="15.5" />
      <path d="M3.5 10h17" />
      <path d="M8 15h8" />
      <path d="M13.5 12.5 16 15l-2.5 2.5" />
    </Icon>
  );
}

/** Cancel (a visit). */
export function CancelIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M6 6l12 12" />
      <path d="M18 6 6 18" />
    </Icon>
  );
}

/** Refresh (a read made again). */
export function RefreshIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M20 11.5A8 8 0 1 0 17.7 17" />
      <path d="M20 4.5v7h-7" />
    </Icon>
  );
}

/** Search. */
export function SearchIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="m15.5 15.5 5 5" />
    </Icon>
  );
}

/** Copy (to the clipboard). */
export function CopyIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x="8.5" y="8.5" width="12" height="12" />
      <path d="M15.5 8.5v-5h-12v12h5" />
    </Icon>
  );
}

/** Done, copied. */
export function CheckIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="m4.5 12.5 5 5 10-11" />
    </Icon>
  );
}

/** Add (a record). */
export function PlusIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M12 5v14" />
      <path d="M5 12h14" />
    </Icon>
  );
}

/** Open (a record's detail). */
export function OpenIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="m9 5.5 6.5 6.5L9 18.5" />
    </Icon>
  );
}

/** Back (to the list). */
export function BackIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M19.5 12h-15" />
      <path d="m10.5 6-6 6 6 6" />
    </Icon>
  );
}

/** Previous (week, page). */
export function PreviousIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="m15 5.5-6.5 6.5 6.5 6.5" />
    </Icon>
  );
}

/** Next (week, page). */
export function NextIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="m9 5.5 6.5 6.5L9 18.5" />
    </Icon>
  );
}

/** Rename, edit, fill in, correct. */
export function PencilIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M4 20h4L19 9l-4-4L4 16z" />
      <path d="m13.5 6.5 4 4" />
    </Icon>
  );
}

/** A code (a site's code). */
export function HashIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M9.5 4 7.5 20" />
      <path d="M16.5 4l-2 16" />
      <path d="M4.5 9h16" />
      <path d="M3.5 15h16" />
    </Icon>
  );
}

/** A time zone. */
export function GlobeIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M3.5 12h17" />
      <path d="M12 3.5c2.5 2.6 3.5 5.3 3.5 8.5s-1 5.9-3.5 8.5c-2.5-2.6-3.5-5.3-3.5-8.5s1-5.9 3.5-8.5z" />
    </Icon>
  );
}

/** Retire (an entry, a site): put away, kept. */
export function ArchiveIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x="3.5" y="4.5" width="17" height="4.5" />
      <path d="M5 9v10.5h14V9" />
      <path d="M10 13h4" />
    </Icon>
  );
}

/** Restore (an entry, a site). */
export function RestoreIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M4.5 9.5h10a5 5 0 0 1 0 10h-4" />
      <path d="m8.5 5.5-4 4 4 4" />
    </Icon>
  );
}

/** Revoke (a kit's credential). */
export function BanIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="m6 6 12 12" />
    </Icon>
  );
}

/** Move up (in an ordered list). */
export function ArrowUpIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M12 19.5v-15" />
      <path d="m6 10.5 6-6 6 6" />
    </Icon>
  );
}

/** Move down (in an ordered list). */
export function ArrowDownIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M12 4.5v15" />
      <path d="m6 13.5 6 6 6-6" />
    </Icon>
  );
}

/** Remove (an item from a list being edited). */
export function TrashIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M4.5 6.5h15" />
      <path d="M9.5 6.5V4h5v2.5" />
      <path d="M6.5 6.5 7.5 20h9l1-13.5" />
    </Icon>
  );
}

/** History, versions. */
export function HistoryIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M4 12a8 8 0 1 0 2.4-5.7" />
      <path d="M4 4.5v4h4" />
      <path d="M12 8v4.5l3 2" />
    </Icon>
  );
}

/** A month: a calendar page with its grid of days. */
export function CalendarIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x="4" y="5.5" width="16" height="14.5" rx="2" />
      <path d="M4 10h16" />
      <path d="M8.5 3.5v4" />
      <path d="M15.5 3.5v4" />
      <path
        d="M8 13.5h.01M12 13.5h.01M16 13.5h.01M8 16.75h.01M12 16.75h.01M16 16.75h.01"
        strokeWidth={2.25}
      />
    </Icon>
  );
}

/** A warning: something that needs care (an adverse event). */
export function WarningIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M12 4 3.5 19h17Z" />
      <path d="M12 10v4" />
      <path d="M12 16.75v.25" />
    </Icon>
  );
}

/** More actions: a ⋯ menu (decision 607 of `visual-v2.md`). */
export function MoreIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <circle cx="5" cy="12" r="1" />
      <circle cx="12" cy="12" r="1" />
      <circle cx="19" cy="12" r="1" />
    </Icon>
  );
}
