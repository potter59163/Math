import type { Rng } from '@/lib/core/prng';
import { linearExprText } from '../format';
import { isParallel, norm, vec } from '../ops';
import { limitProblem } from '../rules';
import { negativeCombo, oppositeUnit, sizedLikeSpec } from '../school/scaled';
import { solve } from '../solve';
import type { DataOf, ItemBody, LinearTerm, SkillGenerator, Vec } from '../types';
import {
  allVectors,
  drawUntil,
  drawVec,
  lazy,
  nonZero,
  range,
  wrongForm,
  zeroCount,
} from './sample';

// A vector made to order (docs/VECTORS.md §10.7).

const SKILL = 'v_scaled';
const COEFFS = nonZero(3);

function negative(rng: Rng): DataOf<'negative_combo'> {
  return drawUntil(
    () => {
      const terms: LinearTerm[] = [
        { k: rng.pick(COEFFS), name: 'u', vec: drawVec(rng, 2, range(-5, 5)) },
        { k: rng.pick(COEFFS), name: 'v', vec: drawVec(rng, 2, nonZero(5)) },
      ];
      return { form: 'negative_combo', terms } as const;
    },
    (data) =>
      !isParallel(data.terms[0].vec, data.terms[1].vec) &&
      negativeCombo.shape(data, SKILL, 1) === null,
  );
}

/** Vectors with a whole length and squares within the limits, such as (3, 4) and (2, −3, 6). */
const WHOLE = lazy(() => {
  const pool = (size: 2 | 3): Vec[] =>
    allVectors(size, -7, 7)
      .map((parts) => vec(...parts))
      .filter((v) => zeroCount(v) <= size - 2 && norm(v).isRational());
  return { 2: pool(2), 3: pool(3) };
});

function against(rng: Rng): DataOf<'opposite_unit'> {
  const size = rng.chance(1, 3) ? 2 : 3;
  return drawUntil(
    () => ({ form: 'opposite_unit', v: rng.pick(WHOLE()[size]), length: rng.int(2, 9) }) as const,
    (data) => oppositeUnit.shape(data, SKILL, 2) === null && limitProblem(data) === null,
  );
}

const PAIRS: [number, number][] = [
  [1, 1],
  [1, -1],
  [2, 1],
  [1, 2],
  [2, -1],
  [1, -2],
  [1, 0],
  [0, 1],
];

function sized(rng: Rng, opposite: boolean): DataOf<'sized_like'> {
  return drawUntil(
    () => {
      const dim = rng.chance(1, 2) ? 2 : 3;
      const [size, like] = rng.sample(PAIRS, 2);
      return {
        form: 'sized_like',
        u: drawVec(rng, dim, range(-3, 3)),
        v: drawVec(rng, dim, range(-3, 3)),
        size,
        like,
        opposite,
      } as const;
    },
    (data) => sizedLikeSpec.shape(data, SKILL, 3) === null && limitProblem(data) === null,
    2000,
  );
}

/** pu + qv as it is read aloud, with a zero term left out. */
const named = ([p, q]: [number, number]): string =>
  linearExprText(
    [
      { k: p, name: 'u' as const },
      { k: q, name: 'v' as const },
    ].filter(({ k }) => k !== 0),
  );

export const scaled: SkillGenerator = {
  sample(rng, level, { target }) {
    if (level === 1) return negative(rng);
    if (level === 2) return against(rng);
    return sized(rng, target === 'V41_OPPOSITE_NOT_NEGATED' || rng.chance(1, 2));
  },

  body(data): ItemBody {
    switch (data.form) {
      case 'negative_combo':
        return {
          kind: 'vector',
          prompt: { key: 'negative_combo', params: { expr: linearExprText(data.terms) } },
          data,
          grid: { rows: 2, cols: 1 },
          correct: solve(data),
        };
      case 'opposite_unit':
        return {
          kind: 'vector',
          prompt: { key: 'opposite_unit', params: { length: String(data.length) } },
          data,
          grid: { rows: data.v.length, cols: 1 },
          correct: solve(data),
        };
      case 'sized_like':
        return {
          kind: 'vector',
          prompt: {
            key: data.opposite ? 'sized_like_opposite' : 'sized_like_same',
            params: { size: named(data.size), like: named(data.like) },
          },
          data,
          grid: { rows: data.u.length, cols: 1 },
          correct: solve(data),
        };
      default:
        throw wrongForm(SKILL, data.form);
    }
  },
};
