import { render, screen, within } from '@testing-library/react';
import { LineChart } from '../../src/components/Chart/LineChart';
import { ScatterChart } from '../../src/components/Chart/ScatterChart';

const format = (n: number) => String(n);
const axes = { xLabel: 'Frame', yLabel: 'Distância', format };

describe('LineChart', () => {
  const series = [
    { key: 'a', label: 'Polegar', values: [1, 3, 2, 5] },
    { key: 'b', label: 'Indicador', values: [2, 2, 4, 1] },
  ];

  it('is a named picture with a caption, and one line per series with as many points as values', () => {
    const { container } = render(<LineChart title="Dedos" series={series} {...axes} />);

    expect(screen.getByRole('img', { name: 'Dedos: Polegar, Indicador' })).toBeInTheDocument();
    expect(screen.getByText('Dedos')).toBeInTheDocument();
    const a = container.querySelector('path[data-series="a"]')?.getAttribute('d') ?? '';
    expect(a.match(/[ML]/g)).toHaveLength(4);
    expect(a.startsWith('M')).toBe(true);
    expect(container.querySelectorAll('path[data-series]')).toHaveLength(2);
  });

  it('gives every line its own colour and its own dash pattern, so colour is not the only difference', () => {
    const { container } = render(<LineChart title="Dedos" series={series} {...axes} />);
    const [a, b] = ['a', 'b'].map((k) => container.querySelector(`path[data-series="${k}"]`));

    expect(a?.getAttribute('stroke')).not.toBe(b?.getAttribute('stroke'));
    expect(a?.getAttribute('stroke-dasharray')).not.toBe(b?.getAttribute('stroke-dasharray'));
  });

  it('repeats each series in a legend', () => {
    render(<LineChart title="Dedos" series={series} {...axes} />);

    const legend = screen.getByRole('list');
    expect(
      within(legend)
        .getAllByRole('listitem')
        .map((li) => li.textContent),
    ).toEqual(['Polegar', 'Indicador']);
  });

  it('starts its y axis at zero when nothing is negative, and labels both axes', () => {
    const { container } = render(<LineChart title="Dedos" series={series} {...axes} />);
    // The y tick labels are the right-aligned ones; the x axis starting at 0 must not hide a y axis that does not.
    const yTicks = Array.from(container.querySelectorAll('text[text-anchor="end"]')).map((t) =>
      Number(t.textContent),
    );
    const labels = Array.from(container.querySelectorAll('text')).map((t) => t.textContent);

    expect(Math.min(...yTicks)).toBe(0);
    expect(labels).toContain('Frame');
    expect(labels).toContain('Distância');
  });

  it('lets the y axis go below zero when a value is negative', () => {
    const { container } = render(
      <LineChart title="N" series={[{ key: 'a', label: 'A', values: [-4, 2, 1] }]} {...axes} />,
    );
    const yTicks = Array.from(container.querySelectorAll('text[text-anchor="end"]')).map((t) =>
      Number(t.textContent),
    );

    expect(Math.min(...yTicks)).toBeLessThan(0);
  });

  it('labels the x axis from where the data starts (the window, not frame zero)', () => {
    const { container } = render(<LineChart title="Dedos" series={series} xStart={50} {...axes} />);
    const ticks = Array.from(container.querySelectorAll('text'))
      .map((t) => Number(t.textContent))
      .filter((n) => !Number.isNaN(n));

    expect(Math.max(...ticks)).toBeGreaterThanOrEqual(53);
    expect(ticks).toContain(50);
  });

  it('draws an axis even with no data', () => {
    const { container } = render(<LineChart title="Nada" series={[]} {...axes} />);

    expect(container.querySelectorAll('path[data-series]')).toHaveLength(0);
    expect(container.querySelectorAll('line').length).toBeGreaterThan(0);
  });
});

describe('ScatterChart', () => {
  it('draws one dot per frame in one path per series', () => {
    const { container } = render(
      <ScatterChart
        title="Dispersão"
        series={[
          { key: 'a', label: 'Polegar', x: [0, 1, 2], y: [2, 1, 0] },
          { key: 'b', label: 'Indicador', x: [5, 6], y: [5, 6] },
        ]}
        {...axes}
      />,
    );

    const a = container.querySelector('path[data-series="a"]');
    expect(a?.getAttribute('data-points')).toBe('3');
    expect(a?.getAttribute('d')?.match(/M/g)).toHaveLength(3);
    expect(
      container.querySelector('path[data-series="b"]')?.getAttribute('d')?.match(/M/g),
    ).toHaveLength(2);
    expect(screen.getByRole('img', { name: 'Dispersão: Polegar, Indicador' })).toBeInTheDocument();
  });

  it('puts the points where their values say: a larger x is further right, a larger y higher up', () => {
    const { container } = render(
      <ScatterChart
        title="D"
        series={[{ key: 'a', label: 'A', x: [0, 10], y: [0, 10] }]}
        {...axes}
      />,
    );
    const points = [
      ...(container.querySelector('path[data-series="a"]')?.getAttribute('d') ?? '').matchAll(
        /M([\d.]+) ([\d.]+)h0/g,
      ),
    ].map((m) => [Number(m[1]), Number(m[2])] as const);

    expect(points).toHaveLength(2);
    expect(points[1]?.[0]).toBeGreaterThan(points[0]?.[0] ?? 0);
    expect(points[1]?.[1]).toBeLessThan(points[0]?.[1] ?? 0); // SVG's y grows downwards
  });
});
