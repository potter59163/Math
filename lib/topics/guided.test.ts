import fc from 'fast-check';
import { it, expect } from 'vitest';
import { packOf, registeredTopics } from './index';
import { guidedSteps } from './guided';

for (const topic of registeredTopics()) {
  const pack = packOf(topic);
  for (const { id: skill } of pack.skills) {
    it('builds only distinct lines or an explicit reveal for ' + skill, () => {
      fc.assert(
        fc.property(fc.nat(), fc.constantFrom(...pack.levelsOf(skill)), (seed, difficulty) => {
          const item = pack.generate({ skill, seed, difficulty });
          const steps = guidedSteps(item);
          expect(
            steps.length > 0 &&
              steps.every(
                ({ options }) =>
                  !options.length ||
                  (options.length === 3 &&
                    new Set(options.map((o) => o.text ?? o.latex)).size === 3 &&
                    options.filter((o) => !o.error).length === 1),
              ),
          ).toBe(true);
        }),
        { numRuns: 1000, seed: 129 },
      );
    });
  }
}

it('uses the generated quantities and arrows as choices with feedback on each wrong one', () => {
  const pack = packOf('vector');
  for (const skill of ['v_quantity', 'v_geom']) {
    for (const difficulty of pack.levelsOf(skill)) {
      const item = pack.generate({ skill, difficulty, seed: 251 });
      const last = guidedSteps(item).at(-1)!;
      expect(last.options).toHaveLength(3);
      expect(last.options.filter((o) => o.error)).toHaveLength(2);
    }
  }
});

it('only offers positive counts when a matrix has a single row or column', () => {
  const item = packOf('matrix').generate({ skill: 'dim', difficulty: 3, seed: 1 });
  for (const { options } of guidedSteps(item).slice(0, 2)) {
    expect(options).toHaveLength(3);
    for (const option of options) expect(option.latex).not.toMatch(/=\s*0$/);
  }
});
