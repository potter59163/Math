import type { Rng } from '@/lib/core/prng';
import { add, norm, vec } from '../ops';
import { limitProblem } from '../rules';
import { angleSumGuess, dircosPoints, dircosThird } from '../school/dircos';
import { solve } from '../solve';
import type { Angle, DataOf, ItemBody, SkillGenerator, Vec } from '../types';
import { allVectors, drawUntil, drawVec, lazy, range, wrongForm, zeroCount } from './sample';

// Direction cosines from two points, and the third direction angle (docs/VECTORS.md §10.10).

const SKILL = 'v_dircos';

/** AB by whether its length is whole, such as (2, −3, 6), or has a root, such as (1, −1, 2). */
const BETWEEN = lazy(() => {
  const all = allVectors(3, -7, 7)
    .map((parts) => vec(...parts))
    .filter((v) => zeroCount(v) <= 1);
  const whole = (v: Vec): boolean => norm(v).isRational();
  const small = (v: Vec): boolean => v.every((part) => Math.abs(part.n) <= 4);
  return { 1: all.filter(whole), 2: all.filter((v) => !whole(v) && small(v)) };
});

function points(rng: Rng, level: 1 | 2): DataOf<'dircos_points'> {
  return drawUntil(
    () => {
      const A = drawVec(rng, 3, range(-4, 4));
      return { form: 'dircos_points', A, B: add(A, rng.pick(BETWEEN()[level])) } as const;
    },
    (data) => dircosPoints.shape(data, SKILL, level) === null && limitProblem(data) === null,
    2000,
  );
}

const ANGLES: Angle[] = [30, 45, 60, 90, 120, 135, 150];

/** Every pair of direction angles that leaves a standard third one, asked both ways. */
const THIRDS = lazy(() =>
  ANGLES.flatMap((alpha) =>
    ANGLES.flatMap((beta) =>
      [false, true].map((obtuse) => ({ form: 'dircos_third', alpha, beta, obtuse }) as const),
    ),
  ).filter((data) => dircosThird.shape(data, SKILL, 3) === null),
);

/** Those where taking the three angles to add up to 180° gives some other angle. */
const GUESSABLE = lazy(() =>
  THIRDS().filter((data) => {
    const guess = angleSumGuess(data);
    const correct = solve(data);
    return guess !== null && correct.kind === 'scalar' && correct.value.n !== guess;
  }),
);

export const dircos: SkillGenerator = {
  sample(rng, level, { target }) {
    if (level === 3) return rng.pick(target === 'V52_DIRCOS_ANGLE_SUM' ? GUESSABLE() : THIRDS());
    return points(rng, level);
  },

  body(data): ItemBody {
    switch (data.form) {
      case 'dircos_points':
        return {
          kind: 'vector',
          prompt: { key: 'dircos_points' },
          data,
          grid: { rows: 3, cols: 1 },
          correct: solve(data),
        };
      case 'dircos_third':
        return {
          kind: 'scalar',
          prompt: {
            key: data.obtuse ? 'dircos_third_obtuse' : 'dircos_third_acute',
            params: { alpha: String(data.alpha), beta: String(data.beta) },
          },
          data,
          correct: solve(data),
        };
      default:
        throw wrongForm(SKILL, data.form);
    }
  },
};
