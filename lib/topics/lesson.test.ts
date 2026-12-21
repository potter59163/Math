import fc from 'fast-check';
import katex from 'katex';
import { it, expect } from 'vitest';
import { validateItem } from '@/lib/core/validate';
import { packOf } from './index';
import { lessonFor } from './lesson';

for (const topic of ['vector', 'matrix']) {
  const pack = packOf(topic);
  for (const skill of pack.skills) {
    it(`teaches ${skill.id} on a valid independent example`, () => {
      katex.renderToString(pack.lesson(skill.id).formula);
      fc.assert(
        fc.property(
          fc.integer({ min: 0, max: 0xffffffff }),
          fc.constantFrom(...pack.levelsOf(skill.id)),
          (seed, difficulty) => {
            const item = pack.generate({ skill: skill.id, seed, difficulty });
            const lesson = lessonFor(item);
            const { example, steps } = lesson;
            expect(
              validateItem(example).ok &&
                example.ref.skill === skill.id &&
                example.ref.seed !== seed &&
                JSON.stringify(example.data) !== JSON.stringify(item.data) &&
                steps.length > 0 &&
                steps.every((s) => s.why.length > 0) &&
                lesson.mistakes.length > 0,
            ).toBe(true);
          },
        ),
        { numRuns: 1000, seed: 331 },
      );
    }, 30000);
  }
}
