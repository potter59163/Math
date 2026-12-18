import type { Rng } from '@/lib/core/prng';
import { Surd, surdText } from '@/lib/core/surd';
import { signed } from '../format';
import { limitProblem } from '../rules';
import {
  dotFromNormsSpec,
  normSum,
  parallelogramLaw,
  ZERO_SUM_ANGLES,
  zeroSumAngleSpec,
} from '../school/dotProps';
import { solve } from '../solve';
import type { DataOf, ItemBody, SkillGenerator } from '../types';
import { drawUntil, nonZero, wrongForm } from './sample';

// Lengths and dot products without the vectors themselves (docs/VECTORS.md §10.9).

const SKILL = 'v_dot_props';
const SIGNS = [1, -1] as const;
const name = (sign: 1 | -1): string => (sign === 1 ? 'u + v' : 'u − v');
const root = (square: number): string => surdText(Surd.sqrt(square));

function sum(rng: Rng): DataOf<'norm_sum'> {
  return drawUntil(
    () =>
      ({
        form: 'norm_sum',
        normU: rng.int(2, 7),
        normV: rng.int(2, 7),
        dot: rng.pick(nonZero(9)),
        sign: rng.pick(SIGNS),
      }) as const,
    (data) => normSum.shape(data, SKILL, 1) === null && limitProblem(data) === null,
  );
}

/** |u|, |v| and a |u ± v|² that some pair of vectors really has. Twice u·v is `twice`. */
function known(rng: Rng, longest: number) {
  const [normU, normV] = [rng.int(2, longest), rng.int(2, longest)];
  const sign = rng.pick(SIGNS);
  // Two times in three u·v comes out whole.
  const twice = rng.chance(2, 3) ? 2 * rng.pick(nonZero(12)) : rng.pick(nonZero(24));
  return { normU, normV, sign, knownSq: normU * normU + normV * normV + sign * twice };
}

function fromNorms(rng: Rng): DataOf<'dot_from_norms'> {
  return drawUntil(
    () => ({ form: 'dot_from_norms', ...known(rng, 7) }) as const,
    (data) => dotFromNormsSpec.shape(data, SKILL, 2) === null && limitProblem(data) === null,
  );
}

function law(rng: Rng): DataOf<'parallelogram_law'> {
  return drawUntil(
    () => ({ form: 'parallelogram_law', ...known(rng, 6) }) as const,
    (data) => parallelogramLaw.shape(data, SKILL, 3) === null && limitProblem(data) === null,
  );
}

/** u + v + w = 0 with the angle between u and v chosen first. */
function zeroSum(rng: Rng, angles: readonly number[]): DataOf<'zero_sum_angle'> {
  return drawUntil(
    () => {
      const [normU, normV] = [rng.int(1, 8), rng.int(1, 8)];
      const theta = rng.pick(angles);
      const twice = theta === 60 ? 1 : theta === 120 ? -1 : 0;
      const wSq = normU * normU + normV * normV + twice * normU * normV;
      return { form: 'zero_sum_angle', normU, normV, wSq } as const;
    },
    (data) => zeroSumAngleSpec.shape(data, SKILL, 3) === null && limitProblem(data) === null,
  );
}

export const dotProps: SkillGenerator = {
  sample(rng, level, { target }) {
    if (level === 1) return sum(rng);
    if (level === 2) return fromNorms(rng);
    // The angle inside the triangle differs from the one between the vectors unless both are 90°.
    if (target === 'V49_ZERO_SUM_SUPPLEMENT') return zeroSum(rng, [60, 120]);
    return rng.chance(1, 2) ? zeroSum(rng, ZERO_SUM_ANGLES) : law(rng);
  },

  body(data): ItemBody {
    const lengths = (norms: { normU: number; normV: number }) => ({
      a: String(norms.normU),
      b: String(norms.normV),
    });
    switch (data.form) {
      case 'norm_sum':
        return {
          kind: 'surd',
          prompt: {
            key: 'norm_sum',
            params: { ...lengths(data), dot: signed(data.dot), target: name(data.sign) },
          },
          data,
          correct: solve(data),
        };
      case 'dot_from_norms':
        return {
          kind: 'scalar',
          prompt: {
            key: 'dot_from_norms',
            params: { ...lengths(data), known: name(data.sign), value: root(data.knownSq) },
          },
          data,
          correct: solve(data),
        };
      case 'parallelogram_law':
        return {
          kind: 'surd',
          prompt: {
            key: 'parallelogram_law',
            params: {
              ...lengths(data),
              known: name(data.sign),
              value: root(data.knownSq),
              target: name(data.sign === 1 ? -1 : 1),
            },
          },
          data,
          correct: solve(data),
        };
      case 'zero_sum_angle':
        return {
          kind: 'scalar',
          prompt: { key: 'zero_sum_angle', params: { ...lengths(data), c: root(data.wSq) } },
          data,
          correct: solve(data),
        };
      default:
        throw wrongForm(SKILL, data.form);
    }
  },
};
