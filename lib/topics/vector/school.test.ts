import { describe, expect, it } from 'vitest';
import { classify } from '@/lib/core/classify';
import { Rational } from '@/lib/core/rational';
import { Surd } from '@/lib/core/surd';
import type { Answer, Level } from '@/lib/core/types';
import { assemble, generate } from './generators';
import { validateVectorItem } from './rules';
import type { SkillId } from './skills';
import { vec } from './ops';
import type { Figure, MisconceptionId, PointLabel, VectorData, VectorItem } from './types';
import { hintStep, workedSteps } from './worked';

// The worked examples of docs/VECTORS.md §10, the skills added to match a school's own sheets. The
// numbers here are the document's, so the engine has something written by hand to disagree with.

const surd = (coeff: number | Rational, radicand = 1): Answer => ({
  kind: 'surd',
  value: Surd.of(coeff, radicand),
});
const degrees = (value: number): Answer => ({ kind: 'scalar', value: Rational.of(value) });
const scalar = (n: number, d = 1): Answer => ({ kind: 'scalar', value: Rational.of(n, d) });
/** A vector answer from [numerator, denominator] pairs or whole numbers. */
const column = (...parts: (number | [number, number])[]): Answer => ({
  kind: 'vector',
  value: parts.map((part) =>
    Surd.rational(typeof part === 'number' ? Rational.of(part) : Rational.of(...part)),
  ),
});
const ids = (built: VectorItem): MisconceptionId[] => built.diagnostics.map(({ id }) => id);

const item = (skill: SkillId, level: Level, data: VectorData): VectorItem => {
  const built = assemble(skill, level, data);
  expect(validateVectorItem(built)).toEqual({ ok: true });
  return built;
};

const caught = (built: VectorItem, id: MisconceptionId): Answer => {
  const found = built.diagnostics.find((diagnostic) => diagnostic.id === id);
  if (!found || found.answer.kind === 'any_matrix') throw new Error(`${id} does not show`);
  expect(classify(built, found.answer)).toMatchObject({ type: 'misconception', id });
  return found.answer;
};

/** The solution ends on the answer, and the hint never shows it. */
function expectWorked(built: VectorItem, steps: number) {
  const lines = workedSteps(built);
  expect(lines).toHaveLength(steps);
  expect(lines.at(-1)?.value).toEqual(built.correct);
  expect(hintStep(built).value).not.toEqual(built.correct);
}

function tally(skill: SkillId, difficulty: Level, key: (built: VectorItem) => string) {
  const counts = new Map<string, number>();
  for (let seed = 0; seed < 400; seed += 1) {
    const label = key(generate({ skill, difficulty, seed: seed * 7919 }));
    counts.set(label, (counts.get(label) ?? 0) + 1);
  }
  return counts;
}

