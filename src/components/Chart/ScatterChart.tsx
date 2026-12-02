import { niceTicks } from '../../support/ticks';
import { colorVar, FRAME, type ChartSeries } from './chart';
import { Legend } from './LineChart';
import styles from './Chart.module.css';

/** Props for {@link ScatterChart}. */
export interface ScatterChartProps {
  title: string;
  series: readonly (ChartSeries & {
    readonly x: readonly number[];
    readonly y: readonly number[];
  })[];
  xLabel: string;
  yLabel: string;
  format: (value: number) => string;
}

/**
 * Points of x against y, one cloud per series: the dispersion of what the sensor reported. Each cloud is one
 * path of round dots, so a capture of thousands of frames stays light.
 */
export function ScatterChart({ title, series, xLabel, yLabel, format }: ScatterChartProps) {
  const xs = series.flatMap((s) => s.x);
  const ys = series.flatMap((s) => s.y);
  const x = niceTicks(
    xs.length === 0 ? 0 : Math.min(...xs),
    xs.length === 0 ? 1 : Math.max(...xs),
    6,
  );
  const y = niceTicks(ys.length === 0 ? 0 : Math.min(...ys), ys.length === 0 ? 1 : Math.max(...ys));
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
            data-points={s.x.length}
            className={styles.dots}
            fill="none"
            stroke={colorVar(index)}
            d={s.x
              .map((value, i) => `M${px(value).toFixed(1)} ${py(s.y[i] ?? 0).toFixed(1)}h0`)
              .join('')}
          />
        ))}
      </svg>
      <Legend series={series} />
    </figure>
  );
}
