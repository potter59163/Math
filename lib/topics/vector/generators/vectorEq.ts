import type { Rng } from '@/lib/core/prng';
import { linearExprText } from '../format';
import { coeffAnswer, parallelK, ratioOf } from '../school/equation';
import { solve } from '../solve';
import type { DataOf, ItemBody, SkillGenerator } from '../types';
import { drawUntil, nonZero, wrongForm } from './sample';

// Equations between combinations of u and v (docs/VECTORS.md §10.3): u = kv from pu + qv = ru + sv,
// matching coefficients when u ∦ v, and two combinations that are parallel.

const COEFFS = nonZero(9);
const LEADS = nonZero(3);

const combo = (p: number, q: number): string =>
  linearExprText([
    { k: p, name: 'u' },
    { k: q, name: 'v' },
  ]);

/** ax + b as text: 2x − 1, −x + 3. */
function affine(a: number, b: number, unknown: string): string {
  const head = `${a === 1 ? '' : a === -1 ? '−' : String(a).replace('-', '−')}${unknown}`;
  return `${head} ${b < 0 ? '−' : '+'} ${Math.abs(b)}`;
}

function ratio(rng: Rng): DataOf<'eq_ratio'> {
  return drawUntil(
    () => {
      const [p, q, r, s] = [0, 1, 2, 3].map(() => rng.pick(COEFFS));
      return { form: 'eq_ratio', p, q, r, s } as const;
    },
    (data) => data.p !== data.r && data.s !== data.q && ratioOf(data).d <= 4,
  );
}

/** Half the time x and y come out whole; otherwise the right side is drawn freely. */
function coefficients(rng: Rng): DataOf<'eq_coeff'> {
  const whole = rng.chance(1, 2);
  return drawUntil(
    () => {
      const [a, c] = [rng.pick(LEADS), rng.pick(LEADS)];
      const [b, d] = [rng.pick(COEFFS), rng.pick(COEFFS)];
      const right: [number, number] = whole
        ? [a * rng.pick(nonZero(4)) + b, c * rng.pick(nonZero(4)) + d]
        : [rng.pick(COEFFS), rng.pick(COEFFS)];
      return { form: 'eq_coeff', x: [a, b], y: [c, d], right } as const;
    },
    (data) =>
      data.right.every((value) => value !== 0 && Math.abs(value) <= 9) &&
      coeffAnswer(data).every(
        (part) => !part.isZero() && part.d <= 3 && Math.abs(part.n) <= 9 * part.d,
      ),
  );
}

function parallel(rng: Rng): DataOf<'eq_parallel'> {
  return drawUntil(
    () => {
      const [a, b, c] = [0, 1, 2].map(() => rng.pick(COEFFS));
      return { form: 'eq_parallel', a, b, c } as const;
    },
    (data) => {
      const k = parallelK(data);
      return k.d <= 4 && Math.abs(k.n) <= 12 * k.d && Math.abs(data.a) !== Math.abs(data.c);
    },
  );
}

export const vectorEq: SkillGenerator = {
  sample(rng, level) {
    if (level === 1) return ratio(rng);
    return level === 2 ? coefficients(rng) : parallel(rng);
  },

  body(data): ItemBody {
    switch (data.form) {
      case 'eq_ratio':
        return {
          kind: 'scalar',
          prompt: {
            key: 'eq_ratio',
            params: { left: combo(data.p, data.q), right: combo(data.r, data.s) },
          },
          data,
          correct: solve(data),
        };
      case 'eq_coeff':
        return {
          kind: 'vector',
          prompt: {
            key: 'eq_coeff',
            params: {
              left: `(${affine(...data.x, 'x')})u + (${affine(...data.y, 'y')})v`,
              right: combo(...data.right),
            },
          },
          data,
          grid: { rows: 2, cols: 1 },
          correct: solve(data),
        };
      case 'eq_parallel':
        return {
          kind: 'scalar',
          prompt: {
            key: 'eq_parallel',
            params: {
              first: combo(data.a, data.b),
              second: `${linearExprText([{ k: data.c, name: 'u' }])} + kv`,
            },
          },
          data,
          correct: solve(data),
        };
      default:
        throw wrongForm('v_vector_eq', data.form);
    }
  },
};