describe('v_bearing: journeys and three-figure bearings (§10.1)', () => {
  const walk = (a: number, b1: number, b: number, b2: number, ask: 'distance' | 'bearing') =>
    ({ form: 'bearing_walk', a, b, b1, b2, ask }) as const;

  it('L1: 3 km north then 4 km east ends 5 km away, not 7', () => {
    const built = item('v_bearing', 1, {
      form: 'resultant_perp',
      context: 'walk',
      first: { dir: 'N', size: 3 },
      second: { dir: 'E', size: 4 },
    });
    expect(built.correct).toEqual(surd(5));
    expect(caught(built, 'V27_RESULTANT_ADD')).toEqual(surd(7));
    expectWorked(built, 2);
  });

  it('L1: a boat at 2 km/h south in a current of 6 km/h west moves at 2√10 km/h', () => {
    const built = item('v_bearing', 1, {
      form: 'resultant_perp',
      context: 'boat',
      first: { dir: 'S', size: 2 },
      second: { dir: 'W', size: 6 },
    });
    expect(built.correct).toEqual(surd(2, 10));
    expect(built.prompt.key).toBe('resultant_boat');
  });

  it('L2: 4 km on 040° then 6 km on 160° makes 60° at the turn, so d = 2√7', () => {
    const built = item('v_bearing', 2, walk(4, 40, 6, 160, 'distance'));
    expect(built.correct).toEqual(surd(2, 7));
    expect(caught(built, 'V27_RESULTANT_ADD')).toEqual(surd(10));
    // With 120° where 60° belongs: 16 + 36 + 24 = 76.
    expect(caught(built, 'V28_BEARING_TURN_AS_INSIDE')).toEqual(surd(2, 19));
    expectWorked(built, 4);
  });

  it('L2: headings 90° apart leave V28 nothing to show', () => {
    const built = item('v_bearing', 2, walk(3, 20, 4, 110, 'distance'));
    expect(built.correct).toEqual(surd(5));
    expect(built.diagnostics.map(({ id }) => id)).toEqual(['V27_RESULTANT_ADD']);
  });

  it('L3: 30 km on 050° then 20 km on 170° ends 10√7 km away', () => {
    const built = item('v_bearing', 3, walk(30, 50, 20, 170, 'distance'));
    expect(built.correct).toEqual(surd(10, 7));
    expect(caught(built, 'V28_BEARING_TURN_AS_INSIDE')).toEqual(surd(10, 19));
  });

  it('L3: 20 km on 040° then 10 km on 160° ends on bearing 070°, not 30°', () => {
    const built = item('v_bearing', 3, walk(20, 40, 10, 160, 'bearing'));
    expect(built.correct).toEqual(degrees(70));
    expect(caught(built, 'V29_BEARING_OFFSET_ONLY')).toEqual(degrees(30));
    expect(built.kind).toBe('scalar');
    expectWorked(built, 6);
  });

  it('L3: a turn to the left takes the angle off the first bearing', () => {
    // 10 km on 200° then 10 km on 110°: a right angle with equal legs, so 45° back from 200°.
    const built = item('v_bearing', 3, walk(10, 200, 10, 110, 'bearing'));
    expect(built.correct).toEqual(degrees(155));
    // Twice the first leg at 120°: the end is at right angles to the first leg.
    expect(item('v_bearing', 3, walk(10, 300, 20, 180, 'bearing')).correct).toEqual(degrees(210));
  });

  it('refuses a journey whose bearing is not a whole standard one', () => {
    const built = () => assemble('v_bearing', 3, walk(20, 30, 30, 150, 'bearing'));
    expect(built).toThrow(/bearing/);
  });

  it('refuses headings that are not 60°, 90° or 120° apart, and legs out of range', () => {
    const invalid = (level: Level, data: VectorData) =>
      validateVectorItem(assemble('v_bearing', level, data)).ok;
    // 45° apart has no exact third side, so there is no answer key to build at all.
    expect(() => assemble('v_bearing', 2, walk(4, 40, 6, 85, 'distance'))).toThrow(/cos/);
    expect(invalid(2, walk(4, 40, 6, -80, 'distance'))).toBe(false);
    expect(invalid(2, walk(4, 40, 8, 160, 'distance'))).toBe(false);
    expect(invalid(3, walk(12, 40, 20, 160, 'distance'))).toBe(false);
    expect(invalid(1, walk(4, 40, 6, 160, 'distance'))).toBe(false);
  });

  it('L3 asks for the distance and for the bearing', () => {
    const counts = tally('v_bearing', 3, ({ data }) =>
      data.form === 'bearing_walk' ? data.ask : data.form,
    );
    expect(counts.get('distance')).toBeGreaterThan(100);
    expect(counts.get('bearing')).toBeGreaterThan(100);
  });

  it('writes a bearing in three figures and names the compass in Thai', () => {
    const built = item('v_bearing', 2, walk(4, 60, 6, 0, 'distance'));
    expect(built.prompt.params).toEqual({ a: '4', b: '6', b1: '060', b2: '000' });
    const first = generate({ skill: 'v_bearing', difficulty: 1, seed: 3 });
    expect(Object.values(first.prompt.params ?? {}).join(' ')).toMatch(/[ก-๙]/);
  });
});

