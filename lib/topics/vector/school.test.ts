import { describe, expect, it } from 'vitest';
import { classify } from '@/lib/core/classify';
import { Rational } from '@/lib/core/rational';
import { Surd } from '@/lib/core/surd';
import type { Answer, Level } from '@/lib/core/types';
import { assemble, generate } from './generators';
import { validateVectorItem } from './rules';
import type { SkillId } from './skills';
import type { MisconceptionId, VectorData, VectorItem } from './types';
import { hintStep, workedSteps } from './worked';

// The worked examples of docs/VECTORS.md §10, the skills added to match a school's own sheets. The
// numbers here are the document's, so the engine has something written by hand to disagree with.

const surd = (coeff: number | Rational, radicand = 1): Answer => ({
  kind: 'surd',
  value: Surd.of(coeff, radicand),
});
const degrees = (value: number): Answer => ({ kind: 'scalar', value: Rational.of(value) });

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
