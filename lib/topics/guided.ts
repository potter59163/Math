import { th } from '@/lib/content/th';
import { answersEqual } from '@/lib/core/classify';
import { createRng, exampleSeed } from '@/lib/core/prng';
import { Rational } from '@/lib/core/rational';
import { Surd } from '@/lib/core/surd';
import type { Answer, Item } from '@/lib/core/types';
import { packOf } from './index';

const copy = th.teaching;
interface Option {
  latex: string;
  text?: string;
  error?: string;
}
type Variant = [Answer, string];

// Change a computed result, never a digit in the printed equation (which might be an index).
function variants(answer: Answer): Variant[] {
  if (answer.kind === 'dims')
    return [
      [{ ...answer, rows: answer.rows + 1 }, copy.rows],
      [{ ...answer, cols: answer.cols + 1 }, copy.cols],
    ];
  if (answer.kind === 'undefined' || answer.kind === 'choice') return [];
  const wrap = (v: Surd): Answer => {
    switch (answer.kind) {
      case 'scalar':
        return { ...answer, value: v.toRational() };
      case 'surd':
        return { ...answer, value: v };
      case 'matrix':
        return {
          ...answer,
          value: [[v.toRational(), ...answer.value[0].slice(1)], ...answer.value.slice(1)],
        };
      case 'vector':
        return { ...answer, value: [v, ...answer.value.slice(1)] };
    }
  };
  const x =
    answer.kind === 'matrix'
      ? Surd.rational(answer.value[0][0])
      : answer.kind === 'vector'
        ? answer.value[0]
        : answer.kind === 'scalar'
          ? Surd.rational(answer.value)
          : answer.value;
  const prefix = answer.kind === 'matrix' || answer.kind === 'vector' ? copy.first + ' ' : '';
  const pair = (v: Surd, error: string): Variant => [wrap(v), prefix + error];
  if (x.isZero()) return [pair(Surd.ONE, copy.zero), pair(Surd.ONE.neg(), copy.zero)];
  return [pair(x.neg(), copy.sign), pair(x.mul(Rational.of(2)), copy.twice)];
}

export function guidedSteps(item: Item) {
  const pack = packOf(item.ref.topic);
  const steps = pack.teachingSteps(item);
  return steps.map((step, index) => {
    const { value } = step;
    const options: Option[] = [];
    const rng = createRng(exampleSeed(item.ref.seed + ':guided', index));
    if (value?.kind === 'choice' && pack.guidedChoices && index === steps.length - 1) {
      const choices = pack.guidedChoices(item);
      const right = choices.filter((o) => !o.error);
      const wrong = choices.filter((o) => o.error);
      if (right.length === 1 && wrong.length >= 2)
        options.push(...rng.shuffle([...right, ...rng.sample(wrong, 2)]));
      return { ...step, options };
    }
    if (!value) return { ...step, options };
    const printed = pack.stepLatex(item, value);
    if (!printed) return { ...step, options };
    const prefix = step.latex.endsWith(printed) ? step.latex.slice(0, -printed.length) : '';
    // Keep the computation visible when its final equality can be replaced in full.
    const lead = prefix.trimEnd().endsWith('=') ? prefix : '';
    options.push({ latex: lead + printed });
    function add(candidate: Answer, error: string) {
      if (
        !value ||
        candidate.kind !== value.kind ||
        answersEqual(value, candidate) ||
        options.length === 3
      )
        return;
      const latex = pack.stepLatex(item, candidate);
      if (latex && !options.some((o) => o.latex === lead + latex))
        options.push({ latex: lead + latex, error });
    }
    if (index === steps.length - 1) {
      for (const d of item.diagnostics) {
        if (d.answer.kind !== 'any_matrix')
          add(d.answer, pack.copy.misconceptionFeedback(d.id, d.variant));
      }
    }
    if (options.length < 3) {
      if (step.latex.startsWith('m = ') || step.latex.startsWith('n = ')) {
        if (value.kind === 'scalar') {
          add({ ...value, value: value.value.add(Rational.ONE) }, copy.high);
          if (value.value.equals(Rational.ONE)) {
            add({ ...value, value: value.value.add(Rational.of(2)) }, copy.overcount);
          } else add({ ...value, value: value.value.sub(Rational.ONE) }, copy.low);
        }
      } else for (const [answer, why] of variants(value)) add(answer, why);
    }
    return { ...step, options: options.length === 3 ? rng.shuffle(options) : [] };
  });
}

// Check the independent example only. This never submits a response to the learner.
export function examplePractice(example: Item) {
  const steps = guidedSteps(example);
  if (example.kind === 'matrix_or_undefined' || example.kind === 'dims_or_undefined') {
    const error = example.kind === 'matrix_or_undefined' ? copy.checkAdd : copy.checkProduct;
    const defined = example.correct.kind !== 'undefined';
    const options: Option[] = [
      { latex: '', text: copy.defined, error: defined ? undefined : error },
      { latex: '', text: copy.undefined, error: defined ? error : undefined },
    ];
    return { steps, index: 0, prompt: copy.definedQuestion, options };
  }
  const index = steps.findLastIndex((s) => s.options.length > 0);
  const step = steps[index];
  return {
    steps,
    index,
    prompt: step?.focus ? step.text : step?.why,
    options: step?.options ?? [],
  };
}
