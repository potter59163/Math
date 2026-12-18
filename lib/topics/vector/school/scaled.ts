import { Rational } from '@/lib/core/rational';
import { Surd } from '@/lib/core/surd';
import { squares, surd, surdTuple, tuple } from '../latex';
import { combine, isParallel, isZeroVec, neg, norm, normSq, scale, unit } from '../ops';
import { normChain } from '../hard/kit';
import type { DataOf, LinearTerm, Vec } from '../types';
import type { Step } from '../worked';
import {
  allCells,
  asSurdVector,
  asVector,
  ints,
  isWhole,
  linearLatex,
  type FormSpec,
} from './form';

// v_scaled (docs/VECTORS.md §10.7): a vector made to order. Its negative, then one of a given length
// against a direction, then a length borrowed from one vector and a direction from another.

const NAMES = ['u', 'v'];
const whole = (v: Vec): boolean => v.every((part) => part.isInteger());
const nonZero = (v: Vec): number => v.filter((part) => !part.isZero()).length;
const squaresOf = (v: Vec): Surd[] => v.map((part) => Surd.rational(part.mul(part)));

const comboVec = (terms: readonly Pick<LinearTerm, 'k' | 'vec'>[]): Vec =>
  combine(terms.map(({ k, vec }) => ({ k: Rational.of(k), vec })));

export const negatedCombo = ({ terms }: DataOf<'negative_combo'>): Vec => neg(comboVec(terms));

/** −(pu + qv) with the sign changed on the first term alone. */
export const partlyNegated = ({ terms }: DataOf<'negative_combo'>): Vec =>
  comboVec(terms.map((term, i) => (i === 0 ? { ...term, k: -term.k } : term)));

export const negativeCombo: FormSpec<'negative_combo'> = {
  solve: (data) => asVector(negatedCombo(data)),

  shape(data, skill, level) {
    const { terms } = data;
    if (skill !== 'v_scaled' || level !== 1) return 'negative_combo is v_scaled L1';
    if (terms.length !== 2 || terms[0].name !== 'u' || terms[1].name !== 'v') return 'pu + qv';
    if (!terms.every(({ k }) => isWhole(Math.abs(k), 1, 4))) return 'coefficients are ±1 to ±4';
    if (!terms.every(({ vec }) => vec.length === 2 && whole(vec))) return 'u and v are 2D';
    if (isZeroVec(terms[0].vec) || isZeroVec(negatedCombo(data))) return 'nothing to negate';
    // The second term is the one V40 leaves alone, so it has to matter in both components (rule 3).
    return nonZero(terms[1].vec) === 2 ? null : 'v has two non-zero components';
  },

  givens: ({ terms }) =>
    terms.map(({ name, vec }) => ({ label: name, kind: 'vector', value: vec, notation: 'tuple' })),
  numbers: ({ terms }) => terms.flatMap(({ k, vec }) => [Rational.of(k), ...vec]),
  products: ({ terms }) =>
    terms.flatMap(({ k, vec }) => vec.map((part) => Surd.rational(part.mul(Rational.of(k))))),

  steps(data, correct) {
    const coeffs = ints(data.terms.map(({ k }) => k));
    const flipped = coeffs.map((k) => k.neg());
    const parts = data.terms.map(({ k, vec }) => tuple(scale(Rational.of(-k), vec)));
    return [
      {
        labelKey: 'negative_distribute',
        latex: `-\\left(${linearLatex(coeffs, NAMES)}\\right) = ${linearLatex(flipped, NAMES)}`,
        cells: allCells(2),
      },
      {
        labelKey: 'negative_result',
        latex: `${parts.join(' + ')} = ${tuple(negatedCombo(data))}`,
        value: correct,
      },
    ];
  },
};

/** The vector `length` long that points against v. */
export const opposite = ({ v, length }: DataOf<'opposite_unit'>): Surd[] =>
  unit(v).map((part) => part.mul(-length));

export const oppositeUnit: FormSpec<'opposite_unit'> = {
  solve: (data) => asSurdVector(opposite(data)),

  shape({ v, length }, skill, level) {
    if (skill !== 'v_scaled' || level !== 2) return 'opposite_unit is v_scaled L2';
    if (![2, 3].includes(v.length) || !whole(v) || nonZero(v) < 2) {
      return 'v has at least two non-zero whole components';
    }
    if (!norm(v).isRational()) return 'v_scaled L2 has a whole |v|';
    return isWhole(length, 2, 9) ? null : 'the length is 2–9';
  },

  givens: ({ v }) => [{ label: 'v', kind: 'vector', value: v, notation: 'tuple' }],
  numbers: ({ v, length }) => [...v, Rational.of(length)],
  products: ({ v }) => squaresOf(v),
  between: ({ v }) => [Surd.rational(normSq(v))],

  exact(data) {
    const answer = opposite(data);
    const lengthSq = answer.reduce((total, part) => total.add(part.square()), Rational.ZERO);
    if (!lengthSq.equals(Rational.of(data.length * data.length))) return 'the length is wrong';
    const against = answer.every((part, i) => part.sign() === -data.v[i].sign());
    return against ? null : 'the answer does not point against v';
  },

  steps(data, correct) {
    const { v, length } = data;
    return [
      {
        labelKey: 'unit_norm',
        latex: `|v| = \\sqrt{${squares(v)}} = ${surd(norm(v))}`,
        cells: allCells(v.length),
      },
      { labelKey: 'opposite_unit', latex: `\\frac{v}{|v|} = ${surdTuple(unit(v))}` },
      {
        labelKey: 'opposite_result',
        latex: `-${length} \\cdot \\frac{v}{|v|} = ${surdTuple(opposite(data))}`,
        value: correct,
      },
    ];
  },
};

