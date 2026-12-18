import type { VectorChoiceKey, VectorPromptKey } from '@/lib/content/th.vector';
import type { HardPromptKey } from '@/lib/content/th.vector.hard';
import type { Rng } from '@/lib/core/prng';
import type { Rational } from '@/lib/core/rational';
import type { Surd } from '@/lib/core/surd';
import type {
  Answer,
  ChoiceOption,
  Diagnostic,
  Dims,
  ItemKind,
  ItemRef,
  Level,
} from '@/lib/core/types';
import type { HardGiven, HardId } from './hard/spec';
import type { SkillId } from './skills';

/** A 2D or 3D vector, or a point given by its coordinates. Givens are integers. */
export type Vec = Rational[];

/** The kinds a vector item can be (docs/VECTORS.md §2). */
export type VectorItemKind = Extract<ItemKind, 'choice' | 'scalar' | 'surd' | 'vector'>;

/** An answer key of a vector item. Students can still type any Answer. */
export type VectorAnswer = Extract<Answer, { kind: 'choice' | 'scalar' | 'surd' | 'vector' }>;

/**
 * The misconceptions of docs/VECTORS.md, in catalog order: V01–V26 of §4, then those of the skills
 * added to match a school's own sheets (§10).
 */
export type MisconceptionId =
  | 'V01_QUANTITY_MIX'
  | 'V02_EQUAL_IGNORES_DIRECTION'
  | 'V03_GEOM_SUB_DIRECTION'
  | 'V04_GEOM_ADD_JOIN_TIPS'
  | 'V05_POINTS_REVERSED'
  | 'V06_SCALAR_PARTIAL'
  | 'V07_COMBO_SIGN'
  | 'V08_PARALLEL_RATIO_FLIP'
  | 'V09_MAG_NO_ROOT'
  | 'V10_MAG_SUM_COMPONENTS'
  | 'V11_MAG_ADDITIVE'
  | 'V12_UNIT_SQUARED'
  | 'V13_UNIT_DIVIDE_SUM'
  | 'V14_DOT_AS_DET'
  | 'V15_DOT_NO_COS'
  | 'V16_DOT_SIN'
  | 'V17_ANGLE_ABS'
  | 'V18_ANGLE_SQUARED_NORMS'
  | 'V19_PERP_AS_PARALLEL'
  | 'V20_CROSS_MIDDLE_SIGN'
  | 'V21_CROSS_ORDER'
  | 'V22_CROSS_COMPONENTWISE'
  | 'V23_TRIANGLE_NO_HALF'
  | 'V24_AREA_DOT'
  | 'V25_VOLUME_SIGNED'
  | 'V26_VOLUME_MAG_PRODUCT'
  | 'V27_RESULTANT_ADD'
  | 'V28_BEARING_TURN_AS_INSIDE'
  | 'V29_BEARING_OFFSET_ONLY'
  | 'V30_EXPRESS_REVERSED'
  | 'V31_EXPRESS_NO_HALF'
  | 'V32_EXPRESS_RATIO_SWAPPED'
  | 'V33_EQ_MOVE_SIGN'
  | 'V34_EQ_RATIO_FLIP'
  | 'V35_SPACE_COMPLEMENT'
  | 'V36_SPACE_SIGNED_DISTANCE'
  | 'V37_ENDPOINT_WRONG_WAY'
  | 'V38_SECTION_SWAPPED'
  | 'V39_SOLVE_TRANSPOSED'
  | 'V40_NEGATIVE_PARTIAL'
  | 'V41_OPPOSITE_NOT_NEGATED'
  | 'V42_SCALED_NOT_UNIT'
  | 'V43_PROJ_DIVIDE_NORM'
  | 'V44_PROJ_WRONG_ONTO'
  | 'V45_FOOT_VECTOR_ONLY'
  | 'V46_NORM_SUM_NO_CROSS'
  | 'V47_NORM_SUM_SIGN'
  | 'V48_DOT_NO_HALF'
  | 'V49_ZERO_SUM_SUPPLEMENT'
  | 'V50_DIRCOS_REVERSED'
  | 'V51_DIRCOS_NOT_DIVIDED'
  | 'V52_DIRCOS_ANGLE_SUM'
  | 'V53_BASIS_ORDER'
  | 'V54_SIN_AS_COS'
  | 'V55_SIN_NO_NORMS'
  | 'V56_PARALLEL_ONE_WAY';

