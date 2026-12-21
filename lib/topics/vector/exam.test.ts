import katex from 'katex';
import { describe, expect, it } from 'vitest';
import type { Answer } from '@/lib/core/types';
import {
  buildExam,
  EXAM_BLUEPRINT,
  EXAM_SETS,
  examItems,
  examScore,
  HARD_EXAM,
  markExam,
} from './exam';
import { HARD } from './hard';
import { rebuildVector } from './hard/generate';
import { isZeroVec } from './ops';
import { promptParts } from './display';
import type { VectorItem } from './types';
import { validateVectorItem } from './rules';
import { skillById } from './skills';
import { workedSteps } from './worked';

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

  it('meets every row of the blueprint in set 1', () => {
    sets[0].forEach((item, index) => {
      expect(EXAM_BLUEPRINT[index].fits?.(item) ?? true, `row ${index + 1}`).toBe(true);
    });
  });

  // As the school's test asks them (Potter, 18 Dec 2026): the bearing of the end of a journey, the
  // length of a difference such as 3u − 2v, and a vector parallel to another, which points either way.
  it('asks set 1 for a bearing in item 1, |pu − qv| in item 9 and a parallel vector in item 10', () => {
    for (const items of sets.slice(0, 1)) {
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
      for (const item of items) expect(rebuildVector(item.ref)).toEqual(item);
    }
  });

  // Potter, 18 Dec 2026: "ออกข้อสอบใหม่หมดเลย2,3,4ต้องไม่ซ้ำกัน ขอแบบยากๆโหดไปเลย ใช้I j k".
  it('asks sets 2–4 hard questions, each kind once across the whole exam', () => {
    const kinds = sets.flatMap((items) =>
      items.map(({ data }) => (data.form === 'hard' ? data.id : data.form)),
    );
    expect(new Set(kinds).size).toBe(kinds.length);
    expect(sets[0].some(({ data }) => data.form === 'hard')).toBe(false);
    sets.slice(1).forEach((items, s) => {
      items.forEach((item, index) => {
        expect(item.data, `set ${s + 2} item ${index + 1}`).toMatchObject({
          form: 'hard',
          id: HARD_EXAM[index][s],
        });
        expect(item.ref.hard).toBe(HARD_EXAM[index][s]);
      });
    });
    // Every kind written for the hard sets is asked, so none is left unused.
    expect(new Set(HARD_EXAM.flat())).toEqual(new Set(Object.keys(HARD)));
  });

  it('writes the hard sets in i, j, k, never as a column or a tuple of a free vector', () => {
    const shown = (item: VectorItem) => JSON.stringify(promptParts(item));
    for (const items of sets.slice(1)) {
      for (const item of items) expect(shown(item), item.ref.hard).not.toMatch(/\{\{|pmatrix/);
    }
    const ijk = sets
      .slice(1)
      .flat()
      .filter((item) => /\\\\mathbf\{[ijk]\}/.test(shown(item)));
    // The rest give points, lengths or angles, with no free vector to write.
    expect(ijk.length).toBeGreaterThanOrEqual(20);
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
    // Only set 1 is built from lessons with a misconception catalog; the hard sets name none.
    expect(named).toBeGreaterThan(10);
  });

  it('marks only the item an answer is for', () => {
    const marked = markExam(
      '3',
      answersOf('3', (correct, itemNo) => (itemNo === 5 ? correct : null)),
    );
    expect(marked.filter(({ correct }) => correct).map(({ itemNo }) => itemNo)).toEqual([5]);
  });

  it('writes every worked step of every set as LaTeX that KaTeX draws without an error', () => {
    for (const set of EXAM_SETS) {
      for (const item of examItems(set)) {
        const steps = workedSteps(item);
        expect(steps.length, item.ref.skill).toBeGreaterThan(1);
        for (const { latex } of steps) {
          if (latex === '') continue;
          expect(() => katex.renderToString(latex, { throwOnError: true }), latex).not.toThrow();
        }
      }
    }
  });
});
