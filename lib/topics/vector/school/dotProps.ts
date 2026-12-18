import { thVector } from '@/lib/content/th.vector';
import { Rational } from '@/lib/core/rational';
import { Surd } from '@/lib/core/surd';
import { degrees, factor, num, surd } from '../latex';
import { angleOfCos, cosOf } from '../ops';
import type { Angle, DataOf } from '../types';
import { asScalar, asSurd, isWhole, type FormSpec } from './form';

// v_dot_props (docs/VECTORS.md §10.9): what |u ± v|² = |u|² ± 2u·v + |v|² gives when the vectors
// themselves are never shown, only their lengths.

interface Norms {
  normU: number;
  normV: number;
}

const sumOfSquares = ({ normU, normV }: Norms): number => normU * normU + normV * normV;
const lengths = ({ normU, normV }: Norms): Rational[] => [Rational.of(normU), Rational.of(normV)];
const lengthSquares = ({ normU, normV }: Norms): Surd[] =>
  [normU, normV].map((size) => Surd.rational(size * size));
const whole = (value: number): Surd => Surd.rational(value);
const signOf = (sign: 1 | -1): string => (sign === 1 ? '+' : '-');
const named = (sign: 1 | -1): string => `|u ${signOf(sign)} v|`;
const root = (value: number): string => surd(Surd.sqrt(value));

/** √75 = 5√3, or just √61 when nothing comes out of the root. */
function rooted(value: number): string {
  const simple = Surd.sqrt(value);
  const raw = `\\sqrt{${value}}`;
  return simple.radicand === value ? raw : `${raw} = ${surd(simple)}`;
}

/** |u ± v|², which lies strictly between (|u| − |v|)² and (|u| + |v|)² unless u ∥ v. */
const possible = (data: Norms, sq: number): boolean => {
  const { normU, normV } = data;
  return sq > (normU - normV) ** 2 && sq < (normU + normV) ** 2;
};

const expanded = (sign: 1 | -1): string =>
  `${named(sign)}^2 = |u|^2 ${signOf(sign)} 2u \\cdot v + |v|^2`;

/** |u ± v|². */
export const normSumSq = (data: DataOf<'norm_sum'>): number =>
  sumOfSquares(data) + data.sign * 2 * data.dot;

export const normSum: FormSpec<'norm_sum'> = {
  solve: (data) => asSurd(Surd.sqrt(normSumSq(data))),

  shape(data, skill, level) {
    if (skill !== 'v_dot_props' || level !== 1) return 'norm_sum is v_dot_props L1';
    if (![data.normU, data.normV].every((size) => isWhole(size, 1, 9))) return 'lengths are 1–9';
    if (!Number.isInteger(data.dot) || data.dot === 0) return 'u·v is a whole number, not zero';
    return possible(data, normSumSq(data)) ? null : 'no two vectors have this u·v';
  },

  numbers: (data) => [...lengths(data), Rational.of(data.dot)],
  products: (data) => [...lengthSquares(data), whole(2 * data.dot)],
  between: (data) => [whole(normSumSq(data))],

  steps(data, correct) {
    const { normU, normV, dot, sign } = data;
    const total = normSumSq(data);
    return [
      {
        labelKey: 'norm_expand',
        latex: `${expanded(sign)} = ${normU}^2 ${signOf(sign)} 2${factor(Rational.of(dot))} + ${normV}^2 = ${total}`,
      },
      {
        labelKey: 'magnitude_root',
        latex: `${named(sign)} = ${rooted(total)}`,
        value: correct,
      },
    ];
  },
};

/** u·v = ±(|u ± v|² − |u|² − |v|²) / 2. */
export const dotFromNorms = (data: DataOf<'dot_from_norms'>): Rational =>
  Rational.of(data.sign * (data.knownSq - sumOfSquares(data)), 2);

export const dotFromNormsSpec: FormSpec<'dot_from_norms'> = {
  solve: (data) => asScalar(dotFromNorms(data)),

  shape(data, skill, level) {
    if (skill !== 'v_dot_props' || level !== 2) return 'dot_from_norms is v_dot_props L2';
    if (![data.normU, data.normV].every((size) => isWhole(size, 1, 9))) return 'lengths are 1–9';
    if (!Number.isInteger(data.knownSq) || !possible(data, data.knownSq)) {
      return 'no two vectors have this |u ± v|';
    }
    return dotFromNorms(data).isZero() ? 'u·v is not zero' : null;
  },

  numbers: lengths,
  products: lengthSquares,
  between: (data) => [whole(data.knownSq)],
  promptLatex: (data) => ({ value: root(data.knownSq) }),

  steps(data, correct) {
    const { normU, normV, knownSq, sign } = data;
    const top =
      sign === 1 ? `${knownSq} - ${normU}^2 - ${normV}^2` : `${normU}^2 + ${normV}^2 - ${knownSq}`;
    return [
      {
        labelKey: 'norm_expand',
        latex: `${expanded(sign)} \\;\\Rightarrow\\; ${knownSq} = ${normU}^2 ${signOf(sign)} 2u \\cdot v + ${normV}^2`,
      },
      {
        labelKey: 'dot_isolate',
        latex: `u \\cdot v = \\frac{${top}}{2} = ${num(dotFromNorms(data))}`,
        value: correct,
      },
    ];
  },
};

