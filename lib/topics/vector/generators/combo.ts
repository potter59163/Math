import { Rational } from '@/lib/core/rational';
import type { Rng } from '@/lib/core/prng';
import { add, scale } from '../ops';
import { cramer, det } from '../school/combo';
import { solve } from '../solve';
import type { DataOf, ItemBody, SkillGenerator, Vec } from '../types';
import { drawUntil, drawVec, nonZero, range, wrongForm } from './sample';

// The numbers x, y (and z) with xu + yv (+ zw) = a (docs/VECTORS.md §10.6).

type Combo = DataOf<'combo_solve'>;

const within = (v: Vec, limit: number): boolean => v.every((part) => Math.abs(part.n) <= limit);

/** Vectors that span the space, and the combination of them with these whole coefficients. */
function whole(rng: Rng, size: 2 | 3, parts: readonly number[], coeffs: readonly number[]): Combo {
  return drawUntil(
    () => {
      const vectors = Array.from({ length: size }, () => drawVec(rng, size, parts));
      const a = vectors
        .map((vector) => scale(Rational.of(rng.pick(coeffs)), vector))
        .reduce((total, part) => add(total, part));
      return { form: 'combo_solve', vectors, a } as const;
    },
    ({ vectors, a }) => !det(vectors).isZero() && within(a, 9),
  );
}

/** L2: a is drawn freely, and kept when an answer is a fraction that is easy to write. */
function fractional(rng: Rng): Combo {
  return drawUntil(
    () => {
      const vectors = [drawVec(rng, 2, range(-4, 4)), drawVec(rng, 2, range(-4, 4))];
      return { form: 'combo_solve', vectors, a: drawVec(rng, 2, range(-9, 9)) } as const;
    },
    ({ vectors, a }) => {
      const found = cramer(vectors, a);
      if (!found || found.every((part) => part.isInteger())) return false;
      return found.every((part) => part.d <= 6 && !part.isZero());
    },
  );
}

export const combo: SkillGenerator = {
  sample(rng, level) {
    if (level === 1) return whole(rng, 2, range(-5, 5), nonZero(4));
    return level === 2 ? fractional(rng) : whole(rng, 3, range(-3, 3), nonZero(3));
  },

  body(data): ItemBody {
    if (data.form !== 'combo_solve') throw wrongForm('v_solve', data.form);
    const size = data.vectors.length;
    return {
      kind: 'vector',
      prompt: { key: size === 2 ? 'combo_solve_two' : 'combo_solve_three' },
      data,
      grid: { rows: size, cols: 1 },
      correct: solve(data),
    };
  },
};
