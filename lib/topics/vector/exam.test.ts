import { describe, expect, it } from 'vitest';
import type { Answer } from '@/lib/core/types';
import { buildExam, EXAM_BLUEPRINT, EXAM_SETS, examItems, examScore, markExam } from './exam';
import { regenerate } from './generators';
import { isZeroVec } from './ops';
import { validateVectorItem } from './rules';
import { skillById } from './skills';

describe('the mock midterm', () => {
  const sets = EXAM_SETS.map((set) => examItems(set));

  it('has four sets of twenty items, one per skill of the blueprint, in teaching order', () => {
    expect(EXAM_SETS).toHaveLength(4);
    expect(EXAM_BLUEPRINT).toHaveLength(20);
    for (const items of sets) {
      expect(items).toHaveLength(20);
      expect(items.map(({ ref }) => ref.skill)).toEqual(EXAM_BLUEPRINT.map(({ skill }) => skill));
    }
  });

  it('asks every skill at its hardest level', () => {
    for (const items of sets) {
      for (const item of items) {
        expect(item.ref.difficulty, item.ref.skill).toBe(skillById(item.ref.skill).maxLevel);
      }
    }
  });

  it('has written answers only, never a choice', () => {
    for (const items of sets) {
      for (const item of items) expect(item.kind, item.ref.skill).not.toBe('choice');
    }
  });

  it('meets every row of the blueprint', () => {
    for (const items of sets) {
      items.forEach((item, index) => {
        expect(EXAM_BLUEPRINT[index].fits?.(item) ?? true, `row ${index + 1}`).toBe(true);
      });
    }
  });

  // As the school's test asks them (Potter, 18 Dec 2026): the bearing of the end of a journey, the
  // length of a difference such as 3u − 2v, and a vector parallel to another, which points either way.
  it('asks for a bearing in item 1, |pu − qv| in item 9 and a parallel vector in item 10', () => {
    for (const items of sets) {
      expect(items[0].data).toMatchObject({ form: 'bearing_walk', ask: 'bearing' });
      const ninth = items[8].data;
      if (ninth.form !== 'magnitude_combo') throw new Error(`item 9 is ${ninth.form}`);
      expect(ninth.terms.some(({ k }) => k < 0)).toBe(true);
      const tenth = items[9].data;
      if (tenth.form !== 'sized_like') throw new Error(`item 10 is ${tenth.form}`);
      expect(tenth.parallel).toBe(true);
      expect([tenth.u, tenth.v].some(isZeroVec)).toBe(false);
    }
  });

  it('passes validateItem', () => {
    for (const items of sets) {
      for (const item of items) {
        expect(validateVectorItem(item).ok, JSON.stringify(item.ref)).toBe(true);
      }
    }
  });

  it('never repeats a question from one set to another', () => {
    EXAM_BLUEPRINT.forEach((_row, index) => {
      const asked = sets.map((items) => JSON.stringify(items[index].data));
      expect(new Set(asked).size, `row ${index + 1}`).toBe(EXAM_SETS.length);
    });
  });

  it('asks the same numbers on every device and every visit', () => {
    expect(buildExam()).toEqual(sets);
    expect(examItems('1')).toBe(sets[0]);
    for (const items of sets) {
      for (const item of items) expect(regenerate(item.ref)).toEqual(item);
    }
  });
});

function answersOf(
  set: (typeof EXAM_SETS)[number],
  pick: (correct: Answer, itemNo: number) => Answer | null,
) {
  return new Map(examItems(set).map((item, index) => [index + 1, pick(item.correct, index + 1)]));
}

describe('marking the mock midterm', () => {
  it('gives a point for every right answer', () => {
    for (const set of EXAM_SETS) {
      const marked = markExam(
        set,
        answersOf(set, (correct) => correct),
      );
      expect(examScore(marked)).toEqual({ score: 20, total: 20 });
    }
  });

  it('counts an item left blank as not right, with nothing to say about it', () => {
    const marked = markExam('2', new Map());
    expect(examScore(marked)).toEqual({ score: 0, total: 20 });
    expect(marked.every(({ classification, answer }) => !classification && !answer)).toBe(true);
  });

  it('names the mistake behind a wrong answer it knows', () => {
    let named = 0;
    for (const set of EXAM_SETS) {
      examItems(set).forEach((item, index) => {
        const mistake = item.diagnostics[0];
        if (!mistake || !('kind' in mistake.answer) || mistake.answer.kind === 'any_matrix') return;
        const response = markExam(set, new Map([[index + 1, mistake.answer as Answer]]))[index];
        expect(response.correct, `set ${set} item ${index + 1}`).toBe(false);
        expect(response.classification?.type, `set ${set} item ${index + 1}`).toBe('misconception');
        named += 1;
      });
    }
    expect(named).toBeGreaterThan(40);
  });

  it('marks only the item an answer is for', () => {
    const marked = markExam(
      '3',
      answersOf('3', (correct, itemNo) => (itemNo === 5 ? correct : null)),
    );
    expect(marked.filter(({ correct }) => correct).map(({ itemNo }) => itemNo)).toEqual([5]);
  });
});
