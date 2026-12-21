import katex from 'katex';
import { describe, expect, it } from 'vitest';
import type { HardPromptKey } from '@/lib/content/th.vector.hard';
import { answersEqual } from '@/lib/core/classify';
import { fillTokens } from '@/lib/core/tokens';
import { promptParts, workedTemplate } from '../display';
import { validateVectorItem } from '../rules';
import { workedSteps } from '../worked';
import { generateHard } from './generate';
import { HARD } from './index';

// Every hard item of mock-exam sets 2–4 (docs/VECTORS.md §11.1), over many seeds.

const IDS = Object.keys(HARD) as HardPromptKey[];
const SEEDS = Array.from({ length: 60 }, (_, i) => i * 7919 + 13);

describe.each(IDS)('%s', (id) => {
  const items = SEEDS.map((seed) => generateHard(id, seed));

  it('builds valid items, the same every time', () => {
    for (const [i, item] of items.entries()) {
      expect(validateVectorItem(item).ok, JSON.stringify(item.data)).toBe(true);
      expect(generateHard(id, SEEDS[i])).toEqual(item);
    }
  });

  it('has numbers that change from seed to seed', () => {
    const different = new Set(items.map((item) => JSON.stringify(item.data)));
    expect(different.size).toBeGreaterThanOrEqual(3);
  });

  it('works to its own answer in at least three steps, in Thai and in formulas that render', () => {
    for (const item of items) {
      const steps = workedSteps(item);
      expect(steps.length).toBeGreaterThanOrEqual(3);
      const last = steps.at(-1)?.value;
      expect(last && answersEqual(last, item.correct)).toBe(true);
      for (const step of steps) {
        const text = fillTokens(workedTemplate(step.labelKey), step.params);
        expect(text).not.toMatch(/[{}]/);
        expect(step.latex).not.toMatch(/[฀-๿]/);
        expect(() => katex.renderToString(step.latex, { throwOnError: true })).not.toThrow();
      }
    }
  });

  it('fills every token of its prompt, the formulas included', () => {
    for (const item of items) {
      const parts = promptParts(item);
      expect(parts.some((part) => 'text' in part && /[{}]/.test(part.text))).toBe(false);
      for (const part of parts) {
        if ('latex' in part) {
          expect(() => katex.renderToString(part.latex, { throwOnError: true })).not.toThrow();
        }
      }
    }
  });
});