type Sized = DataOf<'sized_like'>;

const pair = ({ u, v }: Sized, [p, q]: [number, number]): Vec =>
  combine([
    { k: Rational.of(p), vec: u },
    { k: Rational.of(q), vec: v },
  ]);

/** The vector whose length is wanted, and the one whose direction is. */
export const sizeVec = (data: Sized): Vec => pair(data, data.size);
export const likeVec = (data: Sized): Vec => pair(data, data.like);

/** |pu + qv| / |ru + sv| times ru + sv, turned round when the item asks for the opposite direction. */
export function sizedLike(data: Sized): Surd[] {
  const ratio = Surd.sqrt(normSq(sizeVec(data)).div(normSq(likeVec(data))));
  const k = data.opposite ? ratio.neg() : ratio;
  return likeVec(data).map((part) => k.mul(part));
}

/** The same with the length multiplied straight onto ru + sv, which is not one unit long. */
export function sizedNotUnit(data: Sized): Surd[] {
  const length = norm(sizeVec(data));
  const k = data.opposite ? length.neg() : length;
  return likeVec(data).map((part) => k.mul(part));
}

const isPair = (values: readonly number[]): boolean =>
  values.length === 2 && values.every((k) => isWhole(k, -3, 3)) && values.some((k) => k !== 0);

export const sizedLikeSpec: FormSpec<'sized_like'> = {
  solve: (data) => asSurdVector(sizedLike(data)),

  shape(data, skill, level) {
    const { u, v, size, like } = data;
    if (skill !== 'v_scaled' || level !== 3) return 'sized_like is v_scaled L3';
    if (![2, 3].includes(u.length) || u.length !== v.length) return 'u and v share a size';
    if (!whole(u) || !whole(v)) return 'u and v have whole components';
    if (!isPair(size) || !isPair(like)) return 'coefficients are whole, up to ±3';
    if (isZeroVec(u) || isZeroVec(v)) return 'u and v are not zero';
    if (isParallel(u, v)) return 'u and v are not parallel';
    if (size[0] === like[0] && size[1] === like[1]) return 'the length and direction differ';
    if (isZeroVec(sizeVec(data))) return 'the length is not zero';
    if (nonZero(likeVec(data)) < 2) return 'the direction has two non-zero components';
    if (!data.parallel) return null;
    const first = likeVec(data)[0].sign();
    if (first === 0) return 'a parallel item goes by a first component that is not zero';
    return data.opposite === first < 0 ? null : 'a parallel item names a positive first component';
  },

  givens: ({ u, v }) => [
    { label: 'u', kind: 'vector', value: u, notation: 'tuple' },
    { label: 'v', kind: 'vector', value: v, notation: 'tuple' },
  ],
  numbers: ({ u, v, size, like }) => [...u, ...v, ...ints(size), ...ints(like)],
  products: (data) => squaresOf([...sizeVec(data), ...likeVec(data)]),
  between: (data) =>
    [normSq(sizeVec(data)), normSq(likeVec(data))].map((value) => Surd.rational(value)),

  exact(data) {
    const answer = sizedLike(data);
    const lengthSq = answer.reduce((total, part) => total.add(part.square()), Rational.ZERO);
    if (!lengthSq.equals(normSq(sizeVec(data)))) return 'the length is wrong';
    const way = data.opposite ? -1 : 1;
    const along = answer.every((part, i) => part.sign() === way * likeVec(data)[i].sign());
    return along ? null : 'the direction is wrong';
  },

  steps(data, correct) {
    const [a, b] = [sizeVec(data), likeVec(data)];
    const [sizeName, likeName] = [data.size, data.like].map((k) => linearLatex(ints(k), NAMES));
    const measured = (name: string, w: Vec): string =>
      `${name} = ${tuple(w)},\\; ${normChain(name, w)}`;
    const ratio = `\\frac{${surd(norm(a))}}{${surd(norm(b))}}${tuple(b)}`;
    const lead: Step[] = [
      { labelKey: 'sized_size', latex: measured(sizeName, a), cells: allCells(a.length) },
      { labelKey: 'sized_direction', latex: measured(likeName, b) },
    ];
    if (data.parallel) {
      // Both ways are parallel; the item names the one whose first component is positive.
      const along = sizedLike({ ...data, opposite: false });
      return [
        ...lead,
        {
          labelKey: 'sized_parallel',
          latex: `\\pm ${ratio} = \\pm ${surdTuple(along)} \\;\\Rightarrow\\; ${surdTuple(sizedLike(data))}`,
          value: correct,
        },
      ];
    }
    return [
      ...lead,
      {
        labelKey: 'sized_result',
        latex: `${data.opposite ? '-' : ''}${ratio} = ${surdTuple(sizedLike(data))}`,
        value: correct,
      },
    ];
  },
};
