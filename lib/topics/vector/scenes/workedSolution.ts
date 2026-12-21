import type { VectorWorkedKey } from '@/lib/content/th.vector';
import { fillTokens } from '@/lib/core/tokens';
import type { Answer } from '@/lib/core/types';
import type { SceneSpecOf, WorkedBeat, WorkedSceneStep } from '@/lib/topics/matrix/scenes/types';
import { hasDrawing, workedTemplate } from '../display';
import type { VectorItem } from '../types';
import { workedSteps, type Step } from '../worked';
import type { ScenePurpose } from './types';
import { voicedBeats, type VoiceId } from './voice';

// "ดูวิธีทำ" of a vector item: the shared worked_solution template (SCENES §3.5) with the steps of
// lib/topics/vector/worked.ts. Each step says what a clip says about the same idea, with its recording.

const STEP_MS = 3000;

/** Steps that come once per component: the first says what to do, and the rest to do the same. */
const PER_COMPONENT: Partial<Record<VectorWorkedKey, readonly [VoiceId, VoiceId]>> = {
  points_component: ['v_comp.comp_1', 'v_comp.comp_next'],
  vertex_component: ['v_worked.vertex_point', 'v_comp.comp_next'],
  linear_scale: ['v_comp.scale_1', 'v_comp.scale_next'],
  linear_component: ['v_comp.sum', 'v_comp.comp_next'],
  unit_component: ['v_unit.divide', 'v_comp.comp_next'],
};

const STEP_VOICE: Record<VectorWorkedKey, VoiceId> = {
  quantity_rule: 'v_sort.end',
  quantity_answer: 'v_worked.answer',
  figure_length: 'v_worked.figure_length',
  figure_equal_result: 'v_arrow.result_equal',
  figure_negative_result: 'v_arrow.flip',
  geom_reverse: 'v_arrow.negate',
  geom_half: 'v_worked.geom_half',
  geom_translate: 'v_arrow.slide',
  geom_chain: 'v_arrow.result',
  geom_same: 'v_worked.answer',
  points_component: 'v_comp.comp_1',
  points_result: 'v_comp.done',
  vertex_rule: 'v_worked.vertex_rule',
  vertex_bc: 'v_worked.vertex_side',
  vertex_component: 'v_worked.vertex_point',
  vertex_result: 'v_comp.done',
  linear_read: 'v_comp.read',
  linear_scale: 'v_comp.scale_1',
  linear_component: 'v_comp.sum',
  linear_result: 'v_comp.done',
  parallel_k: 'v_par.find_k',
  parallel_solve: 'v_par.solve',
  magnitude_vector: 'v_mag.combine',
  magnitude_square: 'v_mag.square',
  magnitude_root: 'v_mag.root',
  unit_norm: 'v_unit.norm',
  unit_component: 'v_unit.divide',
  unit_result: 'v_worked.unit_result',
  scaled_result: 'v_unit.scale',
  dircos_result: 'v_unit.dircos',
  dot_pairs: 'v_dot.end',
  dot_cos: 'v_dot.cos',
  dot_polar: 'v_dot.formula',
  angle_dot: 'v_angle.dot',
  angle_norms: 'v_angle.norms',
  cos_result: 'v_angle.cos',
  angle_result: 'v_angle.fan',
  perp_dot: 'v_dot.perp_setup',
  perp_solve: 'v_dot.solve',
  perp_property_rule: 'v_worked.perp_rule',
  perp_property_norms: 'v_worked.perp_norms',
  perp_property_solve: 'v_worked.perp_solve',
  cross_i: 'v_cross.cover_i',
  cross_j: 'v_cross.cover_j',
  cross_k: 'v_cross.cover_k',
  cross_check: 'v_cross.check',
  cross_result: 'v_cross.result',
  area_sides: 'v_area.sides',
  area_cross: 'v_area.cross',
  area_norm: 'v_area.norm',
  area_half: 'v_area.half',
  volume_cross: 'v_area.base',
  volume_dot: 'v_area.dot',
  volume_abs: 'v_area.abs',
  journey_right_angle: 'v_more.right_angle',
  journey_root: 'v_more.resultant',
  bearing_turn: 'v_more.bearing_turn',
  bearing_inside: 'v_more.bearing_inside',
  bearing_cosine: 'v_more.bearing_cosine',
  bearing_offset: 'v_more.bearing_offset',
  bearing_result: 'v_more.bearing_result',
  express_position: 'v_more.express_position',
  express_subtract: 'v_comp.hint_points',
  express_back: 'v_arrow.flip',
  express_result: 'v_more.collect',
  hexagon_position: 'v_more.hexagon_position',
  box_walk: 'v_more.box_walk',
  box_edges: 'v_more.box_edges',
  box_result: 'v_more.collect',
  eq_collect: 'v_more.move_terms',
  eq_divide: 'v_more.divide_coeff',
  eq_compare: 'v_more.compare',
  eq_each: 'v_more.solve_each',
  eq_parallel_ratio: 'v_more.same_ratio',
  eq_parallel_solve: 'v_more.cross_multiply',
  space_zero: 'v_more.space_zero',
  space_point: 'v_more.space_point',
  space_origin: 'v_mag.square',
  space_foot: 'v_more.space_foot',
  space_gap: 'v_more.space_gap',
  endpoint_end: 'v_worked.vertex_point',
  endpoint_start: 'v_more.endpoint_start',
  endpoint_result: 'v_comp.done',
  along_vector: 'v_mag.points',
  along_fraction: 'v_more.along_fraction',
  along_point: 'v_worked.vertex_point',
  solve_system: 'v_more.solve_system',
  solve_det: 'v_more.solve_det',
  solve_cramer: 'v_more.solve_cramer',
  negative_distribute: 'v_more.negative_all',
  negative_result: 'v_comp.sum',
  opposite_unit: 'v_unit.divide',
  opposite_result: 'v_more.opposite',
  sized_size: 'v_more.sized_size',
  sized_direction: 'v_more.sized_direction',
  sized_result: 'v_unit.scale',
  // Recorded for perp_sign, and it says the same: take the way the item names, times the length.
  sized_parallel: 'v_more.perp_sign',
  proj_dot: 'v_angle.dot',
  proj_normsq: 'v_more.proj_normsq',
  proj_result: 'v_more.proj_result',
  foot_vectors: 'v_area.sides',
  foot_along: 'v_more.proj_result',
  foot_point: 'v_worked.vertex_point',
  norm_expand: 'v_more.norm_expand',
  dot_isolate: 'v_more.dot_isolate',
  law_add: 'v_more.law_add',
  law_solve: 'v_more.substitute',
  zero_move: 'v_more.zero_move',
  zero_dot: 'v_more.norm_expand',
  dircos_norm: 'v_unit.norm',
  dircos_identity: 'v_more.dircos_identity',
  dircos_solve: 'v_more.substitute',
  dircos_pick: 'v_more.dircos_pick',
  basis_distribute: 'v_more.basis_distribute',
  basis_cycle: 'v_more.basis_cycle',
  basis_result: 'v_cross.result',
  sin_cross: 'v_cross.result',
  sin_norms: 'v_angle.norms',
  sin_ratio: 'v_more.sin_ratio',
  perp_cross: 'v_more.perp_cross',
  perp_norm: 'v_unit.norm',
  perp_unit: 'v_unit.divide',
  perp_sign: 'v_more.perp_sign',
};