describe('v_express: a vector of a figure as xu + yv (§10.2)', () => {
  type Pair = [PointLabel, PointLabel];
  const parallelogram: Figure = {
    shape: 'parallelogram',
    outline: ['A', 'B', 'C', 'D'],
    points: [
      { label: 'A', at: [0, 0] },
      { label: 'B', at: [4, 0] },
      { label: 'C', at: [5, 3] },
      { label: 'D', at: [1, 3] },
    ],
    midpoints: [],
  };
  const triangle = (extra: Figure['points'], midpoints: Figure['midpoints'] = []): Figure => ({
    shape: 'triangle',
    outline: ['A', 'B', 'C'],
    points: [
      { label: 'A', at: [0, 0] },
      { label: 'B', at: [6, 0] },
      { label: 'C', at: [2, 6] },
      ...extra,
    ],
    midpoints,
  });
  // M is the midpoint of AB and N of AC.
  const halves = triangle(
    [
      { label: 'M', at: [3, 0] },
      { label: 'N', at: [1, 3] },
    ],
    [
      { label: 'M', of: ['A', 'B'] },
      { label: 'N', of: ['A', 'C'] },
    ],
  );
  const fromA = (figure: Figure, of: Pair) =>
    ({ form: 'express', figure, origin: 'A', u: 'B', v: 'D', of }) as const;

  it('L1: with u = AB and v = AD, the diagonals are u + v and v − u', () => {
    const built = item('v_express', 1, fromA(parallelogram, ['A', 'C']));
    expect(built.correct).toEqual(column(1, 1));
    expect(caught(built, 'V30_EXPRESS_REVERSED')).toEqual(column(-1, -1));
    expect(item('v_express', 1, fromA(parallelogram, ['B', 'D'])).correct).toEqual(column(-1, 1));
    expect(built.grid).toEqual({ rows: 2, cols: 1 });
  });

  it('L1 refuses a side, which needs only one of u and v', () => {
    const side = assemble('v_express', 1, fromA(parallelogram, ['A', 'B']));
    expect(validateVectorItem(side).ok).toBe(false);
  });

  it('L2: MN joins two midpoints, so it is half of BC = ½v − ½u', () => {
    const built = item('v_express', 2, {
      form: 'express',
      figure: halves,
      origin: 'A',
      u: 'B',
      v: 'C',
      of: ['M', 'N'],
    });
    expect(built.correct).toEqual(column([-1, 2], [1, 2]));
    expect(caught(built, 'V31_EXPRESS_NO_HALF')).toEqual(column(-1, 1));
    expect(caught(built, 'V30_EXPRESS_REVERSED')).toEqual(column([1, 2], [-1, 2]));
    expectWorked(built, 3);
  });

  it('L2: BN = ½v − u has one whole coefficient, which leaves V31 nothing to show', () => {
    const built = item('v_express', 2, {
      form: 'express',
      figure: halves,
      origin: 'A',
      u: 'B',
      v: 'C',
      of: ['B', 'N'],
    });
    expect(built.correct).toEqual(column(-1, [1, 2]));
    expect(ids(built)).toEqual(['V30_EXPRESS_REVERSED']);
  });

  it('L3: D on BC with BD : DC = 1 : 2 gives AD = ⅔u + ⅓v, the weights crossing over', () => {
    // D = (2B + C) / 3 = (14/3, 2) would not be on the grid, so this triangle is three times as big.
    const figure: Figure = {
      shape: 'triangle',
      outline: ['A', 'B', 'C'],
      points: [
        { label: 'A', at: [0, 0] },
        { label: 'B', at: [6, 0] },
        { label: 'C', at: [3, 6] },
        { label: 'D', at: [5, 2] },
      ],
      midpoints: [],
    };
    const built = item('v_express', 3, {
      form: 'express',
      figure,
      origin: 'A',
      u: 'B',
      v: 'C',
      of: ['A', 'D'],
      cut: { point: 'D', side: ['B', 'C'], m: 1, n: 2 },
    });
    expect(built.correct).toEqual(column([2, 3], [1, 3]));
    expect(caught(built, 'V32_EXPRESS_RATIO_SWAPPED')).toEqual(column([1, 3], [2, 3]));
    expect(caught(built, 'V30_EXPRESS_REVERSED')).toEqual(column([-2, 3], [-1, 3]));
    expect(built.prompt.params).toMatchObject({
      side: 'BC',
      near: 'BD',
      far: 'DC',
      m: '1',
      n: '2',
    });
  });
});

