import { it, expect } from 'vitest';
import { startSum, moveTip, sumOf } from './sumLab';
it('starts on two non-collinear arrows and keeps integer endpoints on the board', () => {
  for (let seed = 0; seed < 1000; seed++) {
    const initial = startSum(seed);
    expect(startSum(seed)).toEqual(initial);
    const { u, v } = initial;
    expect(u[0] * v[1] - u[1] * v[0]).not.toBe(0);
    for (const name of ['u', 'v'] as const) {
      const next = moveTip(initial, name, [seed - 500, 500 - seed]);
      const [x, y] = sumOf(next);
      expect(Math.abs(x) <= 6 && Math.abs(y) <= 4).toBe(true);
      expect([x, y]).toEqual([next.u[0] + next.v[0], next.u[1] + next.v[1]]);
    }
  }
});
it('supports opposite vectors and dragging the second arrow from its new origin', () => {
  const initial = startSum(1);
  const next = moveTip(initial, 'v', [0, 0]);
  expect(sumOf(next)).toEqual([0, 0]);
  expect(next.u).toEqual(initial.u);
  expect(moveTip(initial, 'v', initial.u)).toEqual(initial);
});
