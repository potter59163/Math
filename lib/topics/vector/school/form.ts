import type { Rational } from '@/lib/core/rational';
import type { Surd } from '@/lib/core/surd';
import type { Level } from '@/lib/core/types';
import type { AnswerAffix } from '../display';
import type { Given } from '../format';
import type { SkillId } from '../skills';
import type { DataOf, SchoolFormId, VectorAnswer } from '../types';
import type { Step } from '../worked';

// One item form of the skills added to match a school's own sheets (docs/VECTORS.md §10): everything
// the engine asks of a form, in one place. The files here import only core, ops, latex and the copy, so
// that solve, rules, worked and display can all call them without a cycle.

export interface FormSpec<F extends SchoolFormId> {
  /** The answer key, from the data alone. */
  solve(data: DataOf<F>): VectorAnswer;
  /** What its skill × level promises (rule 5); null when the item keeps it. */
  shape(data: DataOf<F>, skill: SkillId, level: Level): string | null;
  /** The solution, ending on the answer. At least two steps, so a hint never gives it away. */
  steps(data: DataOf<F>, correct: VectorAnswer): Step[];
  /** Vectors and points shown under the prompt. */
  givens?(data: DataOf<F>): Given[];
  /** Components and constants the student reads (limit: 9). */
  numbers?(data: DataOf<F>): Rational[];
  /** Products worked out by hand, squares included (limit: 60). */
  products?(data: DataOf<F>): Surd[];
  /** Values reached before the answer (limit: 150). */
  between?(data: DataOf<F>): Surd[];
  /** The answer is in degrees, read off rather than worked out, so its size is not bounded. */
  degrees?(data: DataOf<F>): boolean;
  /** Rule 6: the key checked exactly by another route. A message when it fails. */
  exact?(data: DataOf<F>, correct: VectorAnswer): string | null;
  /** Words either side of a one-box answer. */
  affix?(data: DataOf<F>): AnswerAffix | null;
  /** Prompt tokens drawn as formulas, such as a named vector with its arrow. */
  promptLatex?(data: DataOf<F>): Record<string, string>;
}

export const isWhole = (value: number, min: number, max: number): boolean =>
  Number.isInteger(value) && value >= min && value <= max;
