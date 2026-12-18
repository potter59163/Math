import { thVector, type VectorUnitId } from '@/lib/content/th.vector';
import type { Level } from '@/lib/core/types';

/** Prefixed v_ so they never clash with matrix skills in one flat profile (docs/VECTORS.md §2). */
export type SkillId =
  | 'v_quantity'
  | 'v_geom'
  | 'v_bearing'
  | 'v_express'
  | 'v_vector_eq'
  | 'v_space'
  | 'v_points'
  | 'v_endpoint'
  | 'v_linear'
  | 'v_solve'
  | 'v_parallel'
  | 'v_magnitude'
  | 'v_unit'
  | 'v_scaled'
  | 'v_dot'
  | 'v_dot_props'
  | 'v_angle'
  | 'v_dircos'
  | 'v_perp'
  | 'v_projection'
  | 'v_cross'
  | 'v_cross_use'
  | 'v_area'
  | 'v_volume';

export interface Skill {
  id: SkillId;
  /** 11–15 inside the app, shown as V1–V5 (docs/VECTORS.md §6.1). */
  unit: VectorUnitId;
  nameTh: string;
  prereq: SkillId[];
  /** Highest level with a generator. */
  maxLevel: Level;
}

function skill(id: SkillId, unit: Skill['unit'], prereq: SkillId[], maxLevel: Level = 3): Skill {
  return { id, unit, nameTh: thVector.skills[id], prereq, maxLevel };
}

/** docs/VECTORS.md §2 and §10, in teaching order. */
export const SKILLS: Skill[] = [
  skill('v_quantity', 11, []),
  skill('v_geom', 11, ['v_quantity']),
  skill('v_bearing', 11, ['v_geom']),
  skill('v_express', 11, ['v_geom']),
  skill('v_vector_eq', 11, ['v_express']),
  // The school's sheet on space has no third kind of question.
  skill('v_space', 12, ['v_quantity'], 2),
  skill('v_points', 12, ['v_quantity']),
  skill('v_endpoint', 12, ['v_points']),
  skill('v_linear', 12, ['v_points', 'v_geom']),
  skill('v_solve', 12, ['v_linear']),
  skill('v_parallel', 12, ['v_linear']),
  skill('v_magnitude', 13, ['v_points']),
  skill('v_unit', 13, ['v_magnitude', 'v_linear']),
  skill('v_scaled', 13, ['v_unit']),
  skill('v_dot', 14, ['v_linear']),
  skill('v_dot_props', 14, ['v_dot', 'v_magnitude']),
  skill('v_angle', 14, ['v_dot', 'v_magnitude']),
  skill('v_dircos', 14, ['v_angle', 'v_unit']),
  skill('v_perp', 14, ['v_dot']),
  skill('v_projection', 14, ['v_dot', 'v_magnitude']),
  skill('v_cross', 15, ['v_dot']),
  skill('v_cross_use', 15, ['v_cross', 'v_unit']),
  skill('v_area', 15, ['v_cross', 'v_magnitude']),
  // L3 ("find a variable from a given volume") is ☆.
  skill('v_volume', 15, ['v_cross', 'v_dot'], 2),
];

export const UNITS: VectorUnitId[] = [11, 12, 13, 14, 15];

export function skillById(id: SkillId): Skill {
  const found = SKILLS.find((candidate) => candidate.id === id);
  if (!found) throw new Error(`skillById: unknown skill ${id}`);
  return found;
}

export function levelsOf(id: SkillId): Level[] {
  return ([1, 2, 3] as const).filter((level) => level <= skillById(id).maxLevel);
}
