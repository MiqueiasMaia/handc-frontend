import { niceTicks } from '../../support/ticks';
import { colorVar, DASHES, FRAME, type ChartSeries } from './chart';
import styles from './Chart.module.css';

/** Props for {@link LineChart}. */
export interface LineChartProps {
  /** The chart's name: its caption, and the start of its accessible description. */
  title: string;
  series: readonly (ChartSeries & { readonly values: readonly number[] })[];
  /** The x of the first value (the series share their x). */
  xStart?: number;
  xLabel: string;
  yLabel: string;
  /** How a tick's number is written, in the language of the page. */
  format: (value: number) => string;
}

/**
 * Lines over a shared x, as an SVG that scales to its container. The y axis starts at zero when nothing is
 * negative (the DAB never is). Each line has its own colour and dash pattern, and the legend repeats both.
 *
 * @remarks
 * The drawing is a picture for the eye; the same figures are in the summary table beside it, which is what a
 * screen reader reads.
 */
export function LineChart({ title, series, xStart = 0, xLabel, yLabel, format }: LineChartProps) {
  const longest = Math.max(1, ...series.map((s) => s.values.length));
  const all = series.flatMap((s) => s.values);
  const lowest = all.length === 0 ? 0 : Math.min(...all);
  const y = niceTicks(lowest >= 0 ? 0 : lowest, all.length === 0 ? 1 : Math.max(...all));
  const x = niceTicks(xStart, xStart + Math.max(1, longest - 1), 6);
  const plotW = FRAME.width - FRAME.left - FRAME.right;
  const plotH = FRAME.height - FRAME.top - FRAME.bottom;
  const px = (value: number) => FRAME.left + ((value - x.min) / (x.max - x.min)) * plotW;
  const py = (value: number) => FRAME.top + plotH - ((value - y.min) / (y.max - y.min)) * plotH;

  return (
    <figure className={styles.figure}>
      <figcaption className={styles.caption}>{title}</figcaption>
      <svg
        className={styles.svg}
        viewBox={`0 0 ${FRAME.width} ${FRAME.height}`}
        role="img"
        aria-label={`${title}: ${series.map((s) => s.label).join(', ')}`}
      >
        {y.ticks.map((tick) => (
          <g key={`y${tick}`}>
            <line
              className={styles.grid}
              x1={FRAME.left}
              x2={FRAME.width - FRAME.right}
              y1={py(tick)}
              y2={py(tick)}
            />
            <text
              className={styles.tick}
              x={FRAME.left - 6}
              y={py(tick)}
              textAnchor="end"
              dominantBaseline="middle"
            >
              {format(tick)}
            </text>
          </g>
        ))}
        {x.ticks.map((tick) => (
          <text
            key={`x${tick}`}
            className={styles.tick}
            x={px(tick)}
            y={FRAME.height - FRAME.bottom + 16}
            textAnchor="middle"
          >
            {format(tick)}
          </text>
        ))}
        <text
          className={styles.axis}
          x={FRAME.left + plotW / 2}
          y={FRAME.height - 4}
          textAnchor="middle"
        >
          {xLabel}
        </text>
        <text
          className={styles.axis}
          transform={`translate(12 ${FRAME.top + plotH / 2}) rotate(-90)`}
          textAnchor="middle"
        >
          {yLabel}
        </text>
        {series.map((s, index) => (
          <path
            key={s.key}
            data-series={s.key}
            className={styles.line}
            fill="none"
            stroke={colorVar(index)}
            strokeDasharray={DASHES[index % DASHES.length] || undefined}
            d={s.values
              .map(
                (value, i) =>
                  `${i === 0 ? 'M' : 'L'}${px(xStart + i).toFixed(1)} ${py(value).toFixed(1)}`,
              )
              .join('')}
          />
        ))}
      </svg>
      <Legend series={series} />
    </figure>
  );
}

/** The legend: for each series its swatch (colour and dash) and its name. */
export function Legend({ series }: { series: readonly ChartSeries[] }) {
  return (
    <ul className={styles.legend}>
      {series.map((s, index) => (
        <li key={s.key} className={styles.legendItem}>
          <svg width="28" height="10" aria-hidden="true">
            <line
              x1="1"
              x2="27"
              y1="5"
              y2="5"
              stroke={colorVar(index)}
              strokeWidth="2.5"
              strokeDasharray={DASHES[index % DASHES.length] || undefined}
            />
          </svg>
          {s.label}
        </li>
      ))}
    </ul>
  );
}
