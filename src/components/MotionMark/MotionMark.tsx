/** Props for {@link MotionMark}. */
export interface MotionMarkProps {
  /** Rendered width and height, in px. Defaults to 24. */
  size?: number;
  className?: string;
}

/**
 * The Biofor Motion mark: a SPARC arc
 * (`docs/console/proposals/management-scope.md`, decision 99). Faint axes;
 * a movement's normalised magnitude spectrum, faint past the cutoff
 * frequency; and, in full weight between two dots, the stretch from zero to
 * the cutoff, whose arc length SPARC measures.
 *
 * @remarks
 * Drawn on the Biofor mark's 32-unit grid, in `currentColor`, so it takes
 * the colour of the text around it — `--primary` wherever the brand appears
 * (decisions 100 and 587). Decorative: it always sits beside the name, which carries
 * the meaning. `public/favicon.svg` draws the same geometry;
 * `test/brand.test.tsx` holds the two together.
 */
export function MotionMark({ size = 24, className }: MotionMarkProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      <path
        d="M4.5 4V27.5H28"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.5"
      />
      <path
        d="M4.5 6C9.5 6 11.5 15.5 15 19.5C18 23 22 23.5 28 23.5"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        opacity="0.4"
      />
      <path
        d="M4.5 6C9.5 6 11.5 15.5 15 19.5C15.6 20.2 16.2 20.8 16.8 21.2"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <circle cx="4.5" cy="6" r="2" fill="currentColor" />
      <circle cx="16.8" cy="21.2" r="2" fill="currentColor" />
    </svg>
  );
}
