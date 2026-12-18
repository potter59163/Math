import { isPlane } from '../school/space';
import { solve } from '../solve';
import type { ItemBody, SkillGenerator, SpaceTarget } from '../types';
import { drawVec, nonZero, wrongForm } from './sample';

// A point of space and the coordinate planes and axes (docs/VECTORS.md §10.4).

const TARGETS: SpaceTarget[] = ['xy', 'yz', 'xz', 'x', 'y', 'z'];

export const space: SkillGenerator = {
  sample(rng, level, { target }) {
    if (level === 1) {
      return { form: 'space_projection', P: drawVec(rng, 3, nonZero(9)), onto: rng.pick(TARGETS) };
    }
    // A signed distance can only show against a plane.
    const from =
      target === 'V36_SPACE_SIGNED_DISTANCE'
        ? rng.pick(TARGETS.filter(isPlane))
        : rng.pick([...TARGETS, 'origin'] as const);
    return { form: 'space_distance', P: drawVec(rng, 3, nonZero(7)), from };
  },

  body(data): ItemBody {
    switch (data.form) {
      case 'space_projection':
        return {
          kind: 'vector',
          prompt: {
            key: isPlane(data.onto) ? 'space_projection_plane' : 'space_projection_axis',
            params: { where: data.onto.toUpperCase() },
          },
          data,
          grid: { rows: 3, cols: 1 },
          correct: solve(data),
        };
      case 'space_distance': {
        const prompt: ItemBody['prompt'] =
          data.from === 'origin'
            ? { key: 'space_distance_origin' }
            : {
                key: isPlane(data.from) ? 'space_distance_plane' : 'space_distance_axis',
                params: { where: data.from.toUpperCase() },
              };
        return { kind: 'surd', prompt, data, correct: solve(data) };
      }
      default:
        throw wrongForm('v_space', data.form);
    }
  },
};
