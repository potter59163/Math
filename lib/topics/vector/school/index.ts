import type { Rational } from '@/lib/core/rational';
import type { Surd } from '@/lib/core/surd';
import type { Level } from '@/lib/core/types';
import { hardForm } from '../hard';
import type { AnswerAffix } from '../display';
import type { Given } from '../format';
import type { SkillId } from '../skills';
import type { SchoolData, SchoolFormId, VectorAnswer, VectorData } from '../types';
import type { Step } from '../worked';
import { comboSolve } from './combo';
import { basisCross, perpBothSpec, sinFromCross } from './crossUse';
import { dircosPoints, dircosThird } from './dircos';
import { dotFromNormsSpec, normSum, parallelogramLaw, zeroSumAngleSpec } from './dotProps';
import { endpoint, pointAlong } from './endpoint';
import { eqCoeff, eqParallel, eqRatio } from './equation';
import { express } from './express';
import type { FormSpec } from './form';
import { bearingWalk, resultantPerp } from './journey';
import { foot, projection } from './projection';
import { negativeCombo, oppositeUnit, sizedLikeSpec } from './scaled';
import { expressBox, expressHexagon } from './shapes';
import { spaceDistance, spaceProjection } from './space';

// The item forms of the skills added to match a school's own sheets (docs/VECTORS.md §10). The rest
// of the pack reaches them only through `school(data)`, so a new form is one entry here.

const FORMS: { [F in SchoolFormId]: FormSpec<F> } = {
  resultant_perp: resultantPerp,
  bearing_walk: bearingWalk,
  express,
  express_hexagon: expressHexagon,
  express_box: expressBox,
  eq_ratio: eqRatio,
  eq_coeff: eqCoeff,
  eq_parallel: eqParallel,
  space_projection: spaceProjection,
  space_distance: spaceDistance,
  endpoint,
  point_along: pointAlong,
  combo_solve: comboSolve,
  negative_combo: negativeCombo,
  opposite_unit: oppositeUnit,
  sized_like: sizedLikeSpec,
  projection,
  foot,
  norm_sum: normSum,
  dot_from_norms: dotFromNormsSpec,
  parallelogram_law: parallelogramLaw,
  zero_sum_angle: zeroSumAngleSpec,
  dircos_points: dircosPoints,
  dircos_third: dircosThird,
  basis_cross: basisCross,
  sin_from_cross: sinFromCross,
  perp_both: perpBothSpec,
  hard: hardForm,
};

export function isSchool(data: VectorData): data is SchoolData {
  return data.form in FORMS;
}

export interface SchoolForm {
  solve(): VectorAnswer;
  shape(skill: SkillId, level: Level): string | null;
  steps(correct: VectorAnswer): Step[];
  givens(): Given[];
  numbers(): Rational[];
  products(): Surd[];
  between(): Surd[];
  degrees(): boolean;
  exact(correct: VectorAnswer): string | null;
  affix(): AnswerAffix | null;
  promptLatex(): Record<string, string>;
}

/** This item's form, bound to its own data. The one cast that pairs a form with its data is here. */
export function school(data: SchoolData): SchoolForm {
  const spec = FORMS[data.form] as unknown as FormSpec<SchoolFormId>;
  return {
    solve: () => spec.solve(data),
    shape: (skill, level) => spec.shape(data, skill, level),
    steps: (correct) => spec.steps(data, correct),
    givens: () => spec.givens?.(data) ?? [],
    numbers: () => spec.numbers?.(data) ?? [],
    products: () => spec.products?.(data) ?? [],
    between: () => spec.between?.(data) ?? [],
    degrees: () => spec.degrees?.(data) ?? false,
    exact: (correct) => spec.exact?.(data, correct) ?? null,
    affix: () => spec.affix?.(data) ?? null,
    promptLatex: () => spec.promptLatex?.(data) ?? {},
  };
}
