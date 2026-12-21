import { Rational } from '@/lib/core/rational';
import { num, tuple } from '../latex';
import { add, isZeroVec, scale, sub } from '../ops';
import { addChain, subChain } from '../hard/kit';
import type { DataOf, Vec } from '../types';
import { allCells, asVector, isWhole, type FormSpec } from './form';

// v_endpoint (docs/VECTORS.md §10.5): the other end of a vector whose one end is known, and the point
// that cuts a segment in a given ratio.

const AB = '\\overrightarrow{AB}';

/** B = A + AB, and A = B − AB. */
export function otherEnd({ known, v, ask }: DataOf<'endpoint'>): Vec {
  return ask === 'end' ? add(known, v) : sub(known, v);
}

const whole = (v: Vec): boolean => v.every((part) => part.isInteger());
const nonZero = (v: Vec): number => v.filter((part) => !part.isZero()).length;

export const endpoint: FormSpec<'endpoint'> = {
  solve: (data) => asVector(otherEnd(data)),

  shape({ known, v }, skill, level) {
    if (skill !== 'v_endpoint' || level === 3) return 'endpoint is v_endpoint L1–L2';
    const size = level === 1 ? 2 : 3;
    if (known.length !== size || v.length !== size) return `v_endpoint L${level} is ${size}D`;
    if (!whole(known) || !whole(v)) return 'coordinates are whole numbers';
    return nonZero(v) >= 2 ? null : 'the vector moves in at least two coordinates';
  },

  givens: ({ known, v, ask }) => [
    { label: ask === 'end' ? 'A' : 'B', kind: 'point', value: known, notation: 'tuple' },
    { label: AB, kind: 'vector', value: v, notation: 'tuple' },
  ],
  numbers: ({ known, v }) => [...known, ...v],

  steps(data, correct) {
    const { known, v, ask } = data;
    const [found, from, sign] = ask === 'end' ? ['B', 'A', '+'] : ['A', 'B', '-'];
    return [
      {
        labelKey: ask === 'end' ? 'endpoint_end' : 'endpoint_start',
        latex: `${found} = ${from} ${sign} ${AB}`,
        cells: allCells(known.length),
      },
      {
        labelKey: 'endpoint_result',
        latex: `${found} = ${tuple(known)} ${sign} ${tuple(v)} = ${tuple(otherEnd(data))}`,
        value: correct,
      },
    ];
  },
};

/** P = A + m/(m + n) · AB. */
export function along({ A, B, m, n }: DataOf<'point_along'>): Vec {
  return add(A, scale(Rational.of(m, m + n), sub(B, A)));
}

export const pointAlong: FormSpec<'point_along'> = {
  solve: (data) => asVector(along(data)),

  shape({ A, B, m, n }, skill, level) {
    if (skill !== 'v_endpoint' || level !== 3) return 'point_along is v_endpoint L3';
    if (A.length !== 3 || B.length !== 3 || !whole(A) || !whole(B)) return 'A and B are in space';
    if (![m, n].every((part) => isWhole(part, 1, 4)) || m === n) {
      return 'the ratio is of two different whole numbers up to 4';
    }
    const AtoB = sub(B, A);
    if (isZeroVec(AtoB) || nonZero(AtoB) < 2) return 'AB moves in at least two coordinates';
    return whole(along({ form: 'point_along', A, B, m, n })) ? null : 'P has whole coordinates';
  },

  givens: ({ A, B }) => [
    { label: 'A', kind: 'point', value: A, notation: 'tuple' },
    { label: 'B', kind: 'point', value: B, notation: 'tuple' },
  ],
  numbers: ({ A, B }) => [...A, ...B],

  exact(data) {
    // n · AP = m · PB, which is what AP : PB = m : n says.
    const P = along(data);
    const [AP, PB] = [sub(P, data.A), sub(data.B, P)];
    const same = scale(Rational.of(data.n), AP).every((part, i) =>
      part.equals(PB[i].mul(Rational.of(data.m))),
    );
    return same ? null : 'P does not cut AB in the ratio';
  },

  steps(data, correct) {
    const { A, B, m, n } = data;
    const AtoB = sub(B, A);
    const share = Rational.of(m, m + n);
    const AP = scale(share, AtoB);
    return [
      { labelKey: 'along_vector', latex: `${AB} = B - A = ${subChain(B, A)}`, cells: allCells(3) },
      {
        labelKey: 'along_fraction',
        latex: `\\overrightarrow{AP} = \\frac{${m}}{${m} + ${n}}${AB} = ${num(share)}${tuple(AtoB)} = ${tuple(AP)}`,
      },
      {
        labelKey: 'along_point',
        latex: `P = A + \\overrightarrow{AP} = ${addChain(A, AP)}`,
        value: correct,
      },
    ];
  },
};