/** The only angles an item may ask for or give (docs/VECTORS.md §2). */
export const STANDARD_ANGLES = [0, 30, 45, 60, 90, 120, 135, 150, 180] as const;
export type Angle = (typeof STANDARD_ANGLES)[number];

/** Physical quantities for v_quantity L1. Each is a choice key `q_<name>`. */
export type Quantity =
  | 'velocity'
  | 'speed'
  | 'displacement'
  | 'distance'
  | 'weight'
  | 'mass'
  | 'force'
  | 'acceleration'
  | 'momentum'
  | 'temperature'
  | 'time'
  | 'volume'
  | 'energy'
  | 'area';

/** The four compass points a journey or a current can head for. */
export type Compass = 'N' | 'E' | 'S' | 'W';

/** One leg of a journey along the compass: so far, or so fast, that way. */
export interface Leg {
  dir: Compass;
  size: number;
}

/** A coordinate plane or axis of space, named by the coordinates a point keeps on it. */
export type SpaceTarget = 'xy' | 'yz' | 'xz' | 'x' | 'y' | 'z';

/** Point names in a geometry figure. */
export type PointLabel = 'A' | 'B' | 'C' | 'D' | 'M' | 'N';

/** The scales a figure option can carry, as written in its choice key. */
export type ScaleKey = '' | '2' | '1/2';

/** A choice key naming one vector of a figure, such as "DC", "2MN" or "1/2BC". */
export type FigureKey = `${ScaleKey}${PointLabel}${PointLabel}`;

/** k·(from→to). In an option k is 1, 2 or ½; in an expression it may also be negative. */
export interface Term {
  k: Rational;
  from: PointLabel;
  to: PointLabel;
}

export interface FigurePoint {
  label: PointLabel;
  /** Hidden integer coordinates. The student never sees them; the UI draws from them. */
  at: [number, number];
}

/** A figure for the geometry items, described fully enough for the UI to draw it. */
export interface Figure {
  shape: 'parallelogram' | 'triangle';
  /** The polygon, in drawing order. */
  outline: PointLabel[];
  points: FigurePoint[];
  midpoints: { label: PointLabel; of: [PointLabel, PointLabel] }[];
}

/**
 * The points of the two fixed figures of v_express: the regular hexagon ABCDEF with its centre O, and
 * the box ABCDEFGH (face ABCD at the bottom, E, F, G and H above A, B, C and D).
 */
export type CornerLabel = 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G' | 'H' | 'O';

/** The vector from the first point to the second. */
export type CornerPair = [CornerLabel, CornerLabel];

export type VecName = 'u' | 'v' | 'w';

/** k·vec in an expression such as 3u − 2v. The sign of k is the sign written before the term. */
export interface LinearTerm {
  k: number;
  name: VecName;
  vec: Vec;
}

export type Unknown = 'k' | 'm' | 'n';

/** A component that is either given or an unknown the student solves for. */
export type Slot = Rational | Unknown;

/** The item forms of docs/VECTORS.md §2. */
export type CoreData =
  /** "Which is a vector (or scalar) quantity?" */
  | { form: 'quantity_kind'; ask: 'vector' | 'scalar'; options: Quantity[] }
  /** "Which vector equals `of`?" or, when `negative`, "Which is the negative of `of`?" */
  | { form: 'figure_equal'; figure: Figure; of: Term; negative: boolean; options: Term[] }
  /** "What does `expr` equal?" */
  | { form: 'figure_expr'; figure: Figure; expr: Term[]; options: Term[] }
  /** Asks for the vector AB. */
  | { form: 'points'; A: Vec; B: Vec }
  /** Asks for the point D that makes ABCD a parallelogram. */
  | { form: 'fourth_vertex'; A: Vec; B: Vec; C: Vec }
  | { form: 'linear'; terms: LinearTerm[]; notation: 'tuple' | 'ijk' }
  /** u ∥ v, asks for `ask`. */
  | { form: 'parallel'; u: Slot[]; v: Slot[]; ask: 'm' | 'n' }
  | { form: 'magnitude'; v: Vec }
  /** |pu + qv|. */
  | { form: 'magnitude_combo'; terms: LinearTerm[] }
  | { form: 'distance'; A: Vec; B: Vec }
  | { form: 'unit'; v: Vec }
  /** The vector of this length in the direction of v. */
  | { form: 'scaled_unit'; v: Vec; length: number }
  | { form: 'direction_cosines'; v: Vec }
  | { form: 'dot'; u: Vec; v: Vec }
  /** u·v from |u|, |v| and the angle between them. */
  | { form: 'dot_polar'; normU: Surd; normV: Surd; theta: Angle }
  /** Asks for cos θ. */
  | { form: 'cos_angle'; u: Vec; v: Vec }
  /** Asks for θ in degrees. `theta` came first and u, v were built to fit it (rule 6 re-checks). */
  | { form: 'angle'; u: Vec; v: Vec; theta: Angle }
  /** u ⊥ v, asks for k. */
  | { form: 'perp'; u: Slot[]; v: Slot[] }
  /** (u + v) ⊥ (u − v), asks for the positive k in v. */
  | { form: 'perp_property'; u: Vec; v: Slot[] }
  | { form: 'cross'; u: Vec; v: Vec; order: 'uv' | 'vu' }
  | { form: 'area_parallelogram'; u: Vec; v: Vec }
  | { form: 'area_triangle'; A: Vec; B: Vec; C: Vec }
  | { form: 'volume'; u: Vec; v: Vec; w: Vec };

