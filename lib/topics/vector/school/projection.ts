import { Surd } from '@/lib/core/surd';
import { arrow, num, tuple } from '../latex';
import { add, dot, dotTerms, isParallel, isZeroVec, norm, normSq, scale, sub } from '../ops';
import { addChain, dotChain, squaresChain, subChain } from '../hard/kit';
import type { DataOf, Vec } from '../types';
import { allCells, asVector, type FormSpec } from './form';

// v_projection (docs/VECTORS.md §10.8): the vector projection of u on v, then the foot of a
// perpendicular, which is the same projection started from a point.

const whole = (v: Vec): boolean => v.every((part) => part.isInteger());
const nonZero = (v: Vec): number => v.filter((part) => !part.isZero()).length;
const surds = (values: readonly Vec[number][]): Surd[] => values.map((v) => Surd.rational(v));

/** d / n as it first comes out, before it is reduced: −19/11, 27/18. */
const ratio = (d: Vec[number], n: Vec[number]): string =>
  `${d.sign() < 0 ? '-' : ''}\\frac{${num(d.abs())}}{${num(n)}}`;

/** (u·v / |v|²) v. */
export function projectionOf(u: Vec, v: Vec): Vec {
  return scale(dot(u, v).div(normSq(v)), v);
}

/** (u·v / |v|) v: divided by the length once, where its square belongs. */
export function projectionByNorm(u: Vec, v: Vec): Surd[] {
  const k = Surd.rational(dot(u, v)).div(norm(v));
  return v.map((part) => k.mul(part));
}

export const projection: FormSpec<'projection'> = {
  solve: ({ u, v }) => asVector(projectionOf(u, v)),

  shape({ u, v }, skill, level) {
    if (skill !== 'v_projection' || level === 3) return 'projection is v_projection L1–L2';
    const size = level === 1 ? 2 : 3;
    if (u.length !== size || v.length !== size) return `v_projection L${level} is ${size}D`;
    if (!whole(u) || !whole(v)) return 'components are whole numbers';
    if (nonZero(u) < 2 || nonZero(v) < 2) return 'each vector has two non-zero components';
    if (isParallel(u, v)) return 'u already lies along v';
    return dot(u, v).isZero() ? 'u is at right angles to v' : null;
  },

  givens: ({ u, v }) => [
    { label: 'u', kind: 'vector', value: u, notation: 'tuple' },
    { label: 'v', kind: 'vector', value: v, notation: 'tuple' },
  ],
  numbers: ({ u, v }) => [...u, ...v],
  products: ({ u, v }) => surds([...dotTerms(u, v), ...dotTerms(v, v)]),
  between: ({ u, v }) => surds([dot(u, v), normSq(v)]),

  exact({ u, v }) {
    const p = projectionOf(u, v);
    if (!isParallel(p, v)) return 'the projection does not lie along v';
    return dot(sub(u, p), v).isZero() ? null : 'what is left of u is not at right angles to v';
  },

  steps({ u, v }, correct) {
    const [d, n] = [dot(u, v), normSq(v)];
    return [
      {
        labelKey: 'proj_dot',
        latex: `u \\cdot v = ${dotChain(u, v)}`,
        cells: allCells(u.length),
      },
      { labelKey: 'proj_normsq', latex: `|v|^2 = ${squaresChain(v)}` },
      {
        labelKey: 'proj_result',
        latex: `\\frac{u \\cdot v}{|v|^2}v = ${ratio(d, n)}${tuple(v)} = ${tuple(projectionOf(u, v))}`,
        value: correct,
      },
    ];
  },
};

type Foot = DataOf<'foot'>;

/** BA and BC: the vector to project, and the line it is projected on. */
export const footSides = ({ A, B, C }: Foot): [Vec, Vec] => [sub(A, B), sub(C, B)];

/** BH, from B along the line to the foot. */
export const footAlong = (data: Foot): Vec => projectionOf(...footSides(data));

export const footOf = (data: Foot): Vec => add(data.B, footAlong(data));

export const foot: FormSpec<'foot'> = {
  solve: (data) => asVector(footOf(data)),

  shape(data, skill, level) {
    const { A, B, C } = data;
    if (skill !== 'v_projection' || level !== 3) return 'foot is v_projection L3';
    if (![2, 3].includes(A.length) || B.length !== A.length || C.length !== A.length) {
      return 'A, B and C share a size';
    }
    if (![A, B, C].every(whole)) return 'coordinates are whole numbers';
    const [BA, BC] = footSides(data);
    if (isZeroVec(BC) || isZeroVec(BA) || isParallel(BA, BC)) return 'A is off the line BC';
    if (dot(BA, BC).isZero()) return 'the foot is B itself';
    // Leaving B out (V45) has to be wrong in two coordinates (rule 3).
    return nonZero(B) >= 2 ? null : 'B has two non-zero coordinates';
  },

  givens: ({ A, B, C }) => [
    { label: 'A', kind: 'point', value: A, notation: 'tuple' },
    { label: 'B', kind: 'point', value: B, notation: 'tuple' },
    { label: 'C', kind: 'point', value: C, notation: 'tuple' },
  ],
  numbers: ({ A, B, C }) => [...A, ...B, ...C],
  products(data) {
    const [BA, BC] = footSides(data);
    return surds([...dotTerms(BA, BC), ...dotTerms(BC, BC)]);
  },
  between(data) {
    const [BA, BC] = footSides(data);
    return surds([...BA, ...BC, dot(BA, BC), normSq(BC)]);
  },

  exact(data) {
    const [, BC] = footSides(data);
    const H = footOf(data);
    if (!isParallel(sub(H, data.B), BC)) return 'H is off the line BC';
    return dot(sub(data.A, H), BC).isZero() ? null : 'AH is not at right angles to BC';
  },

  steps(data, correct) {
    const [BA, BC] = footSides(data);
    const [d, n] = [dot(BA, BC), normSq(BC)];
    const [toA, toC, toH] = [arrow('B', 'A'), arrow('B', 'C'), arrow('B', 'H')];
    return [
      {
        labelKey: 'foot_vectors',
        latex: `${toA} = ${subChain(data.A, data.B)},\\; ${toC} = ${subChain(data.C, data.B)}`,
        cells: allCells(BA.length),
      },
      {
        labelKey: 'proj_dot',
        latex: `${toA} \\cdot ${toC} = ${dotChain(BA, BC)},\\; |${toC}|^2 = ${squaresChain(BC)}`,
      },
      {
        labelKey: 'foot_along',
        latex: `${toH} = ${ratio(d, n)}${tuple(BC)} = ${tuple(footAlong(data))}`,
      },
      {
        labelKey: 'foot_point',
        latex: `H = B + ${toH} = ${addChain(data.B, footAlong(data))}`,
        value: correct,
      },
    ];
  },
};
