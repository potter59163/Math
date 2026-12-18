import type { FormSpec } from '../school/form';
import type { DataOf } from '../types';
import {
  collinearPoints,
  coplanarM,
  parallelComboT,
  parallelTwoUnknowns,
  simultaneousVectors,
  spanFindM,
} from './combos';
import {
  centroidExpress,
  collinearM,
  eqParallelQuadratic,
  eqTwoUnknowns,
  intersectionExpress,
  parallelogramExpress,
} from './express';
import {
  angleAtVertex,
  angleCombo,
  angleUnknown,
  cosSumDiff,
  dotFromNorms,
  dotHexagon,
  dotTriangleSides,
  perpComboAngle,
  threeVectorsZero,
} from './dots';
import {
  areaFromNorms,
  areaTrapezoid,
  areaUnknown,
  boxHeight,
  crossCombo,
  crossDouble,
  crossUnknowns,
  parallelogramHeight,
  planeNormalUnit,
  sinAngle,
  tetraVolume,
  volumeUnknown,
} from './crosses';
import {
  dircosMidpoint,
  dircosUnknown,
  dircosVector,
  distanceToLine,
  perpComboT,
  perpQuadratic,
  perpTwo,
  reflectInLine,
  resolvePerp,
} from './directions';
import { forceAngle, returnBearing, riverCross } from './journeys';
import {
  bisectorUnit,
  magnitudeFromAngle,
  magnitudeUnknown,
  minLength,
  scaledDotTarget,
  unitUnknown,
} from './lengths';
import {
  axisAtDistance,
  axisEquidistant,
  centroidMedian,
  externalDivision,
  parallelogramCenter,
  parallelogramMidpoint,
  planeHit,
  pointAtLength,
  rightAngleOnAxis,
} from './space';
import type { AnyHardSpec, HardId } from './spec';

// The hard items of mock-exam sets 2–4 (docs/VECTORS.md §11.1), and the one school form that stands for
// all of them, so the rest of the pack solves, checks and shows them like any other item.