/**
 * The item forms of the skills added to match a school's own sheets (docs/VECTORS.md §10). Each has
 * its solving, rules and worked steps in lib/topics/vector/school.
 */
export type SchoolData =
  /** Two legs at right angles along the compass; asks for the size of the resultant. */
  | { form: 'resultant_perp'; context: 'walk' | 'boat'; first: Leg; second: Leg }
  /**
   * `a` km on bearing `b1`, then `b` km on bearing `b2` (three-figure bearings, clockwise from north).
   * Asks how far from the start, or on which bearing from it.
   */
  | {
      form: 'bearing_walk';
      a: number;
      b: number;
      b1: number;
      b2: number;
      ask: 'distance' | 'bearing';
    }
  /**
   * In a figure, `of` written as xu + yv, where u and v leave `origin` for the points `u` and `v`.
   * `cut` is a point that divides a side m : n, measured from the side's first end.
   */
  | {
      form: 'express';
      figure: Figure;
      origin: PointLabel;
      u: PointLabel;
      v: PointLabel;
      of: [PointLabel, PointLabel];
      cut?: { point: PointLabel; side: [PointLabel, PointLabel]; m: number; n: number };
    }
  /** In the regular hexagon ABCDEF with centre O, `of` written as xu + yv: u and v are two sides. */
  | { form: 'express_hexagon'; u: CornerPair; v: CornerPair; of: CornerPair }
  /** In the box ABCDEFGH, `of` written as xu + yv + zw: u, v and w are the edges from one corner. */
  | { form: 'express_box'; u: CornerPair; v: CornerPair; w: CornerPair; of: CornerPair }
  /** pu + qv = ru + sv, so u = kv; asks for k. */
  | { form: 'eq_ratio'; p: number; q: number; r: number; s: number }
  /** (ax + b)u + (cy + d)v = eu + fv with u ∦ v, as x: [a, b], y: [c, d], right: [e, f]. */
  | { form: 'eq_coeff'; x: [number, number]; y: [number, number]; right: [number, number] }
  /** au + bv ∥ cu + kv with u ∦ v; asks for k. */
  | { form: 'eq_parallel'; a: number; b: number; c: number }
  /** The projection of P on a coordinate plane or axis. */
  | { form: 'space_projection'; P: Vec; onto: SpaceTarget }
  /** How far P is from a coordinate plane, an axis or the origin. */
  | { form: 'space_distance'; P: Vec; from: SpaceTarget | 'origin' }
  /** The vector AB is `v` and one of its ends is `known`; asks for the other end. */
  | { form: 'endpoint'; known: Vec; v: Vec; ask: 'end' | 'start' }
  /** P on the segment AB with AP : PB = m : n; asks for P. */
  | { form: 'point_along'; A: Vec; B: Vec; m: number; n: number }
  /** xu + yv (+ zw) = a, with the vectors in `vectors`; asks for the coefficients. */
  | { form: 'combo_solve'; vectors: Vec[]; a: Vec }
  /** The negative of pu + qv. */
  | { form: 'negative_combo'; terms: LinearTerm[] }
  /** The vector of this length that points the opposite way to v. */
  | { form: 'opposite_unit'; v: Vec; length: number }
  /**
   * A vector as long as pu + qv (`size` is [p, q]) that points the way of ru + sv (`like` is [r, s]),
   * or against it. When `parallel` is set the item asks for one parallel to ru + sv, which points either
   * way, and names the one whose first component is positive; `opposite` then says which way that is.
   */
  | {
      form: 'sized_like';
      u: Vec;
      v: Vec;
      size: [number, number];
      like: [number, number];
      opposite: boolean;
      parallel?: true;
    }
  /** The vector projection of u on v. */
  | { form: 'projection'; u: Vec; v: Vec }
  /** The foot H of the perpendicular from A to the line BC. */
  | { form: 'foot'; A: Vec; B: Vec; C: Vec }
  /** |u + v| (sign 1) or |u − v| (sign −1) from |u|, |v| and u·v. */
  | { form: 'norm_sum'; normU: number; normV: number; dot: number; sign: 1 | -1 }
  /** u·v from |u|, |v| and |u ± v| = √knownSq. */
  | { form: 'dot_from_norms'; normU: number; normV: number; knownSq: number; sign: 1 | -1 }
  /** |u ∓ v| from |u|, |v| and |u ± v| = √knownSq; `sign` is that of the one given. */
  | { form: 'parallelogram_law'; normU: number; normV: number; knownSq: number; sign: 1 | -1 }
  /** u + v + w = 0 with |u|, |v| and |w| = √wSq; asks for the angle between u and v. */
  | { form: 'zero_sum_angle'; normU: number; normV: number; wSq: number }
  /** The direction cosines of the vector AB. */
  | { form: 'dircos_points'; A: Vec; B: Vec }
  /** A vector makes α with the X axis and β with the Y axis; asks for its angle with the Z axis. */
  | { form: 'dircos_third'; alpha: Angle; beta: Angle; obtuse: boolean }
  /** u × v, with u and v written in i, j and k. */
  | { form: 'basis_cross'; u: Vec; v: Vec }
  /** sin θ for the angle θ between u and v. */
  | { form: 'sin_from_cross'; u: Vec; v: Vec }
  /** The vector of this length at right angles to u and to v whose first component is positive. */
  | { form: 'perp_both'; u: Vec; v: Vec; length: number }
  /** A hard item of mock-exam sets 2–4 (§11.1), with its numbers in `g`; lib/topics/vector/hard. */
  | { form: 'hard'; id: HardId; g: HardGiven };

