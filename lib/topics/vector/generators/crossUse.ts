import type { Rng } from '@/lib/core/prng';
import { ijkText } from '../format';
import { vec } from '../ops';
import { limitProblem } from '../rules';
import { perpBothSpec, sinFromCross } from '../school/crossUse';
import { solve } from '../solve';
import type { DataOf, ItemBody, SkillGenerator, Vec } from '../types';
import { drawUntil, drawVec, nonZero, range, wrongForm, zeroCount } from './sample';

// i, j and k multiplied by their own rules, sin θ from a cross product, and a vector at right angles
// to two others (docs/VECTORS.md §10.11).

const SKILL = 'v_cross_use';

/** One vector along an axis and one on the other two, in either order. */
function basis(rng: Rng): DataOf<'basis_cross'> {
  const [first, second, alone] = rng.shuffle([0, 1, 2]);
  const coeff = (): number => rng.pick(nonZero(4));
  const on = (axes: number[]): Vec =>
    vec(...[0, 1, 2].map((i) => (axes.includes(i) ? coeff() : 0)));
  const [pair, single] = [on([first, second]), on([alone])];
  return rng.chance(1, 2)
    ? { form: 'basis_cross', u: pair, v: single }
    : { form: 'basis_cross', u: single, v: pair };
}

function sine(rng: Rng): DataOf<'sin_from_cross'> {
  return drawUntil(
    () =>
      ({
        form: 'sin_from_cross',
        u: drawVec(rng, 3, range(-3, 3)),
        v: drawVec(rng, 3, range(-3, 3)),
      }) as const,
    (data) => sinFromCross.shape(data, SKILL, 2) === null && limitProblem(data) === null,
    4000,
  );
}

function perpendicular(rng: Rng): DataOf<'perp_both'> {
  return drawUntil(
    () =>
      ({
        form: 'perp_both',
        u: drawVec(rng, 3, range(-3, 3)),
        v: drawVec(rng, 3, range(-3, 3)),
        length: rng.chance(1, 2) ? 1 : rng.int(2, 9),
      }) as const,
    (data) => perpBothSpec.shape(data, SKILL, 3) === null && limitProblem(data) === null,
    4000,
  );
}

/** 2i + 3j in brackets when it is a sum, as a factor of a product is written. */
const factor = (v: Vec): string => (zeroCount(v) < 2 ? `(${ijkText(v)})` : ijkText(v));

export const crossUse: SkillGenerator = {
  sample(rng, level) {
    if (level === 1) return basis(rng);
    return level === 2 ? sine(rng) : perpendicular(rng);
  },

  body(data): ItemBody {
    switch (data.form) {
      case 'basis_cross':
        return {
          kind: 'vector',
          prompt: { key: 'basis_cross', params: { left: factor(data.u), right: factor(data.v) } },
          data,
          grid: { rows: 3, cols: 1 },
          correct: solve(data),
        };
      case 'sin_from_cross':
        return { kind: 'surd', prompt: { key: 'sin_from_cross' }, data, correct: solve(data) };
      case 'perp_both':
        return {
          kind: 'vector',
          prompt:
            data.length === 1
              ? { key: 'perp_both_unit' }
              : { key: 'perp_both', params: { length: String(data.length) } },
          data,
          grid: { rows: 3, cols: 1 },
          correct: solve(data),
        };
      default:
        throw wrongForm(SKILL, data.form);
    }
  },
};
