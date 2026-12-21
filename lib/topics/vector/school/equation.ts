import { thVector } from '@/lib/content/th.vector';
import { fillTokens } from '@/lib/core/tokens';
import { Rational } from '@/lib/core/rational';
import { factor, num } from '../latex';
import type { DataOf } from '../types';
import {
  affineLatex,
  allCells,
  asScalar,
  asVector,
  ints,
  isWhole,
  linearLatex,
  type FormSpec,
} from './form';

// v_vector_eq (docs/VECTORS.md §10.3): equations between combinations of u and v. Nothing here has
// components: the answer comes from the coefficients alone.

const LIMIT = 9;
const small = (...values: number[]): boolean =>
  values.every((value) => isWhole(value, -LIMIT, LIMIT) && value !== 0);

const unknownK = { before: fillTokens(thVector.answer.unknown, { x: 'k' }) };

/** pu + qv = ru + sv gives (p − r)u = (s − q)v. */
export const ratioOf = ({ p, q, r, s }: DataOf<'eq_ratio'>): Rational => Rational.of(s - q, p - r);

export const eqRatio: FormSpec<'eq_ratio'> = {
  solve: (data) => asScalar(ratioOf(data)),

  shape({ p, q, r, s }, skill, level) {
    if (skill !== 'v_vector_eq' || level !== 1) return 'eq_ratio is v_vector_eq L1';
    if (!small(p, q, r, s)) return 'coefficients are non-zero and within 9';
    return p !== r && s !== q ? null : 'u = kv needs a k that is not zero';
  },

  numbers: ({ p, q, r, s }) => ints([p, q, r, s]),

  exact(data) {
    // Put u = kv back: both sides are then the same multiple of v.
    const k = ratioOf(data);
    const [left, right] = [
      k.mul(Rational.of(data.p)).add(Rational.of(data.q)),
      k.mul(Rational.of(data.r)).add(Rational.of(data.s)),
    ];
    return left.equals(right) ? null : 'u = kv does not satisfy the equation';
  },

  steps({ p, q, r, s }, correct) {
    const [left, right] = [Rational.of(p - r), Rational.of(s - q)];
    const k = right.div(left);
    const moved = `${linearLatex(ints([p, -r]), ['u', 'u'])} = ${linearLatex(ints([s, -q]), ['v', 'v'])}`;
    const collected = `${linearLatex([left], ['u'])} = ${linearLatex([right], ['v'])}`;
    // The quotient as it first comes out, shown only when it still has to be reduced.
    const lowest = k.n === right.n && k.d === left.n;
    const raw = lowest ? [] : [`\\frac{${num(right)}}{${num(left)}}v`];
    return [
      { labelKey: 'eq_collect', latex: `${moved} \\;\\Rightarrow\\; ${collected}` },
      {
        labelKey: 'eq_divide',
        latex: ['u', ...raw, linearLatex([k], ['v'])].join(' = '),
        value: correct,
      },
    ];
  },

  affix: () => unknownK,
};

/** (ax + b)u + (cy + d)v = eu + fv with u ∦ v: each coefficient matches on its own. */
export function coeffAnswer({ x, y, right }: DataOf<'eq_coeff'>): [Rational, Rational] {
  return [Rational.of(right[0] - x[1], x[0]), Rational.of(right[1] - y[1], y[0])];
}

export const eqCoeff: FormSpec<'eq_coeff'> = {
  solve: (data) => asVector(coeffAnswer(data)),

  shape({ x, y, right }, skill, level) {
    if (skill !== 'v_vector_eq' || level !== 2) return 'eq_coeff is v_vector_eq L2';
    return small(...x, ...y, ...right) ? null : 'coefficients are non-zero and within 9';
  },

  numbers: ({ x, y, right }) => ints([...x, ...y, ...right]),

  exact(data) {
    const [x, y] = coeffAnswer(data);
    const fits = (pair: [number, number], value: Rational, target: number) =>
      value.mul(Rational.of(pair[0])).add(Rational.of(pair[1])).equals(Rational.of(target));
    return fits(data.x, x, data.right[0]) && fits(data.y, y, data.right[1])
      ? null
      : 'x, y do not match the coefficients';
  },

  steps(data, correct) {
    const [x, y] = coeffAnswer(data);
    return [
      {
        labelKey: 'eq_compare',
        latex: `${affineLatex(...data.x, 'x')} = ${data.right[0]},\\quad ${affineLatex(...data.y, 'y')} = ${data.right[1]}`,
        cells: allCells(2),
      },
      { labelKey: 'eq_each', latex: `x = ${num(x)},\\quad y = ${num(y)}`, value: correct },
    ];
  },
};

/** au + bv ∥ cu + kv with u ∦ v: the coefficients are in one ratio, a : c = b : k. */
export const parallelK = ({ a, b, c }: DataOf<'eq_parallel'>): Rational => Rational.of(b * c, a);

export const eqParallel: FormSpec<'eq_parallel'> = {
  solve: (data) => asScalar(parallelK(data)),

  shape({ a, b, c }, skill, level) {
    if (skill !== 'v_vector_eq' || level !== 3) return 'eq_parallel is v_vector_eq L3';
    return small(a, b, c) ? null : 'coefficients are non-zero and within 9';
  },

  numbers: ({ a, b, c }) => ints([a, b, c]),
  products: () => [],

  exact(data) {
    // Parallel means the 2 × 2 determinant of the coefficients is zero.
    const k = parallelK(data);
    const det = k.mul(Rational.of(data.a)).sub(Rational.of(data.b * data.c));
    return det.isZero() ? null : 'the two combinations are not parallel';
  },

  steps({ a, b, c }, correct) {
    const k = Rational.of(b * c, a);
    return [
      { labelKey: 'eq_parallel_ratio', latex: `\\frac{${a}}{${c}} = \\frac{${b}}{k}` },
      {
        labelKey: 'eq_parallel_solve',
        // Cross-multiply first, then divide: a·k = b·c, so k = bc / a.
        latex: `${a === 1 ? '' : a === -1 ? '-' : a}k = ${factor(Rational.of(b))}(${c}) = ${b * c} \\;\\Rightarrow\\; k = \\frac{${b * c}}{${a}} = ${num(k)}`,
        value: correct,
      },
    ];
  },

  affix: () => unknownK,
};