describe('v_vector_eq: equations between combinations of u and v (§10.3)', () => {
  it('L1: 3u + 2v = u − 4v leaves 2u = −6v, so u = −3v', () => {
    const built = item('v_vector_eq', 1, { form: 'eq_ratio', p: 3, q: 2, r: 1, s: -4 });
    expect(built.correct).toEqual(scalar(-3));
    // 3u + u = −4v + 2v: nothing changed sign on the way across.
    expect(caught(built, 'V33_EQ_MOVE_SIGN')).toEqual(scalar(-1, 2));
    expect(caught(built, 'V34_EQ_RATIO_FLIP')).toEqual(scalar(-1, 3));
    expect(built.prompt.params).toEqual({ left: '3u + 2v', right: 'u − 4v' });
    expectWorked(built, 2);
  });

  it('L2: (2x − 1)u + (y + 3)v = 5u − 2v gives x = 3 and y = −5', () => {
    const built = item('v_vector_eq', 2, {
      form: 'eq_coeff',
      x: [2, -1],
      y: [1, 3],
      right: [5, -2],
    });
    expect(built.correct).toEqual(column(3, -5));
    expect(caught(built, 'V33_EQ_MOVE_SIGN')).toEqual(column(2, 1));
    expect(built.prompt.params).toEqual({ left: '(2x − 1)u + (y + 3)v', right: '5u − 2v' });
  });

  it('L3: 2u + 3v is parallel to 4u + kv when k = 6', () => {
    const built = item('v_vector_eq', 3, { form: 'eq_parallel', a: 2, b: 3, c: 4 });
    expect(built.correct).toEqual(scalar(6));
    expect(caught(built, 'V34_EQ_RATIO_FLIP')).toEqual(scalar(3, 2));
    expect(built.prompt.params).toEqual({ first: '2u + 3v', second: '4u + kv' });
  });

  it('refuses an equation with nothing to solve', () => {
    const same = () => assemble('v_vector_eq', 1, { form: 'eq_ratio', p: 3, q: 2, r: 3, s: 5 });
    expect(same).toThrow();
  });
});

describe('v_space: a point and the coordinate planes and axes (§10.4)', () => {
  const P = vec(2, -3, -6);

  it('L1: the projection of (2, −3, −6) keeps the coordinates of the plane or axis', () => {
    const plane = item('v_space', 1, { form: 'space_projection', P, onto: 'xy' });
    expect(plane.correct).toEqual(column(2, -3, 0));
    expect(caught(plane, 'V35_SPACE_COMPLEMENT')).toEqual(column(0, 0, -6));
    const axis = item('v_space', 1, { form: 'space_projection', P, onto: 'x' });
    expect(axis.correct).toEqual(column(2, 0, 0));
    expect(caught(axis, 'V35_SPACE_COMPLEMENT')).toEqual(column(0, -3, -6));
    expect(plane.prompt).toEqual({ key: 'space_projection_plane', params: { where: 'XY' } });
  });

  it('L2: it is 6 from the XY plane, √13 from the Z axis and 7 from the origin', () => {
    const plane = item('v_space', 2, { form: 'space_distance', P, from: 'xy' });
    expect(plane.correct).toEqual(surd(6));
    expect(caught(plane, 'V35_SPACE_COMPLEMENT')).toEqual(surd(1, 13));
    expect(caught(plane, 'V36_SPACE_SIGNED_DISTANCE')).toEqual(surd(-6));
    const axis = item('v_space', 2, { form: 'space_distance', P, from: 'z' });
    expect(axis.correct).toEqual(surd(1, 13));
    expect(caught(axis, 'V35_SPACE_COMPLEMENT')).toEqual(surd(6));
    const origin = item('v_space', 2, { form: 'space_distance', P, from: 'origin' });
    expect(origin.correct).toEqual(surd(7));
    expect(ids(origin)).toEqual([]);
  });

  it('L2: a positive coordinate has no sign to get wrong', () => {
    const built = item('v_space', 2, { form: 'space_distance', P: vec(2, -3, 6), from: 'xy' });
    expect(ids(built)).toEqual(['V35_SPACE_COMPLEMENT']);
  });
});