/** |u ∓ v|² = 2|u|² + 2|v|² − |u ± v|². */
export const otherSq = (data: DataOf<'parallelogram_law'>): number =>
  2 * sumOfSquares(data) - data.knownSq;

export const parallelogramLaw: FormSpec<'parallelogram_law'> = {
  solve: (data) => asSurd(Surd.sqrt(otherSq(data))),

  shape(data, skill, level) {
    if (skill !== 'v_dot_props' || level !== 3) return 'parallelogram_law is v_dot_props L3';
    if (![data.normU, data.normV].every((size) => isWhole(size, 1, 6))) return 'lengths are 1–6';
    if (!Number.isInteger(data.knownSq) || !possible(data, data.knownSq)) {
      return 'no two vectors have this |u ± v|';
    }
    return data.knownSq === sumOfSquares(data) ? 'the two diagonals are equal' : null;
  },

  numbers: lengths,
  products: lengthSquares,
  between: (data) => [data.knownSq, 2 * sumOfSquares(data), otherSq(data)].map(whole),
  promptLatex: (data) => ({ value: root(data.knownSq) }),

  steps(data, correct) {
    const { normU, normV, knownSq, sign } = data;
    const other = sign === 1 ? -1 : 1;
    const left = otherSq(data);
    return [
      { labelKey: 'law_add', latex: `|u + v|^2 + |u - v|^2 = 2|u|^2 + 2|v|^2` },
      {
        labelKey: 'law_solve',
        latex: `${named(other)}^2 = 2(${normU})^2 + 2(${normV})^2 - ${knownSq} = ${left}`,
      },
      {
        labelKey: 'magnitude_root',
        latex: `${named(other)} = ${rooted(left)}`,
        value: correct,
      },
    ];
  },
};

type ZeroSum = DataOf<'zero_sum_angle'>;

/** u·v when u + v = −w: (|w|² − |u|² − |v|²) / 2. */
const zeroSumDot = (data: ZeroSum): Rational => Rational.of(data.wSq - sumOfSquares(data), 2);

export const zeroSumCos = (data: ZeroSum): Rational =>
  zeroSumDot(data).div(Rational.of(data.normU * data.normV));

export const zeroSumAngle = (data: ZeroSum): Angle | null =>
  angleOfCos(Surd.rational(zeroSumCos(data)));

export const ZERO_SUM_ANGLES: Angle[] = [60, 90, 120];

export const zeroSumAngleSpec: FormSpec<'zero_sum_angle'> = {
  solve(data) {
    const theta = zeroSumAngle(data);
    if (theta === null) throw new Error('solve: the angle is not a standard one');
    return asScalar(Rational.of(theta));
  },

  shape(data, skill, level) {
    if (skill !== 'v_dot_props' || level !== 3) return 'zero_sum_angle is v_dot_props L3';
    if (![data.normU, data.normV].every((size) => isWhole(size, 1, 9))) return 'lengths are 1–9';
    if (!Number.isInteger(data.wSq) || !possible(data, data.wSq)) return 'no such triangle';
    const theta = zeroSumAngle(data);
    return theta !== null && ZERO_SUM_ANGLES.includes(theta)
      ? null
      : 'the angle is 60°, 90° or 120°';
  },

  numbers: lengths,
  products: lengthSquares,
  between: (data) => [whole(data.wSq), Surd.rational(zeroSumDot(data))],
  degrees: () => true,
  promptLatex: (data) => ({ c: root(data.wSq) }),

  exact(data, correct) {
    if (correct.kind !== 'scalar') return 'the answer is an angle';
    const theta = zeroSumAngle(data);
    if (theta === null || !correct.value.equals(Rational.of(theta))) return 'the angle is wrong';
    // Back from the angle: |w|² = |u|² + |v|² + 2|u||v| cos θ.
    const cross = cosOf(theta).mul(2 * data.normU * data.normV);
    return cross.equals(Surd.rational(data.wSq - sumOfSquares(data))) ? null : '|w| does not fit';
  },

  steps(data, correct) {
    const { normU, normV, wSq } = data;
    const theta = zeroSumAngle(data);
    if (theta === null) throw new Error('workedSteps: the angle is not a standard one');
    const d = zeroSumDot(data);
    return [
      {
        labelKey: 'zero_move',
        latex: `u + v = -w \\;\\Rightarrow\\; |u + v|^2 = |w|^2 = ${wSq}`,
      },
      {
        labelKey: 'zero_dot',
        latex: `${normU}^2 + 2u \\cdot v + ${normV}^2 = ${wSq} \\;\\Rightarrow\\; u \\cdot v = ${num(d)}`,
      },
      {
        labelKey: 'cos_result',
        latex: `\\cos\\theta = \\frac{${num(d)}}{${normU} \\cdot ${normV}} = ${num(zeroSumCos(data))}`,
      },
      { labelKey: 'angle_result', latex: `\\theta = ${degrees(theta)}`, value: correct },
    ];
  },

  affix: () => ({ before: thVector.answer.angle, after: thVector.answer.degrees }),
};