export const HARD: { [Id in HardId]: AnyHardSpec } = {
  h_force_angle: forceAngle as unknown as AnyHardSpec,
  h_river_cross: riverCross as unknown as AnyHardSpec,
  h_return_bearing: returnBearing as unknown as AnyHardSpec,
  h_centroid_express: centroidExpress as unknown as AnyHardSpec,
  h_parallelogram_express: parallelogramExpress as unknown as AnyHardSpec,
  h_intersection_express: intersectionExpress as unknown as AnyHardSpec,
  h_eq_two_unknowns: eqTwoUnknowns as unknown as AnyHardSpec,
  h_eq_parallel_quadratic: eqParallelQuadratic as unknown as AnyHardSpec,
  h_collinear_m: collinearM as unknown as AnyHardSpec,
  h_axis_equidistant: axisEquidistant as unknown as AnyHardSpec,
  h_right_angle_axis: rightAngleOnAxis as unknown as AnyHardSpec,
  h_axis_distance: axisAtDistance as unknown as AnyHardSpec,
  h_parallelogram_center: parallelogramCenter as unknown as AnyHardSpec,
  h_parallelogram_midpoint: parallelogramMidpoint as unknown as AnyHardSpec,
  h_centroid_median: centroidMedian as unknown as AnyHardSpec,
  h_external_division: externalDivision as unknown as AnyHardSpec,
  h_point_at_length: pointAtLength as unknown as AnyHardSpec,
  h_plane_hit: planeHit as unknown as AnyHardSpec,
  h_coplanar_m: coplanarM as unknown as AnyHardSpec,
  h_span_m: spanFindM as unknown as AnyHardSpec,
  h_simultaneous_vectors: simultaneousVectors as unknown as AnyHardSpec,
  h_parallel_two: parallelTwoUnknowns as unknown as AnyHardSpec,
  h_parallel_combo: parallelComboT as unknown as AnyHardSpec,
  h_collinear_points: collinearPoints as unknown as AnyHardSpec,
  h_magnitude_angle: magnitudeFromAngle as unknown as AnyHardSpec,
  h_min_length: minLength as unknown as AnyHardSpec,
  h_magnitude_unknown: magnitudeUnknown as unknown as AnyHardSpec,
  h_bisector_unit: bisectorUnit as unknown as AnyHardSpec,
  h_scaled_dot: scaledDotTarget as unknown as AnyHardSpec,
  h_unit_unknown: unitUnknown as unknown as AnyHardSpec,
  h_dot_from_norms: dotFromNorms as unknown as AnyHardSpec,
  h_dot_triangle: dotTriangleSides as unknown as AnyHardSpec,
  h_dot_hexagon: dotHexagon as unknown as AnyHardSpec,
  h_perp_combo_angle: perpComboAngle as unknown as AnyHardSpec,
  h_three_vectors_zero: threeVectorsZero as unknown as AnyHardSpec,
  h_cos_sum_diff: cosSumDiff as unknown as AnyHardSpec,
  h_angle_vertex: angleAtVertex as unknown as AnyHardSpec,
  h_angle_combo: angleCombo as unknown as AnyHardSpec,
  h_angle_unknown: angleUnknown as unknown as AnyHardSpec,
  h_dircos_vector: dircosVector as unknown as AnyHardSpec,
  h_dircos_midpoint: dircosMidpoint as unknown as AnyHardSpec,
  h_dircos_unknown: dircosUnknown as unknown as AnyHardSpec,
  h_perp_two: perpTwo as unknown as AnyHardSpec,
  h_perp_combo_t: perpComboT as unknown as AnyHardSpec,
  h_perp_quadratic: perpQuadratic as unknown as AnyHardSpec,
  h_resolve_perp: resolvePerp as unknown as AnyHardSpec,
  h_distance_line: distanceToLine as unknown as AnyHardSpec,
  h_reflect_line: reflectInLine as unknown as AnyHardSpec,
  h_cross_combo: crossCombo as unknown as AnyHardSpec,
  h_cross_unknowns: crossUnknowns as unknown as AnyHardSpec,
  h_cross_double: crossDouble as unknown as AnyHardSpec,
  h_plane_normal: planeNormalUnit as unknown as AnyHardSpec,
  h_sin_angle: sinAngle as unknown as AnyHardSpec,
  h_parallelogram_height: parallelogramHeight as unknown as AnyHardSpec,
  h_area_unknown: areaUnknown as unknown as AnyHardSpec,
  h_area_trapezoid: areaTrapezoid as unknown as AnyHardSpec,
  h_area_norms: areaFromNorms as unknown as AnyHardSpec,
  h_volume_unknown: volumeUnknown as unknown as AnyHardSpec,
  h_tetra_volume: tetraVolume as unknown as AnyHardSpec,
  h_box_height: boxHeight as unknown as AnyHardSpec,
};

/** The spec of a hard item. */
export const hardSpec = ({ id }: Pick<DataOf<'hard'>, 'id'>): AnyHardSpec => HARD[id];

export const hardForm: FormSpec<'hard'> = {
  solve: (data) => hardSpec(data).solve(data.g),
  shape(data, skill) {
    const spec = hardSpec(data);
    if (spec.skill !== skill) return `${data.id} stands in row ${spec.skill}`;
    return spec.check?.(data.g) ?? null;
  },
  steps: (data, correct) => hardSpec(data).steps(data.g, correct),
  givens: (data) => hardSpec(data).givens?.(data.g) ?? [],
  numbers: (data) => hardSpec(data).numbers(data.g),
  products: (data) => hardSpec(data).products?.(data.g) ?? [],
  between: (data) => hardSpec(data).between?.(data.g) ?? [],
  degrees: (data) => hardSpec(data).degrees ?? false,
  exact: (data, correct) => hardSpec(data).exact(data.g, correct),
  affix: (data) => hardSpec(data).affix?.(data.g) ?? null,
  promptLatex: (data) => hardSpec(data).latex?.(data.g) ?? {},
};
