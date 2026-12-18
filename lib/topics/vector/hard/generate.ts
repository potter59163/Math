import { createRng } from '@/lib/core/prng';
import { regenerate, VECTOR_GENERATOR_VERSION } from '../generators';
import { limitProblem, validateVectorItem } from '../rules';
import { skillById } from '../skills';
import { solve } from '../solve';
import type { VectorData, VectorItem, VectorItemRef } from '../types';
import { HARD } from './index';
import type { HardId } from './spec';

// Builds one hard item of mock-exam sets 2–4 (docs/VECTORS.md §11.1) from a seed, the way `generate`
// builds a lesson item: draws until the numbers fit and validateItem passes, or throws.

const MAX_TRIES = 50;
const MAX_DRAWS = 400;

export function generateHard(id: HardId, seed: number): VectorItem {
  if (!Number.isSafeInteger(seed)) throw new Error(`generateHard: bad seed ${seed}`);
  const spec = HARD[id];
  const level = skillById(spec.skill).maxLevel;
  for (let tries = 0; tries < MAX_TRIES; tries += 1) {
    const rng = createRng(seed + tries);
    for (let draws = 0; draws < MAX_DRAWS; draws += 1) {
      const data: VectorData = { form: 'hard', id, g: spec.sample(rng) };
      if (spec.check?.(data.g) || limitProblem(data) !== null) continue;
      const correct = solve(data);
      if (correct.kind === 'choice') throw new Error(`generateHard: ${id} has no written answer`);
      const params = spec.params?.(data.g);
      const item: VectorItem = {
        ref: {
          topic: 'vector',
          skill: spec.skill,
          difficulty: level,
          seed,
          gv: VECTOR_GENERATOR_VERSION,
          hard: id,
        },
        kind: correct.kind,
        prompt: { key: id, ...(params && { params }) },
        data,
        ...(correct.kind === 'vector' && { grid: { rows: correct.value.length, cols: 1 } }),
        correct,
        // No lesson teaches these, so none of the catalog's misconceptions is diagnosed on them.
        diagnostics: [],
      };
      if (validateVectorItem(item).ok) return item;
    }
  }
  throw new Error(`generateHard: no valid ${id} item from seed ${seed}`);
}

/** Rebuilds any vector item from its ref: a hard one by generateHard, any other by the lesson generators. */
export function rebuildVector(ref: VectorItemRef): VectorItem {
  if (!ref.hard) return regenerate(ref);
  if (ref.gv !== VECTOR_GENERATOR_VERSION) {
    throw new Error(`rebuildVector: ref is gv ${ref.gv}, engine is gv ${VECTOR_GENERATOR_VERSION}`);
  }
  return generateHard(ref.hard, ref.seed);
}
