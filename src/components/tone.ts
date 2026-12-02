/**
 * The four state colours `tokens.css` defines — shared by every component
 * that tints on clinical state, so `StatusPill` and `TimelineEntry` agree
 * on the same vocabulary. See docs/console/visual-reference.md, "Tokens": `--success`,
 * `--warning`, `--danger`, `--neutral`.
 *
 * `MetricCard` deliberately does not use this type — design.md only ever
 * names `--warning`/`--danger` as the shifts a metric's value and
 * bar make, never `ok` or `idle`, so its own `state` prop is narrower on
 * purpose (see `MetricCard.tsx`).
 */
export type Tone = 'ok' | 'warn' | 'error' | 'idle';
