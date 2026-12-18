import { Rational } from '@/lib/core/rational';
import type { Rng } from '@/lib/core/prng';
import { add, cross, scale, sub, vec } from '../ops';
import { limitProblem } from '../rules';
import { foot as footSpec, projection as projectionSpec } from '../school/projection';
import { solve } from '../solve';
import type { DataOf, ItemBody, SkillGenerator } from '../types';
import { drawUntil, drawVec, range, wrongForm } from './sample';

// The projection of one vector on another, and the foot of a perpendicular (docs/VECTORS.md §10.8).

const SKILL = 'v_projection';

function onto(rng: Rng, level: 1 | 2): DataOf<'projection'> {
  const size = level === 1 ? 2 : 3;
  return drawUntil(
    () =>
      ({
        form: 'projection',
        u: drawVec(rng, size, range(-6, 6)),
        v: drawVec(rng, size, range(-3, 3)),
      }) as const,
    (data) => projectionSpec.shape(data, SKILL, level) === null && limitProblem(data) === null,
    2000,
  );
}

/**
 * Built from the foot outwards: H, a direction for the line, B and C on it, and A off it at right
 * angles, so H has whole coordinates while the fraction of BC it sits at does not have to be whole.
 */
function footOfPerpendicular(rng: Rng): DataOf<'foot'> {
  return drawUntil(
    () => {
      const size = rng.chance(1, 2) ? 2 : 3;
      const H = drawVec(rng, size, range(-4, 4));
      const along = drawVec(rng, size, range(-2, 2));
      const away =
        size === 2 ? vec(along[1].neg(), along[0]) : cross(along, drawVec(rng, 3, range(-1, 1)));
      const B = sub(H, scale(Rational.of(rng.int(1, 2)), along));
      const C = add(H, scale(Rational.of(rng.int(1, 3)), along));
      const A = add(H, scale(Rational.of(rng.pick([1, -1, 2, -2])), away));
      return { form: 'foot', A, B, C } as const;
    },
    (data) => footSpec.shape(data, SKILL, 3) === null && limitProblem(data) === null,
    2000,
  );
}

export const projection: SkillGenerator = {
  sample(rng, level) {
    return level === 3 ? footOfPerpendicular(rng) : onto(rng, level);
  },

  body(data): ItemBody {
    switch (data.form) {
      case 'projection':
        return {
          kind: 'vector',
          prompt: { key: 'projection' },
          data,
          grid: { rows: data.u.length, cols: 1 },
          correct: solve(data),
        };
      case 'foot':
        return {
          kind: 'vector',
          prompt: { key: 'foot' },
          data,
          grid: { rows: data.A.length, cols: 1 },
          correct: solve(data),
        };
      default:
        throw wrongForm(SKILL, data.form);
    }
  },
};
