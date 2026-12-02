import { niceTicks } from '../../src/support/ticks';

describe('niceTicks', () => {
  it('rounds the range outwards to round numbers', () => {
    expect(niceTicks(0, 7)).toEqual({ ticks: [0, 2, 4, 6, 8], min: 0, max: 8 });
    expect(niceTicks(0, 1)).toEqual({ ticks: [0, 0.2, 0.4, 0.6, 0.8, 1], min: 0, max: 1 });
  });

  it('writes no floating-point residue: 0.1 + 0.2 is not a tick', () => {
    expect(niceTicks(0, 0.3).ticks).toEqual([0, 0.1, 0.2, 0.3]);
  });

  it('opens a range of no width, so there is always an axis to draw', () => {
    const { ticks, min, max } = niceTicks(3, 3);

    expect(min).toBeLessThan(3);
    expect(max).toBeGreaterThan(3);
    expect(ticks.length).toBeGreaterThan(1);
    expect(niceTicks(0, 0)).toEqual({ ticks: [0, 0.2, 0.4, 0.6, 0.8, 1], min: 0, max: 1 });
  });

  it('gives 0 to 1 for what is not a number', () => {
    expect(niceTicks(NaN, 5)).toEqual({ ticks: [0, 1], min: 0, max: 1 });
    expect(niceTicks(0, Infinity)).toEqual({ ticks: [0, 1], min: 0, max: 1 });
  });

  it('takes its ends in either order', () => {
    expect(niceTicks(7, 0)).toEqual(niceTicks(0, 7));
  });

  it.each([
    [-3.2, 41.7],
    [0.0004, 0.0009],
    [120, 130],
    [-1000, -10],
    [2e5, 9e5],
  ])('covers the data %p to %p with ascending ticks, not too many', (low, high) => {
    const { ticks, min, max } = niceTicks(low, high);

    expect(min).toBeLessThanOrEqual(low);
    expect(max).toBeGreaterThanOrEqual(high);
    expect([...ticks].sort((a, b) => a - b)).toEqual([...ticks]);
    expect(ticks[0]).toBe(min);
    expect(ticks[ticks.length - 1]).toBe(max);
    expect(ticks.length).toBeLessThanOrEqual(12);
  });
});
