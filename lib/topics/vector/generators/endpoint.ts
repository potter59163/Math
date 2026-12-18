import { Rational } from '@/lib/core/rational';
import type { Rng } from '@/lib/core/prng';
import { add, scale, vec } from '../ops';
import { solve } from '../solve';
import type { DataOf, ItemBody, SkillGenerator, Vec } from '../types';
import { drawUntil, drawVec, range, wrongForm, zeroCount } from './sample';

// The other end of a vector, and the point that cuts a segment (docs/VECTORS.md §10.5).

const COORDS = range(-6, 6);
const within = (v: Vec, limit: number): boolean => v.every((part) => Math.abs(part.n) <= limit);

function end(rng: Rng, size: 2 | 3): DataOf<'endpoint'> {
  const v = drawUntil(
    () => drawVec(rng, size, COORDS),
    (drawn) => zeroCount(drawn) <= size - 2,
  );
  return {
    form: 'endpoint',
    known: drawVec(rng, size, COORDS),
    v,
    ask: rng.pick(['end', 'start'] as const),
  };
}

const RATIOS: [number, number][] = [
  [1, 2],
  [2, 1],
  [1, 3],
  [3, 1],
  [2, 3],
  [3, 2],
  [1, 4],
  [4, 1],
];

/** B is m + n whole steps from A, so P lands on whole coordinates. */
function section(rng: Rng): DataOf<'point_along'> {
  const [m, n] = rng.pick(RATIOS);
  return drawUntil(
    () => {
      const A = drawVec(rng, 3, range(-5, 5));
      const step = drawVec(rng, 3, range(-2, 2));
      const B = add(A, scale(Rational.of(m + n), step));
      return { form: 'point_along', A, B, m, n } as const;
    },
    ({ A, B }) => within(B, 9) && zeroCount(vec(...B.map((part, i) => part.sub(A[i])))) <= 1,
  );
}

export const endpoint: SkillGenerator = {
  sample(rng, level) {
    if (level === 3) return section(rng);
    return end(rng, level === 1 ? 2 : 3);
  },

  body(data): ItemBody {
    switch (data.form) {
      case 'endpoint':
        return {
          kind: 'vector',
          prompt: { key: data.ask === 'end' ? 'endpoint_end' : 'endpoint_start' },
          data,
          grid: { rows: data.known.length, cols: 1 },
          correct: solve(data),
        };
      case 'point_along':
        return {
          kind: 'vector',
          prompt: { key: 'point_along', params: { m: String(data.m), n: String(data.n) } },
          data,
          grid: { rows: 3, cols: 1 },
          correct: solve(data),
        };
      default:
        throw wrongForm('v_endpoint', data.form);
    }
  },
};