/** What the item shows the student. */
export type VectorData = CoreData | SchoolData;

export type FormId = VectorData['form'];
export type SchoolFormId = SchoolData['form'];
export type DataOf<F extends FormId> = Extract<VectorData, { form: F }>;

export interface VectorItemRef extends ItemRef {
  topic: 'vector';
  skill: SkillId;
  target?: MisconceptionId;
  /** A hard item of mock-exam sets 2–4, rebuilt by generateHard rather than by the lesson generators. */
  hard?: HardId;
}

export interface VectorChoiceOption extends ChoiceOption {
  id: VectorChoiceKey;
  labelKey: VectorChoiceKey;
}

/** Everything about an item except its identity and diagnostics. */
export interface ItemBody {
  kind: VectorItemKind;
  prompt: { key: VectorPromptKey | HardPromptKey; params?: Record<string, string> };
  data: VectorData;
  grid?: Dims;
  options?: VectorChoiceOption[];
  correct: VectorAnswer;
}

export interface VectorDiagnostic extends Diagnostic {
  id: MisconceptionId;
}

export interface VectorItem extends ItemBody {
  ref: VectorItemRef;
  diagnostics: VectorDiagnostic[];
}

export interface GenerateRequest {
  skill: SkillId;
  difficulty: Level;
  seed: number;
  target?: MisconceptionId;
  targetVariant?: string;
}

export interface Probe {
  target?: MisconceptionId;
  targetVariant?: string;
}

/**
 * One per skill. `sample` draws the numbers; `body` works out everything else from them, so tests
 * can feed `body` the documented examples directly.
 */
export interface SkillGenerator {
  sample(rng: Rng, level: Level, probe: Probe): VectorData;
  body(data: VectorData, level: Level): ItemBody;
}
