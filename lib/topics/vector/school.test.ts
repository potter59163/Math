import { describe, expect, it } from 'vitest';
import { classify } from '@/lib/core/classify';
import { Rational } from '@/lib/core/rational';
import { Surd } from '@/lib/core/surd';
import type { Answer, Level } from '@/lib/core/types';
import { promptParts } from './display';
import { assemble, generate } from './generators';
import { validateVectorItem } from './rules';
import type { SkillId } from './skills';
import { vec } from './ops';
import type {
  CornerLabel,
  CornerPair,
  Figure,
  MisconceptionId,
  PointLabel,
  VectorData,
  VectorItem,
} from './types';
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
const pair = (from: CornerLabel, to: CornerLabel): CornerPair => [from, to];
/** A vector answer of surds, each [coefficient numerator, denominator, radicand]. */
const roots = (...parts: [number, number, number][]): Answer => ({
  kind: 'vector',
  value: parts.map(([n, d, radicand]) => Surd.of(Rational.of(n, d), radicand)),
});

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
    // A speed over the ground, not a distance.
    expect(workedSteps(built).map((step) => step.latex.split(' ')[0])).toEqual(['v^2', 'v']);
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

  // A student passes a skill at its top level (Potter, 18 Dec 2026), so L3 asks for the bearing of the
  // end, whose working finds the distance first, as a school test asks for both.
  it('L3 asks for the bearing, and a probe for V28 asks for the distance', () => {
    const counts = tally('v_bearing', 3, ({ data }) =>
      data.form === 'bearing_walk' ? data.ask : data.form,
    );
    expect([...counts]).toEqual([['bearing', 400]]);
    for (let seed = 0; seed < 20; seed += 1) {
      const probe = generate({
        skill: 'v_bearing',
        difficulty: 3,
        seed,
        target: 'V28_BEARING_TURN_AS_INSIDE',
      });
      expect(probe.data).toMatchObject({ form: 'bearing_walk', ask: 'distance' });
    }
  });

  it('L3 finds the distance on the way to the bearing', () => {
    const built = item('v_bearing', 3, walk(20, 40, 10, 160, 'bearing'));
    const labels = workedSteps(built).map(({ labelKey }) => labelKey);
    expect(labels.indexOf('journey_root')).toBeGreaterThan(-1);
    expect(labels.indexOf('journey_root')).toBeLessThan(labels.indexOf('bearing_result'));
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

  it('L2 hexagon: AB = u and BC = v give CD = −u + v, since AD = 2v and AC = u + v', () => {
    const built = item('v_express', 2, {
      form: 'express_hexagon',
      u: ['A', 'B'],
      v: ['B', 'C'],
      of: ['C', 'D'],
    });
    expect(built.correct).toEqual(column(-1, 1));
    expect(caught(built, 'V30_EXPRESS_REVERSED')).toEqual(column(1, -1));
    expect(built.prompt).toEqual({
      key: 'express_hexagon',
      params: { u: 'AB', v: 'BC', of: 'CD' },
    });
    expectWorked(built, 3);
    expect(workedSteps(built).map((step) => step.labelKey)).toEqual([
      'hexagon_position',
      'express_subtract',
      'express_result',
    ]);
  });

  it('L2 hexagon: back to the start of u, EA = u − 2v; the other way round AC = −u + 2v', () => {
    const back = item('v_express', 2, {
      form: 'express_hexagon',
      u: ['A', 'B'],
      v: ['B', 'C'],
      of: ['E', 'A'],
    });
    expect(back.correct).toEqual(column(1, -2));
    expect(workedSteps(back).map((step) => step.labelKey)).toEqual([
      'hexagon_position',
      'express_back',
      'express_result',
    ]);
    const mirrored = item('v_express', 2, {
      form: 'express_hexagon',
      u: ['A', 'F'],
      v: ['F', 'E'],
      of: ['A', 'C'],
    });
    expect(mirrored.correct).toEqual(column(-1, 2));
    const across = { ...mirrored.data, of: ['D', 'B'] } as VectorData;
    expect(item('v_express', 2, across).correct).toEqual(column(-1, -1));
  });

  it('L2 hexagon refuses sides that do not follow on, an answer in u alone, and L1', () => {
    const data = { form: 'express_hexagon' as const, u: pair('A', 'B'), v: pair('B', 'C') };
    const apart = assemble('v_express', 2, { ...data, v: ['C', 'D'], of: ['A', 'D'] });
    expect(validateVectorItem(apart).ok).toBe(false);
    const alone = assemble('v_express', 2, { ...data, of: ['D', 'E'] });
    expect(validateVectorItem(alone).ok).toBe(false);
    const low = assemble('v_express', 1, { ...data, of: ['C', 'D'] });
    expect(validateVectorItem(low).ok).toBe(false);
  });

  it('L1 box: edges AB, AD, AE as u, v, w give AG = u + v + w and BH = −u + v + w', () => {
    const edges = {
      form: 'express_box' as const,
      u: pair('A', 'B'),
      v: pair('A', 'D'),
      w: pair('A', 'E'),
    };
    const across = item('v_express', 1, { ...edges, of: ['A', 'G'] });
    expect(across.correct).toEqual(column(1, 1, 1));
    expect(across.grid).toEqual({ rows: 3, cols: 1 });
    expect(across.prompt).toEqual({
      key: 'express_box',
      params: { u: 'AB', v: 'AD', w: 'AE', of: 'AG' },
    });
    const face = item('v_express', 1, { ...edges, of: ['B', 'H'] });
    expect(face.correct).toEqual(column(-1, 1, 1));
    expect(caught(face, 'V30_EXPRESS_REVERSED')).toEqual(column(1, -1, -1));
    expectWorked(face, 3);
    const [walk, named] = workedSteps(face);
    expect(walk.latex).toBe(
      '\\overrightarrow{BH} = \\overrightarrow{BA} + \\overrightarrow{AD} + \\overrightarrow{DH}',
    );
    expect(named.latex).toBe(
      '\\overrightarrow{BA} = -u,\\quad \\overrightarrow{AD} = v,\\quad \\overrightarrow{DH} = w',
    );
  });

  it('L1 box: with u = AE, v = AB, w = AD, EC = −u + v + w; an edge alone is refused', () => {
    const edges = {
      form: 'express_box' as const,
      u: pair('A', 'E'),
      v: pair('A', 'B'),
      w: pair('A', 'D'),
    };
    expect(item('v_express', 1, { ...edges, of: ['E', 'C'] }).correct).toEqual(column(-1, 1, 1));
    const edge = assemble('v_express', 1, { ...edges, of: ['B', 'C'] });
    expect(validateVectorItem(edge).ok).toBe(false);
  });

  it('puts one item in about three on the hexagon at L2 and on the box at L1', () => {
    const box = tally('v_express', 1, (built) => built.data.form);
    const hexagon = tally('v_express', 2, (built) => built.data.form);
    for (const [counts, form] of [
      [box, 'express_box'],
      [hexagon, 'express_hexagon'],
    ] as const) {
      expect(counts.get(form)).toBeGreaterThan(90);
      expect(counts.get(form)).toBeLessThan(180);
    }
    expect([...tally('v_express', 3, (built) => built.data.form).keys()]).toEqual(['express']);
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

describe('v_scaled: a vector made to order (§10.7)', () => {
  it('L1: the negative of 2u − 3v changes both signs', () => {
    const built = item('v_scaled', 1, {
      form: 'negative_combo',
      terms: [
        { k: 2, name: 'u', vec: vec(2, -1) },
        { k: -3, name: 'v', vec: vec(1, 3) },
      ],
    });
    // 2u − 3v = (1, −11).
    expect(built.correct).toEqual(column(-1, 11));
    expect(caught(built, 'V40_NEGATIVE_PARTIAL')).toEqual(column(-7, -7));
    expect(built.prompt.params).toEqual({ expr: '2u − 3v' });
    expectWorked(built, 2);
  });

  it('L2: 3 units against (2, −3, 6), which is 7 long, is −3/7 of it', () => {
    const built = item('v_scaled', 2, { form: 'opposite_unit', v: vec(2, -3, 6), length: 3 });
    expect(built.correct).toEqual(column([-6, 7], [9, 7], [-18, 7]));
    expect(caught(built, 'V41_OPPOSITE_NOT_NEGATED')).toEqual(column([6, 7], [-9, 7], [18, 7]));
    expect(caught(built, 'V42_SCALED_NOT_UNIT')).toEqual(column(-6, 9, -18));
  });

  it('L2: 2 units against (3, −4) is (−6/5, 8/5)', () => {
    const built = item('v_scaled', 2, { form: 'opposite_unit', v: vec(3, -4), length: 2 });
    expect(built.correct).toEqual(column([-6, 5], [8, 5]));
    expectWorked(built, 3);
  });

  it('L3: as long as u + v = (4, 4) and pointing like u − v = (2, −2) is twice u − v', () => {
    const data = {
      form: 'sized_like',
      u: vec(3, 1),
      v: vec(1, 3),
      size: [1, 1],
      like: [1, -1],
    } as const;
    const same = item('v_scaled', 3, { ...data, size: [1, 1], like: [1, -1], opposite: false });
    expect(same.correct).toEqual(column(4, -4));
    expect(ids(same)).toEqual(['V42_SCALED_NOT_UNIT']);
    // 4√2 times (2, −2), with no division by 2√2.
    expect(caught(same, 'V42_SCALED_NOT_UNIT')).toEqual(roots([8, 1, 2], [-8, 1, 2]));
    const against = item('v_scaled', 3, { ...data, size: [1, 1], like: [1, -1], opposite: true });
    expect(against.correct).toEqual(column(-4, 4));
    expect(caught(against, 'V41_OPPOSITE_NOT_NEGATED')).toEqual(column(4, -4));
    expect(against.prompt).toEqual({
      key: 'sized_like_opposite',
      params: { size: 'u + v', like: 'u − v' },
    });
  });

  it('L3: as long as u = (2, 1) and pointing like u + v = (2, 2) has √10 in it', () => {
    const built = item('v_scaled', 3, {
      form: 'sized_like',
      u: vec(2, 1),
      v: vec(0, 1),
      size: [1, 0],
      like: [1, 1],
      opposite: false,
    });
    // √5 / 2√2 = √10 / 4.
    expect(built.correct).toEqual(roots([1, 2, 10], [1, 2, 10]));
    expect(built.prompt.params).toEqual({ size: 'u', like: 'u + v' });
  });

  // A school sheet asks for a vector parallel to another, which points either way (Potter, 18 Dec 2026).
  // The answer box takes one vector, so the item names the one whose first component is positive.
  const parallelTo = {
    form: 'sized_like' as const,
    u: vec(1, 3),
    v: vec(3, 1),
    size: [1, 1] as [number, number],
    like: [1, -1] as [number, number],
    parallel: true as const,
  };

  it('L3: parallel to u − v = (−2, 2) and as long as u + v = (4, 4) is ±(4, −4), so (4, −4)', () => {
    // |u + v| = 4√2 and |u − v| = 2√2, so ±2(u − v); the positive first component is against u − v.
    const built = item('v_scaled', 3, { ...parallelTo, opposite: true });
    expect(built.correct).toEqual(column(4, -4));
    expect(ids(built)).toEqual(['V42_SCALED_NOT_UNIT', 'V56_PARALLEL_ONE_WAY']);
    // Parallel read as the same direction only: twice u − v.
    expect(caught(built, 'V56_PARALLEL_ONE_WAY')).toEqual(column(-4, 4));
    expect(caught(built, 'V42_SCALED_NOT_UNIT')).toEqual(roots([8, 1, 2], [-8, 1, 2]));
    expect(built.prompt).toEqual({
      key: 'sized_like_parallel',
      params: { size: 'u + v', like: 'u − v' },
    });
    expectWorked(built, 3);
    expect(workedSteps(built).at(-1)?.labelKey).toBe('sized_parallel');
    // Both signs, then an arrow to the one the item names: a comma read as a list of two answers.
    expect(workedSteps(built).at(-1)?.latex).toMatch(/^\\pm .* = \\pm .* \\;\\Rightarrow\\; /);
  });

  it('keeps u + v and u − v each on one line of the question', () => {
    // At the edge of a 360px screen "u +" and "v" on two lines read as two expressions.
    const built = item('v_scaled', 3, { ...parallelTo, opposite: true });
    const words = promptParts(built)
      .map((part) => ('text' in part ? part.text : ''))
      .join('');
    expect(words).toContain('u\u00a0+\u00a0v');
    expect(words).toContain('u\u00a0−\u00a0v');
    expect(words).not.toMatch(/[u-v] [+−] [u-v]/);
  });

  it('L3: parallel along the vector named, when its first component is already positive', () => {
    // Parallel to u + v = (4, 4), 4√2 long, and as long as u − v = (−2, 2), 2√2 long: ±½(4, 4).
    const built = item('v_scaled', 3, {
      ...parallelTo,
      size: [1, -1],
      like: [1, 1],
      opposite: false,
    });
    // 2√2 / 4√2 = 1/2 of (4, 4).
    expect(built.correct).toEqual(column(2, 2));
    expect(ids(built)).toEqual(['V42_SCALED_NOT_UNIT']);
  });

  it('L3 refuses a parallel item that points the wrong way or has no first component to go by', () => {
    const invalid = (data: VectorData) => validateVectorItem(assemble('v_scaled', 3, data)).ok;
    expect(invalid({ ...parallelTo, opposite: false })).toBe(false);
    // u − v = (0, 2, −1) names no sign for a first component, though it may give a direction.
    const flat = { u: vec(1, 2, 1), v: vec(1, 0, 2), opposite: false } as const;
    expect(invalid({ ...parallelTo, ...flat })).toBe(false);
    expect(invalid({ form: 'sized_like', size: [1, 1], like: [1, -1], ...flat })).toBe(true);
  });

  it('L3 refuses a zero vector or two parallel ones among those given', () => {
    const invalid = (u: [number, number], v: [number, number]) =>
      validateVectorItem(
        assemble('v_scaled', 3, {
          form: 'sized_like',
          u: vec(...u),
          v: vec(...v),
          size: [1, 1],
          like: [1, -1],
          opposite: false,
        }),
      ).ok;
    expect(invalid([0, 0], [1, 3])).toBe(false);
    expect(invalid([2, 1], [0, 0])).toBe(false);
    expect(invalid([1, 2], [2, 4])).toBe(false);
    // u + v = (3, 1) and u − v = (−1, 3) are both √10 long.
    expect(invalid([1, 2], [2, -1])).toBe(true);
  });
});

describe('v_projection: one vector on another (§10.8)', () => {
  it('L1: (3, 4) on (1, 2) is 11/5 of (1, 2)', () => {
    const built = item('v_projection', 1, { form: 'projection', u: vec(3, 4), v: vec(1, 2) });
    expect(built.correct).toEqual(column([11, 5], [22, 5]));
    expect(caught(built, 'V43_PROJ_DIVIDE_NORM')).toEqual(roots([11, 5, 5], [22, 5, 5]));
    expect(caught(built, 'V44_PROJ_WRONG_ONTO')).toEqual(column([33, 25], [44, 25]));
    expectWorked(built, 3);
  });

  it('L2: (1, 2, 3) on (1, 1, 1) is (2, 2, 2)', () => {
    const built = item('v_projection', 2, {
      form: 'projection',
      u: vec(1, 2, 3),
      v: vec(1, 1, 1),
    });
    expect(built.correct).toEqual(column(2, 2, 2));
    expect(caught(built, 'V43_PROJ_DIVIDE_NORM')).toEqual(roots([2, 1, 3], [2, 1, 3], [2, 1, 3]));
    expect(caught(built, 'V44_PROJ_WRONG_ONTO')).toEqual(column([3, 7], [6, 7], [9, 7]));
  });

  it('L1 refuses a vector at right angles, whose projection is nothing', () => {
    const built = assemble('v_projection', 1, { form: 'projection', u: vec(2, -1), v: vec(1, 2) });
    expect(validateVectorItem(built).ok).toBe(false);
  });

  it('L3: from A(4, 5) the foot on the line through B(1, 1) and C(7, 1) is (4, 1)', () => {
    const built = item('v_projection', 3, {
      form: 'foot',
      A: vec(4, 5),
      B: vec(1, 1),
      C: vec(7, 1),
    });
    expect(built.correct).toEqual(column(4, 1));
    expect(caught(built, 'V45_FOOT_VECTOR_ONLY')).toEqual(column(3, 0));
    expectWorked(built, 4);
  });

  it('L3: in space, from A(3, 1, 5) the foot on B(1, 1, 0)C(3, 3, 0) is (2, 2, 0)', () => {
    const built = item('v_projection', 3, {
      form: 'foot',
      A: vec(3, 1, 5),
      B: vec(1, 1, 0),
      C: vec(3, 3, 0),
    });
    expect(built.correct).toEqual(column(2, 2, 0));
    expect(caught(built, 'V45_FOOT_VECTOR_ONLY')).toEqual(column(1, 1, 0));
  });
});

describe('v_dot_props: lengths and dot products without the vectors (§10.9)', () => {
  const norms = { normU: 3, normV: 4 };

  it('L1: |u| = 3, |v| = 4 and u·v = 6 give |u + v| = √37 and |u − v| = √13', () => {
    const plus = item('v_dot_props', 1, { form: 'norm_sum', ...norms, dot: 6, sign: 1 });
    expect(plus.correct).toEqual(surd(1, 37));
    expect(caught(plus, 'V46_NORM_SUM_NO_CROSS')).toEqual(surd(5));
    expect(caught(plus, 'V47_NORM_SUM_SIGN')).toEqual(surd(1, 13));
    const minus = item('v_dot_props', 1, { form: 'norm_sum', ...norms, dot: 6, sign: -1 });
    expect(minus.correct).toEqual(surd(1, 13));
    expect(plus.prompt.params).toEqual({ a: '3', b: '4', dot: '6', target: 'u + v' });
    expectWorked(plus, 2);
  });

  it('L1 writes 2 · u·v as a product, so u·v = 9 never reads as 29', () => {
    const minus = item('v_dot_props', 1, {
      form: 'norm_sum',
      normU: 3,
      normV: 5,
      dot: 9,
      sign: -1,
    });
    expect(workedSteps(minus)[0].latex).toContain('3^2 - 2 \\cdot 9 + 5^2 = 16');
    const negative = item('v_dot_props', 1, { form: 'norm_sum', ...norms, dot: -2, sign: 1 });
    expect(workedSteps(negative)[0].latex).toContain('3^2 + 2 \\cdot (-2) + 4^2 = 21');
  });

  it('L1 refuses a dot product no two such vectors can have', () => {
    const built = assemble('v_dot_props', 1, { form: 'norm_sum', ...norms, dot: 12, sign: 1 });
    expect(validateVectorItem(built).ok).toBe(false);
  });

  it('L2: |u + v| = √37 gives u·v = 6, and |u − v| = √37 gives −6', () => {
    const data = { form: 'dot_from_norms', ...norms, knownSq: 37 } as const;
    const plus = item('v_dot_props', 2, { ...data, sign: 1 });
    expect(plus.correct).toEqual(scalar(6));
    expect(caught(plus, 'V47_NORM_SUM_SIGN')).toEqual(scalar(-6));
    expect(caught(plus, 'V48_DOT_NO_HALF')).toEqual(scalar(12));
    expect(item('v_dot_props', 2, { ...data, sign: -1 }).correct).toEqual(scalar(-6));
    expect(plus.prompt.params).toEqual({ a: '3', b: '4', known: 'u + v', value: '√37' });
  });

  it('L3: |u + v| = √37 leaves |u − v| = √13, from 2·9 + 2·16 − 37', () => {
    const built = item('v_dot_props', 3, {
      form: 'parallelogram_law',
      ...norms,
      knownSq: 37,
      sign: 1,
    });
    expect(built.correct).toEqual(surd(1, 13));
    expect(built.prompt.params).toMatchObject({ known: 'u + v', target: 'u − v' });
    expectWorked(built, 3);
  });

  it('L3: u + v + w = 0 with lengths 3, 5 and 7 puts 60° between u and v, not 120°', () => {
    const built = item('v_dot_props', 3, { form: 'zero_sum_angle', normU: 3, normV: 5, wSq: 49 });
    expect(built.correct).toEqual(degrees(60));
    expect(caught(built, 'V49_ZERO_SUM_SUPPLEMENT')).toEqual(degrees(120));
    expectWorked(built, 4);
  });

  it('L3: lengths 3, 4 and 5 make a right angle, which has no other reading', () => {
    const built = item('v_dot_props', 3, { form: 'zero_sum_angle', ...norms, wSq: 25 });
    expect(built.correct).toEqual(degrees(90));
    expect(ids(built)).toEqual([]);
  });
});

describe('v_dircos: direction cosines (§10.10)', () => {
  it('L1: from A(1, 2, 3) to B(3, 5, 9) is (2, 3, 6), 7 long', () => {
    const built = item('v_dircos', 1, { form: 'dircos_points', A: vec(1, 2, 3), B: vec(3, 5, 9) });
    expect(built.correct).toEqual(column([2, 7], [3, 7], [6, 7]));
    expect(caught(built, 'V50_DIRCOS_REVERSED')).toEqual(column([-2, 7], [-3, 7], [-6, 7]));
    expect(caught(built, 'V51_DIRCOS_NOT_DIVIDED')).toEqual(column(2, 3, 6));
    expectWorked(built, 3);
  });

  it('L2: from A(1, 0, 2) to B(2, −1, 4) is (1, −1, 2), √6 long', () => {
    const built = item('v_dircos', 2, { form: 'dircos_points', A: vec(1, 0, 2), B: vec(2, -1, 4) });
    expect(built.correct).toEqual(roots([1, 6, 6], [-1, 6, 6], [1, 3, 6]));
  });

  it('L3: 60° and 45° leave cos²γ = ¼, so γ is 60° or 120°, not 75°', () => {
    const acute = item('v_dircos', 3, { form: 'dircos_third', alpha: 60, beta: 45, obtuse: false });
    expect(acute.correct).toEqual(degrees(60));
    expect(caught(acute, 'V52_DIRCOS_ANGLE_SUM')).toEqual(degrees(75));
    const obtuse = item('v_dircos', 3, { form: 'dircos_third', alpha: 60, beta: 45, obtuse: true });
    expect(obtuse.correct).toEqual(degrees(120));
    expect(obtuse.prompt).toEqual({
      key: 'dircos_third_obtuse',
      params: { alpha: '60', beta: '45' },
    });
    expectWorked(acute, 3);
  });

  it('L3: 90° and 60° leave 30°, where adding to 180° happens to agree', () => {
    const built = item('v_dircos', 3, { form: 'dircos_third', alpha: 90, beta: 60, obtuse: false });
    expect(built.correct).toEqual(degrees(30));
    expect(ids(built)).toEqual([]);
  });

  it('L3 refuses angles no vector makes', () => {
    const built = () =>
      assemble('v_dircos', 3, { form: 'dircos_third', alpha: 30, beta: 45, obtuse: false });
    expect(built).toThrow();
  });
});

describe('v_cross_use: what a cross product is for (§10.11)', () => {
  it('L1: (2i + 3j) × 4k = 12i − 8j', () => {
    const built = item('v_cross_use', 1, {
      form: 'basis_cross',
      u: vec(2, 3, 0),
      v: vec(0, 0, 4),
    });
    expect(built.correct).toEqual(column(12, -8, 0));
    expect(caught(built, 'V53_BASIS_ORDER')).toEqual(column(-12, 8, 0));
    expect(built.prompt.params).toEqual({ left: '(2i + 3j)', right: '4k' });
    expectWorked(built, 3);
  });

  it('L2: (1, 2, 2) and (2, 1, 2) have sin θ = √17/9 beside cos θ = 8/9', () => {
    const built = item('v_cross_use', 2, {
      form: 'sin_from_cross',
      u: vec(1, 2, 2),
      v: vec(2, 1, 2),
    });
    expect(built.correct).toEqual(surd(Rational.of(1, 9), 17));
    expect(caught(built, 'V54_SIN_AS_COS')).toEqual(surd(Rational.of(8, 9)));
    expect(caught(built, 'V55_SIN_NO_NORMS')).toEqual(surd(1, 17));
    expectWorked(built, 3);
  });

  it('L3: 6 units at right angles to (1, 2, 2) and (2, 1, −2) is (4, −4, 2)', () => {
    // u × v = (−6, 6, −3), 9 long, and it is turned round so that its first component is positive.
    const data = { form: 'perp_both', u: vec(1, 2, 2), v: vec(2, 1, -2) } as const;
    const built = item('v_cross_use', 3, { ...data, length: 6 });
    expect(built.correct).toEqual(column(4, -4, 2));
    expect(caught(built, 'V42_SCALED_NOT_UNIT')).toEqual(column(36, -36, 18));
    expectWorked(built, 4);
    const unit = item('v_cross_use', 3, { ...data, length: 1 });
    expect(unit.correct).toEqual(column([2, 3], [-2, 3], [1, 3]));
    expect(unit.prompt).toEqual({ key: 'perp_both_unit' });
  });
});
