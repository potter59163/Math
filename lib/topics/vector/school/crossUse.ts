import { Rational } from '@/lib/core/rational';
import { Surd } from '@/lib/core/surd';
import { surd, surdTuple, tuple } from '../latex';
import { cosAngle, cross, crossTerms, isParallel, norm, normSq, unit } from '../ops';
import { crossLatex, normChain } from '../hard/kit';
import type { DataOf, Vec } from '../types';
import type { Step } from '../worked';
import {
  allCells,
  asSurd,
  asSurdVector,
  asVector,
  isWhole,
  linearLatex,
  type FormSpec,
} from './form';

// v_cross_use (docs/VECTORS.md §10.11): the cross product of i, j and k by their own rules, sin θ from
// |u × v|, and a vector at right angles to two others.

const AXES = ['\\mathbf{i}', '\\mathbf{j}', '\\mathbf{k}'];
const whole = (v: Vec): boolean => v.every((part) => part.isInteger());
const nonZero = (v: Vec): number => v.filter((part) => !part.isZero()).length;
const axesOf = (v: Vec): number[] => v.flatMap((part, i) => (part.isZero() ? [] : [i]));
const ijk = (v: Vec): string => linearLatex(v, AXES);
const bracketed = (v: Vec): string => (nonZero(v) > 1 ? `\\left(${ijk(v)}\\right)` : ijk(v));
const squaresOf = (v: Vec): Surd[] => v.map((part) => Surd.rational(part.mul(part)));
const crossProducts = (u: Vec, v: Vec): Surd[] =>
  crossTerms(u, v).flatMap(([first, second]) => [Surd.rational(first), Surd.rational(second)]);

/** e_a × e_b for two different axes: the third axis, with + when a → b follows i → j → k → i. */
function basisProduct(a: number, b: number): { axis: number; sign: 1 | -1 } {
  return { axis: 3 - a - b, sign: (b - a + 3) % 3 === 1 ? 1 : -1 };
}

export const basisCross: FormSpec<'basis_cross'> = {
  solve: ({ u, v }) => asVector(cross(u, v)),

  shape({ u, v }, skill, level) {
    if (skill !== 'v_cross_use' || level !== 1) return 'basis_cross is v_cross_use L1';
    if (u.length !== 3 || v.length !== 3 || !whole(u) || !whole(v)) return 'u and v are in space';
    const counts = [nonZero(u), nonZero(v)].sort();
    if (counts[0] !== 1 || counts[1] !== 2) return 'one vector is along an axis, the other on two';
    if (new Set([...axesOf(u), ...axesOf(v)]).size !== 3) return 'the three axes all appear';
    return [...u, ...v].every((part) => isWhole(Math.abs(part.n), 0, 5))
      ? null
      : 'coefficients are up to ±5';
  },

  numbers: ({ u, v }) => [...u, ...v].filter((part) => !part.isZero()),
  products: ({ u, v }) =>
    axesOf(u).flatMap((a) => axesOf(v).map((b) => Surd.rational(u[a].mul(v[b])))),
  promptLatex: ({ u, v }) => ({ left: bracketed(u), right: bracketed(v) }),

  steps({ u, v }, correct) {
    const pairs = axesOf(u).flatMap((a) => axesOf(v).map((b) => ({ a, b, k: u[a].mul(v[b]) })));
    const product = ({ a, b }: { a: number; b: number }): string => `${AXES[a]} \\times ${AXES[b]}`;
    const whole = `${bracketed(u)} \\times ${bracketed(v)}`;
    const rules = pairs.map((pair) => {
      const { axis, sign } = basisProduct(pair.a, pair.b);
      return `${product(pair)} = ${sign < 0 ? '-' : ''}${AXES[axis]}`;
    });
    return [
      {
        labelKey: 'basis_distribute',
        latex: `${whole} = ${linearLatex(
          pairs.map(({ k }) => k),
          pairs.map((pair) => `\\left(${product(pair)}\\right)`),
        )}`,
        cells: allCells(3),
      },
      { labelKey: 'basis_cycle', latex: rules.join(',\\; ') },
      { labelKey: 'basis_result', latex: `${whole} = ${ijk(cross(u, v))}`, value: correct },
    ];
  },
};

/** sin θ = |u × v| / (|u||v|). */
export function sinOfAngle(u: Vec, v: Vec): Surd {
  return norm(cross(u, v)).div(norm(u).mul(norm(v)));
}

