import { existsSync } from 'node:fs';
import fc from 'fast-check';
import katex from 'katex';
import { it, expect } from 'vitest';
import { answersEqual } from '@/lib/core/classify';
import { validateItem } from '@/lib/core/validate';
import { packOf } from './index';
import { lessonFor } from './lesson';

for (const topic of ['vector', 'matrix']) {
  const pack = packOf(topic);
  for (const skill of pack.skills) {
    for (const difficulty of pack.levelsOf(skill.id))
      it(`teaches ${skill.id} level ${difficulty} on a valid independent example`, () => {
        katex.renderToString(pack.lesson(skill.id).formula);
        fc.assert(
          fc.property(fc.integer({ min: 0, max: 0xffffffff }), (seed) => {
            const item = pack.generate({ skill: skill.id, seed, difficulty });
            const lesson = lessonFor(item);
            const { example, steps } = lesson;
            expect(
              validateItem(example).ok &&
                example.ref.skill === skill.id &&
                example.ref.seed !== seed &&
                (item.kind === 'choice' || !answersEqual(item.correct, example.correct)) &&
                JSON.stringify(example.data) !== JSON.stringify(item.data) &&
                lesson.options.length >= 2 &&
                lesson.options.filter((o) => !o.error).length === 1 &&
                new Set(lesson.options.map((o) => o.text ?? o.latex)).size ===
                  lesson.options.length &&
                steps.length > 0 &&
                steps.every((s) => s.why.length > 0 && !/[{}]/.test(s.text + s.why)) &&
                lesson.mistakes.length > 0,
            ).toBe(true);
          }),
          { numRuns: 1000, seed: 331 },
        );
      }, 30000);
  }
}

it('teaches the same problem form when one level mixes different operations', () => {
  for (const [topic, skill, difficulty] of [
    ['vector', 'v_express', 1],
    ['vector', 'v_express', 2],
    ['matrix', 'det_props', 3],
  ] as const) {
    for (let seed = 0; seed < 100; seed++) {
      const item = packOf(topic).generate({ skill, difficulty, seed });
      expect(lessonFor(item).example.data).toMatchObject({
        form: (item.data as { form: string }).form,
      });
    }
  }
});

it('puts mistakes the current problem can actually show first', () => {
  for (const topic of ['vector', 'matrix']) {
    const pack = packOf(topic);
    for (const { id: skill } of pack.skills) {
      for (const difficulty of pack.levelsOf(skill)) {
        const item = pack.generate({ skill, difficulty, seed: 211 });
        const diagnostic = item.diagnostics[0];
        if (diagnostic)
          expect(lessonFor(item).mistakes[0]).toBe(pack.catalogEntry(diagnostic.id).nameTh);
      }
    }
  }
});

it('offers local narration for every skill and level', () => {
  const gaps = new Set<string>();
  const paths = new Set<string>();
  for (const topic of ['matrix', 'vector']) {
    const pack = packOf(topic);
    for (const { id: skill } of pack.skills)
      for (const difficulty of pack.levelsOf(skill))
        for (let seed = 1; seed < 60; seed++) {
          const ex = pack.lessonExample(pack.generate({ skill, difficulty, seed }));
          const steps = pack.teachingSteps(ex);
          if (!steps.some((step) => step.voice)) gaps.add(skill + ' voice');
          for (const step of steps) if (step.voice) paths.add(step.voice);
        }
  }
  expect([...gaps]).toEqual([]);
  for (const path of paths) expect(existsSync('public' + path), path).toBe(true);
}, 30000);

it('uses perpendicular components for speed and distance before teaching bearings', () => {
  const pack = packOf('vector');
  for (const difficulty of pack.levelsOf('v_bearing')) {
    const lesson = lessonFor(pack.generate({ skill: 'v_bearing', difficulty, seed: 23 }));
    expect(lesson.formula.includes('cos')).toBe(difficulty !== 1);
    katex.renderToString(lesson.formula);
    if (difficulty === 1) expect(lesson.steps.at(-1)?.why).not.toContain('ระยะทาง'); // TODO(review);
  }
});
