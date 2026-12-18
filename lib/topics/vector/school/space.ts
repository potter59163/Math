import { Rational } from '@/lib/core/rational';
import { Surd } from '@/lib/core/surd';
import { num, squares, surd, tuple } from '../latex';
import { normSq, sub } from '../ops';
import type { DataOf, SpaceTarget, Vec } from '../types';
import type { Step } from '../worked';
import { allCells, asSurd, asVector, type FormSpec } from './form';

// v_space (docs/VECTORS.md §10.4): a point of space dropped onto a coordinate plane or axis, and how
// far it is from one.

const AXES = ['x', 'y', 'z'] as const;

/** The coordinates a point keeps on each plane or axis; the rest become zero. */
const KEPT: Record<SpaceTarget, readonly number[]> = {
  xy: [0, 1],
  yz: [1, 2],
  xz: [0, 2],
  x: [0],
  y: [1],
  z: [2],
};

export const isPlane = (target: SpaceTarget | 'origin'): boolean =>
  target !== 'origin' && KEPT[target].length === 2;

/** The foot of the perpendicular from P: P with every other coordinate set to zero. */
export function projected(P: Vec, onto: SpaceTarget): Vec {
  return P.map((part, i) => (KEPT[onto].includes(i) ? part : Rational.ZERO));
}

/** What the projection leaves behind, which is P − P′. */
export const dropped = (P: Vec, onto: SpaceTarget): Vec => sub(P, projected(P, onto));

const isPoint = (P: Vec): boolean =>
  P.length === 3 && P.every((part) => part.isInteger() && !part.isZero());

const zeroed = (onto: SpaceTarget): string =>
  AXES.filter((_, i) => !KEPT[onto].includes(i))
    .map((axis) => `${axis} = 0`)
    .join(',\\; ');

export const spaceProjection: FormSpec<'space_projection'> = {
  solve: ({ P, onto }) => asVector(projected(P, onto)),

  shape({ P }, skill, level) {
    if (skill !== 'v_space' || level !== 1) return 'space_projection is v_space L1';
    return isPoint(P) ? null : 'P is a point of space off every coordinate plane';
  },

  givens: ({ P }) => [{ label: 'P', kind: 'point', value: P, notation: 'tuple' }],
  numbers: ({ P }) => P,

  steps: ({ P, onto }, correct) => [
    { labelKey: 'space_zero', latex: zeroed(onto), cells: allCells(3) },
    { labelKey: 'space_point', latex: `P' = ${tuple(projected(P, onto))}`, value: correct },
  ],
};

/** Distance to a plane or axis is the length of what its projection drops; to the origin, of P. */
export function gap({ P, from }: DataOf<'space_distance'>): Vec {
  return from === 'origin' ? P : dropped(P, from);
}

export const spaceDistance: FormSpec<'space_distance'> = {
  solve: (data) => asSurd(Surd.sqrt(normSq(gap(data)))),

  shape({ P }, skill, level) {
    if (skill !== 'v_space' || level !== 2) return 'space_distance is v_space L2';
    return isPoint(P) ? null : 'P is a point of space off every coordinate plane';
  },

  givens: ({ P }) => [{ label: 'P', kind: 'point', value: P, notation: 'tuple' }],
  numbers: ({ P }) => P,
  products: (data) => gap(data).map((part) => Surd.rational(part.mul(part))),
  between: (data) => [Surd.rational(normSq(gap(data)))],

  steps(data, correct): Step[] {
    const { P, from } = data;
    const left = gap(data).filter((part) => !part.isZero());
    const total = normSq(gap(data));
    const root = `\\sqrt{${num(total)}} = ${surd(Surd.sqrt(total))}`;
    if (from === 'origin') {
      return [
        { labelKey: 'space_origin', latex: `d^2 = ${squares(left)} = ${num(total)}` },
        { labelKey: 'magnitude_root', latex: `d = ${root}`, value: correct },
      ];
    }
    return [
      { labelKey: 'space_foot', latex: `P' = ${tuple(projected(P, from))}` },
      {
        labelKey: 'space_gap',
        latex: `d = |PP'| = \\sqrt{${squares(left)}} = ${surd(Surd.sqrt(total))}`,
        value: correct,
      },
    ];
  },
};
