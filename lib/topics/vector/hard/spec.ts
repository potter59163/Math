import type { HardPromptKey } from '@/lib/content/th.vector.hard';
import type { Rng } from '@/lib/core/prng';
import type { Rational } from '@/lib/core/rational';
import type { Surd } from '@/lib/core/surd';
import type { AnswerAffix } from '../display';
import type { Given } from '../format';
import type { SkillId } from '../skills';
import type { VectorAnswer } from '../types';
import type { Step } from '../worked';

// One hard item of mock-exam sets 2–4 (docs/VECTORS.md §11.1). They are not lessons: no skill teaches
// them, no misconception is diagnosed on them, and each is asked once, in one set. Their numbers are
// whole numbers kept in `g`, so the item is plain data like every other.

export type HardGiven = Record<string, number | readonly number[]>;
export type HardId = HardPromptKey;

export interface HardSpec<G extends HardGiven> {
  /** The exam row it stands in, which is also its ref's skill. */
  skill: SkillId;
  /** One draw of numbers. `check` and the limits decide whether it is kept. */
  sample(rng: Rng): G;
  /** Why a draw does not make the item asked, or null when it does. */
  check?(g: G): string | null;
  solve(g: G): VectorAnswer;
  /** Rule 6: the key checked exactly by another route. A message when it fails. */
  exact(g: G, correct: VectorAnswer): string | null;
  /** The solution as a student writes it, every intermediate number included, ending on the key. */
  steps(g: G, correct: VectorAnswer): Step[];
  givens?(g: G): Given[];
  /** Prompt tokens in words. */
  params?(g: G): Record<string, string>;
  /** Prompt tokens drawn as formulas. */
  latex?(g: G): Record<string, string>;
  /** Every number the student is given (limit 9). */
  numbers(g: G): Rational[];
  /** Products worked out by hand (limit 60). */
  products?(g: G): Surd[];
  /** Values reached before the answer (limit 150). */
  between?(g: G): Surd[];
  /** The answer is an angle in degrees, read off rather than worked out. */
  degrees?: boolean;
  affix?(g: G): AnswerAffix | null;
}

/** Keeps a spec's own type of `g` while the table holds them all. */
export const hard = <G extends HardGiven>(spec: HardSpec<G>): HardSpec<G> => spec;

export type AnyHardSpec = HardSpec<HardGiven>;