describe('v_endpoint: the other end of a vector, and a point along a segment (§10.5)', () => {
  it('L1: from A(1, −2) the vector (3, 4) ends at B(4, 2)', () => {
    const v = vec(3, 4);
    const end = item('v_endpoint', 1, { form: 'endpoint', known: vec(1, -2), v, ask: 'end' });
    expect(end.correct).toEqual(column(4, 2));
    expect(caught(end, 'V37_ENDPOINT_WRONG_WAY')).toEqual(column(-2, -6));
    const start = item('v_endpoint', 1, { form: 'endpoint', known: vec(4, 2), v, ask: 'start' });
    expect(start.correct).toEqual(column(1, -2));
    expect(caught(start, 'V37_ENDPOINT_WRONG_WAY')).toEqual(column(7, 6));
    expect(start.prompt.key).toBe('endpoint_start');
  });

  it('L3: P a third of the way from A(1, 2, 3) to B(7, −4, 9) is (3, 0, 5)', () => {
    const built = item('v_endpoint', 3, {
      form: 'point_along',
      A: vec(1, 2, 3),
      B: vec(7, -4, 9),
      m: 1,
      n: 2,
    });
    expect(built.correct).toEqual(column(3, 0, 5));
    expect(caught(built, 'V38_SECTION_SWAPPED')).toEqual(column(5, -2, 7));
    expectWorked(built, 3);
  });

  it('L3 refuses a point that is not on whole coordinates', () => {
    const built = assemble('v_endpoint', 3, {
      form: 'point_along',
      A: vec(1, 2, 3),
      B: vec(6, -4, 9),
      m: 1,
      n: 2,
    });
    expect(validateVectorItem(built).ok).toBe(false);
  });
});

describe('v_solve: the numbers that make xu + yv = a (§10.6)', () => {
  it('L1: x(1, 2) + y(3, −1) = (5, 3) has x = 2 and y = 1', () => {
    const built = item('v_solve', 1, {
      form: 'combo_solve',
      vectors: [vec(1, 2), vec(3, -1)],
      a: vec(5, 3),
    });
    expect(built.correct).toEqual(column(2, 1));
    // x + 2y = 5 and 3x − y = 3: one equation for each vector instead of each component.
    expect(caught(built, 'V39_SOLVE_TRANSPOSED')).toEqual(column([11, 7], [12, 7]));
    expectWorked(built, 3);
  });

  it('L2: x(2, 1) + y(1, 3) = (4, 3) has x = 9/5 and y = 2/5', () => {
    const built = item('v_solve', 2, {
      form: 'combo_solve',
      vectors: [vec(2, 1), vec(1, 3)],
      a: vec(4, 3),
    });
    expect(built.correct).toEqual(column([9, 5], [2, 5]));
  });

  it('L3: three vectors of space, with x = 1, y = 2 and z = 3', () => {
    const built = item('v_solve', 3, {
      form: 'combo_solve',
      vectors: [vec(1, 0, 2), vec(0, 1, 1), vec(1, 1, 0)],
      a: vec(4, 5, 4),
    });
    expect(built.correct).toEqual(column(1, 2, 3));
    expect(built.grid).toEqual({ rows: 3, cols: 1 });
    expect(built.prompt.key).toBe('combo_solve_three');
  });

  it('refuses vectors that cannot reach every a', () => {
    const built = () =>
      assemble('v_solve', 1, {
        form: 'combo_solve',
        vectors: [vec(1, 2), vec(2, 4)],
        a: vec(3, 6),
      });
    expect(built).toThrow();
  });
});