/** Six taps at most, as for matrices. */
const MAX_BEATS = 6;

/** One beat per step, or the per-component steps of one kind in one beat when that is too many. */
function groupSteps(steps: Step[]): Step[][] {
  if (steps.length <= MAX_BEATS) return steps.map((step) => [step]);
  const groups: Step[][] = [];
  for (const step of steps) {
    const last = groups.at(-1);
    if (last && step.labelKey in PER_COMPONENT && last[0].labelKey === step.labelKey) {
      last.push(step);
    } else {
      groups.push([step]);
    }
  }
  return groups;
}

/** The line of each beat, which is the line of the first step in it. */
export function voicesOf(groups: Step[][], form: VectorItem['data']['form']): VoiceId[] {
  const started = new Set<VectorWorkedKey>();
  return groups.map(([step]) => {
    // A hard exam item's steps have no stock line; its clip is narrated item by item instead.
    const labelKey = step.labelKey as VectorWorkedKey;
    const per = PER_COMPONENT[labelKey];
    if (per) {
      const line = started.has(labelKey) ? per[1] : per[0];
      started.add(labelKey);
      return line;
    }
    if (labelKey === 'magnitude_vector' && form === 'distance') return 'v_mag.points';
    return STEP_VOICE[labelKey];
  });
}

/** SCENES §3.5 on a vector item, from `workedSteps`, so every number is the engine's. */
export function vectorWorkedScene(
  item: Pick<VectorItem, 'data' | 'correct'>,
  purpose: ScenePurpose,
  studentAnswer?: Answer,
): SceneSpecOf<'worked_solution'> {
  const groups = groupSteps(workedSteps(item));
  const beats = groups.map((_, index): WorkedBeat => `step_${index + 1}`);
  const steps: WorkedSceneStep[] = groups.flatMap((group, index) =>
    group.map((step) => ({
      text: fillTokens(workedTemplate(step.labelKey), step.params),
      latex: step.latex,
      beat: beats[index],
    })),
  );
  const lines = voicesOf(groups, item.data.form);
  const voice = Object.fromEntries(beats.map((beat, index) => [beat, lines[index]])) as Partial<
    Record<WorkedBeat, VoiceId>
  >;
  return {
    template: 'worked_solution',
    params: {
      steps,
      ...(hasDrawing(item.data) && { givens: { topic: 'vector', data: item.data } }),
    },
    beats,
    captions: {},
    beatMs: voicedBeats(Object.fromEntries(beats.map((beat) => [beat, STEP_MS])), voice),
    voice,
    ...(studentAnswer && { compare: { studentAnswer } }),
    purpose,
  };
}
