import { thVector } from '@/lib/content/th.vector';
import { Rational } from '@/lib/core/rational';
import { Surd } from '@/lib/core/surd';
import { arrow, degrees, num, surd, surdTuple } from '../latex';
import { angleOfCos, cosOf, norm, normSq, sub, unit } from '../ops';
import { normChain, subChain } from '../hard/kit';
import type { Angle, DataOf, Vec } from '../types';
import { allCells, asScalar, asSurdVector, type FormSpec } from './form';

// v_dircos (docs/VECTORS.md §10.10): the direction cosines of a vector between two points, then the
// third direction angle from the other two.

const whole = (v: Vec): boolean => v.every((part) => part.isInteger());
const nonZero = (v: Vec): number => v.filter((part) => !part.isZero()).length;

export const dircosPoints: FormSpec<'dircos_points'> = {
  solve: ({ A, B }) => asSurdVector(unit(sub(B, A))),

  shape({ A, B }, skill, level) {
    if (skill !== 'v_dircos' || level === 3) return 'dircos_points is v_dircos L1–L2';
    if (A.length !== 3 || B.length !== 3 || !whole(A) || !whole(B)) return 'A and B are in space';
    const AB = sub(B, A);
    if (nonZero(AB) < 2) return 'AB has two non-zero components';
    const rooted = !norm(AB).isRational();
    if (level === 1) return rooted ? 'v_dircos L1 has a whole |AB|' : null;
    return rooted ? null : 'v_dircos L2 has a root in |AB|';
  },

  givens: ({ A, B }) => [
    { label: 'A', kind: 'point', value: A, notation: 'tuple' },
    { label: 'B', kind: 'point', value: B, notation: 'tuple' },
  ],
  numbers: ({ A, B }) => [...A, ...B],
  products: ({ A, B }) => sub(B, A).map((part) => Surd.rational(part.mul(part))),
  between: ({ A, B }) => [
    ...sub(B, A).map((part) => Surd.rational(part)),
    Surd.rational(normSq(sub(B, A))),
  ],

  exact(_data, correct) {
    if (correct.kind !== 'vector') return 'the answer is three cosines';
    const total = correct.value.reduce((sum, part) => sum.add(part.square()), Rational.ZERO);
    return total.equals(Rational.ONE) ? null : 'the squares of the cosines do not add to 1';
  },

  steps({ A, B }, correct) {
    const AB = sub(B, A);
    const name = arrow('A', 'B');
    return [
      {
        labelKey: 'along_vector',
        latex: `${name} = B - A = ${subChain(B, A)}`,
        cells: allCells(3),
      },
      { labelKey: 'dircos_norm', latex: normChain(name, AB) },
      {
        labelKey: 'dircos_result',
        latex: `(\\cos\\alpha, \\cos\\beta, \\cos\\gamma) = ${surdTuple(unit(AB))}`,
        value: correct,
      },
    ];
  },
};

type Third = DataOf<'dircos_third'>;

const cosSq = (theta: Angle): Rational => cosOf(theta).square();

/** cos²γ = 1 − cos²α − cos²β. */
export const thirdCosSq = ({ alpha, beta }: Third): Rational =>
  Rational.ONE.sub(cosSq(alpha)).sub(cosSq(beta));

/** cos γ, positive for an acute γ and negative for an obtuse one; null when no vector fits. */
export function thirdCos(data: Third): Surd | null {
  const rest = thirdCosSq(data);
  if (rest.sign() <= 0) return null;
  const cos = Surd.sqrt(rest);
  return data.obtuse ? cos.neg() : cos;
}

export function thirdAngle(data: Third): Angle | null {
  const cos = thirdCos(data);
  return cos === null ? null : angleOfCos(cos);
}

/** γ when the three direction angles are taken to add up to 180°; null when that leaves no angle. */
export function angleSumGuess({ alpha, beta }: Third): number | null {
  const rest = 180 - alpha - beta;
  return rest > 0 ? rest : null;
}

export const dircosThird: FormSpec<'dircos_third'> = {
  solve(data) {
    const gamma = thirdAngle(data);
    if (gamma === null) throw new Error('solve: no standard third direction angle');
    return asScalar(Rational.of(gamma));
  },

  shape(data, skill, level) {
    if (skill !== 'v_dircos' || level !== 3) return 'dircos_third is v_dircos L3';
    const edge = (theta: Angle): boolean => theta === 0 || theta === 180;
    if (edge(data.alpha) || edge(data.beta)) return 'the vector is off the axes';
    const gamma = thirdAngle(data);
    return gamma === null || edge(gamma) ? 'the third angle is a standard one off the axis' : null;
  },

  degrees: () => true,

  exact(data, correct) {
    const gamma = thirdAngle(data);
    if (gamma === null || correct.kind !== 'scalar') return 'no third angle';
    if (!correct.value.equals(Rational.of(gamma))) return 'the angle is wrong';
    const total = cosSq(data.alpha).add(cosSq(data.beta)).add(cosSq(gamma));
    if (!total.equals(Rational.ONE)) return 'the squares of the cosines do not add to 1';
    return gamma > 90 === data.obtuse ? null : 'the angle is on the wrong side of 90°';
  },

  steps(data, correct) {
    const gamma = thirdAngle(data);
    const cos = thirdCos(data);
    if (gamma === null || cos === null) throw new Error('workedSteps: no third direction angle');
    const { alpha, beta } = data;
    return [
      { labelKey: 'dircos_identity', latex: `\\cos^2\\alpha + \\cos^2\\beta + \\cos^2\\gamma = 1` },
      {
        labelKey: 'dircos_solve',
        latex: `\\cos^2\\gamma = 1 - \\cos^2 ${degrees(alpha)} - \\cos^2 ${degrees(beta)} = 1 - ${num(cosSq(alpha))} - ${num(cosSq(beta))} = ${num(thirdCosSq(data))}`,
      },
      {
        labelKey: 'dircos_pick',
        latex: `\\cos\\gamma = ${surd(cos)},\\; \\gamma = ${degrees(gamma)}`,
        value: correct,
      },
    ];
  },

  affix: () => ({ after: thVector.answer.degrees }),
};