export const sinFromCross: FormSpec<'sin_from_cross'> = {
  solve: ({ u, v }) => asSurd(sinOfAngle(u, v)),

  shape({ u, v }, skill, level) {
    if (skill !== 'v_cross_use' || level !== 2) return 'sin_from_cross is v_cross_use L2';
    if (u.length !== 3 || v.length !== 3 || !whole(u) || !whole(v)) return 'u and v are in space';
    if (nonZero(u) < 2 || nonZero(v) < 2) return 'each vector has two non-zero components';
    return isParallel(u, v) ? 'u and v are parallel' : null;
  },

  givens: ({ u, v }) => [
    { label: 'u', kind: 'vector', value: u, notation: 'tuple' },
    { label: 'v', kind: 'vector', value: v, notation: 'tuple' },
  ],
  numbers: ({ u, v }) => [...u, ...v],
  products: ({ u, v }) => [...crossProducts(u, v), ...squaresOf([...u, ...v, ...cross(u, v)])],
  between: ({ u, v }) =>
    [...cross(u, v), normSq(cross(u, v)), normSq(u), normSq(v)].map((value) =>
      Surd.rational(value),
    ),

  exact({ u, v }, correct) {
    if (correct.kind !== 'surd' || correct.value.sign() <= 0) return 'sin θ is positive';
    // sin²θ + cos²θ = 1, with cos θ from the dot product.
    const total = correct.value.square().add(cosAngle(u, v).square());
    return total.equals(Rational.ONE) ? null : 'sin²θ + cos²θ is not 1';
  },

  steps({ u, v }, correct) {
    const n = cross(u, v);
    return [
      { labelKey: 'sin_cross', latex: `u \\times v = ${tuple(n)}` },
      {
        labelKey: 'sin_norms',
        latex: `|u \\times v| = ${surd(norm(n))},\\; |u| = ${surd(norm(u))},\\; |v| = ${surd(norm(v))}`,
      },
      {
        labelKey: 'sin_ratio',
        latex: `\\sin\\theta = \\frac{${surd(norm(n))}}{${surd(norm(u))} \\cdot ${surd(norm(v))}} = ${surd(sinOfAngle(u, v))}`,
        value: correct,
      },
    ];
  },
};

type Perp = DataOf<'perp_both'>;

/** +1 or −1: which of ±(u × v) has a positive first component. */
export const perpSign = ({ u, v }: Perp): 1 | -1 => (cross(u, v)[0].sign() < 0 ? -1 : 1);

export const perpBoth = (data: Perp): Surd[] =>
  unit(cross(data.u, data.v)).map((part) => part.mul(perpSign(data) * data.length));

/** The same with the length multiplied onto u × v as it stands. */
export const perpNotUnit = (data: Perp): Surd[] =>
  cross(data.u, data.v).map((part) =>
    Surd.rational(part.mul(Rational.of(perpSign(data) * data.length))),
  );

export const perpBothSpec: FormSpec<'perp_both'> = {
  solve: (data) => asSurdVector(perpBoth(data)),

  shape({ u, v, length }, skill, level) {
    if (skill !== 'v_cross_use' || level !== 3) return 'perp_both is v_cross_use L3';
    if (u.length !== 3 || v.length !== 3 || !whole(u) || !whole(v)) return 'u and v are in space';
    if (isParallel(u, v)) return 'u and v are parallel';
    const n = cross(u, v);
    if (n[0].isZero()) return 'the first component of u × v is not zero';
    if (nonZero(n) < 2) return 'u × v has two non-zero components';
    return isWhole(length, 1, 9) ? null : 'the length is 1–9';
  },

  givens: ({ u, v }) => [
    { label: 'u', kind: 'vector', value: u, notation: 'tuple' },
    { label: 'v', kind: 'vector', value: v, notation: 'tuple' },
  ],
  numbers: ({ u, v, length }) => [...u, ...v, Rational.of(length)],
  products: ({ u, v }) => [...crossProducts(u, v), ...squaresOf(cross(u, v))],
  between: ({ u, v }) => [...cross(u, v), normSq(cross(u, v))].map((value) => Surd.rational(value)),

  exact(data) {
    const answer = perpBoth(data);
    const against = (w: Vec): boolean => {
      const total = answer.reduce<Surd | null>(
        (sum, part, i) => (sum === null ? null : sum.addSame(part.mul(w[i]))),
        Surd.ZERO,
      );
      return total !== null && total.isZero();
    };
    if (!against(data.u) || !against(data.v)) return 'the answer is not at right angles to both';
    const lengthSq = answer.reduce((total, part) => total.add(part.square()), Rational.ZERO);
    if (!lengthSq.equals(Rational.of(data.length * data.length))) return 'the length is wrong';
    return answer[0].sign() > 0 ? null : 'the first component is not positive';
  },

  steps(data, correct) {
    const n = cross(data.u, data.v);
    const k = perpSign(data) * data.length;
    const direction = '\\frac{u \\times v}{|u \\times v|}';
    const lead: Step[] = [
      {
        labelKey: 'perp_cross',
        latex: crossLatex(data.u, data.v, 'u \\times v', tuple(n)),
        cells: allCells(3),
        visual: { kind: 'cross', a: data.u, b: data.v, names: ['u', 'v'] },
      },
      { labelKey: 'perp_norm', latex: normChain('u \\times v', n) },
    ];
    const answer = surdTuple(perpBoth(data));
    // Already one unit long and pointing the right way: dividing by the length is the last step.
    if (k === 1) {
      return [
        ...lead,
        { labelKey: 'perp_unit', latex: `${direction} = ${answer}`, value: correct },
      ];
    }
    return [
      ...lead,
      { labelKey: 'perp_unit', latex: `${direction} = ${surdTuple(unit(n))}` },
      {
        labelKey: 'perp_sign',
        latex: `${k === -1 ? '-' : `${k} \\cdot `}${direction} = ${answer}`,
        value: correct,
      },
    ];
  },
};
