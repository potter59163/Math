import { Rational } from '@/lib/core/rational';
import { Surd } from '@/lib/core/surd';
import type { Level } from '@/lib/core/types';
import type { AnswerAffix } from '../display';
import type { Given } from '../format';
import { num, surd } from '../latex';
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

export const asScalar = (value: Rational): VectorAnswer => ({ kind: 'scalar', value });
export const asSurd = (value: Surd): VectorAnswer => ({ kind: 'surd', value });
export const asVector = (parts: readonly Rational[]): VectorAnswer => ({
  kind: 'vector',
  value: parts.map((part) => Surd.rational(part)),
});
export const asSurdVector = (parts: readonly Surd[]): VectorAnswer => ({
  kind: 'vector',
  value: [...parts],
});

/** Every cell of an n-box answer, for the step a hint may show before any of them is worked out. */
export const allCells = (n: number): [number, number][] =>
  Array.from({ length: n }, (_, i) => [i + 1, 1]);

/** The answer of a vector item as exact numbers; throws on any other kind. */
export function partsOf(answer: VectorAnswer): Surd[] {
  if (answer.kind !== 'vector') throw new Error('expected a vector answer');
  return answer.value;
}

const fraction = (value: Rational): string => {
  if (value.isInteger()) return String(Math.abs(value.n));
  return `\\tfrac{${Math.abs(value.n)}}{${value.d}}`;
};

/**
 * 2u − ½v or 3x + y: a sum of named things with their coefficients, as it is written by hand. Zero
 * terms are left out and a coefficient of one is not written.
 */
export function linearLatex(coeffs: readonly Rational[], names: readonly string[]): string {
  const terms = coeffs.map((k, i) => ({ k, name: names[i] })).filter(({ k }) => !k.isZero());
  if (terms.length === 0) return '0';
  return terms
    .map(({ k, name }, index) => {
      const body = `${k.abs().equals(Rational.ONE) ? '' : fraction(k)}${name}`;
      if (index === 0) return k.sign() < 0 ? `-${body}` : body;
      return `${k.sign() < 0 ? '-' : '+'} ${body}`;
    })
    .join(' ');
}

/** ax + b as it is written: 2x − 1, −x + 3, or 4 when a is zero. */
export function affineLatex(a: number, b: number, name: string): string {
  const head = linearLatex([Rational.of(a)], [name]);
  if (b === 0) return head;
  if (a === 0) return String(b);
  return `${head} ${b < 0 ? '-' : '+'} ${Math.abs(b)}`;
}

const ints = (values: readonly number[]): Rational[] => values.map((value) => Rational.of(value));
/** √75 = 5√3 as a step shows it, or just √61 when nothing comes out of the root. */
export function rootLatex(value: Rational | number): string {
  const inside = typeof value === 'number' ? Rational.of(value) : value;
  const raw = `\\sqrt{${num(inside)}}`;
  const simple = surd(Surd.sqrt(inside));
  return simple === raw ? raw : `${raw} = ${simple}`;
}

export { ints };
