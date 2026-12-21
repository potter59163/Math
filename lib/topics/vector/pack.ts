import { thVector } from '@/lib/content/th.vector';
import { thVectorHard } from '@/lib/content/th.vector.hard';
import { fillTokens } from '@/lib/core/tokens';
import type { Item, ItemRef } from '@/lib/core/types';
import type { TopicPack, WorkedLine } from '@/lib/topics/types';
import {
  assessmentForm,
  formFor,
  markAssessment,
  pretestResults,
  scoreOf,
  type FormId as AssessmentFormId,
  type MarkedResponse as VectorMarked,
} from './assessment';
import { figureKey } from './format';
import { normSq, equals } from './ops';
import { askedValue, exprValue, termValue, quantityKey, QUANTITY_KIND } from './solve';
import { linearLatex } from './school/form';
import { num, surd, surdTuple } from './latex';
import { choiceLatex, promptTemplate, workedLine } from './display';
import {
  EXAM_BLUEPRINT,
  EXAM_MINUTES,
  EXAM_SETS,
  examItems,
  isExamSet,
  markExam,
  type ExamSet,
} from './exam';
import { generate, VECTOR_GENERATOR_VERSION } from './generators';
import { rebuildVector } from './hard/generate';
import { attemptContext, EXAMPLES, FOCUS_RULE, sceneWord, skillWord, TOPIC_WORD } from './llm';
import { CATALOG, catalogEntry, probeLevel, probeLevels, variantsOf } from './misconceptions';
import { lessonExample, vectorScenes } from './scenes';
import { examWorkedScene } from './scenes/examClip';
import { levelsOf, SKILLS, skillById, UNITS, type SkillId } from './skills';
import { resolveVectorTokens } from './tokens';
import type { MisconceptionId, VectorItem, VectorItemRef } from './types';
import { recordedLine } from '@/lib/topics/matrix/scenes/voice';
import { voicesOf } from './scenes/workedSolution';
import { hintStep, workedSteps, type Step } from './worked';

// Vectors as the rest of the app sees them (docs/VECTORS.md §6). Only an adapter: every rule, number and
// line of copy is the engine's own, in lib/topics/vector and lib/content/th.vector.ts.

/** Items reach a pack only from its own generators, through `packOf(ref.topic)`. */
function asVector(item: Item): VectorItem {
  if (item.ref.topic !== 'vector') throw new Error(`vector pack: got a ${item.ref.topic} item`);
  return item as VectorItem;
}

// Mock-exam-only steps have their own hint and never appear in guided practice.
const teachingReasons: Partial<Record<Step['labelKey'], string>> = thVector.why;

const lineOf = (step: Step): WorkedLine => workedLine(step);

const isVectorUnit = (unit: number): boolean => (UNITS as readonly number[]).includes(unit);

function asExamSet(set: string): ExamSet {
  if (!isExamSet(set)) throw new Error(`vector pack: no exam set ${set}`);
  return set;
}

export const vectorPack: TopicPack = {
  id: 'vector',
  titleTh: thVector.topic.title,
  noteTh: thVector.topic.note,
  units: UNITS.map((id) => ({ id, label: thVector.unitBadges[id], titleTh: thVector.units[id] })),
  // Stored `student.units` are matrix units, so a student who has none of these has them all open.
  openUnits: (student) => {
    const own = student.units.filter(isVectorUnit);
    return own.length > 0 ? own : UNITS;
  },

  skills: SKILLS,
  skillById: (id) => skillById(id as SkillId),
  levelsOf: (id) => levelsOf(id as SkillId),

  generatorVersion: VECTOR_GENERATOR_VERSION,
  generate: ({ skill, difficulty, seed, target, targetVariant }) =>
    generate({
      skill: skill as SkillId,
      difficulty,
      seed,
      target: target as MisconceptionId | undefined,
      targetVariant,
    }),
  regenerate: (ref: ItemRef) => rebuildVector(ref as VectorItemRef),

  catalog: CATALOG,
  catalogEntry: (id) => catalogEntry(id as MisconceptionId),
  probeLevel: (skill, id, level, variant) =>
    probeLevel(skill as SkillId, id as MisconceptionId, level, variant),
  probeLevels: (skill, id, variant) =>
    probeLevels(skill as SkillId, id as MisconceptionId, variant),
  variantsOf: (id) => variantsOf(id as MisconceptionId),

  lesson: (id, example) => {
    const lesson = thVector.lessons[id as SkillId];
    if (id === 'v_bearing' && example && asVector(example).data.form === 'resultant_perp')
      return { ...lesson, ...thVector.perpendicularResultant };
    return lesson;
  },
  lessonExample: (item) => lessonExample(asVector(item)),
  guidedChoices(item) {
    const { data } = asVector(item);
    const why = thVector.guide;
    if (data.form === 'quantity_kind') {
      return data.options.map((q) => {
        const kind = QUANTITY_KIND[q];
        return {
          latex: '',
          text: thVector.choices[quantityKey(q)],
          error: kind === data.ask ? undefined : why[kind],
        };
      });
    }
    if (data.form !== 'figure_expr' && data.form !== 'figure_equal') return [];
    const goal =
      data.form === 'figure_equal' ? askedValue(data) : exprValue(data.figure, data.expr);
    return data.options.map((option) => {
      const value = termValue(data.figure, option);
      return {
        latex: choiceLatex(figureKey(option))!,
        error: equals(value, goal)
          ? undefined
          : !normSq(value).equals(normSq(goal))
            ? why.length
            : why.direction,
      };
    });
  },
  stepLatex: (item, answer) => {
    switch (answer.kind) {
      case 'scalar':
        return num(answer.value);
      case 'surd':
        return surd(answer.value);
      case 'vector':
        return item.ref.skill === 'v_express' && answer.value.every((x) => x.isRational())
          ? linearLatex(
              answer.value.map((x) => x.toRational()),
              ['u', 'v', 'w'],
            )
          : surdTuple(answer.value);
      default:
        return null;
    }
  },
  teachingSteps: (item) => {
    const source = asVector(item);
    const steps = workedSteps(source);
    const lines = voicesOf(
      steps.map((step) => [step]),
      source.data.form,
    );
    return steps.map((step, i) => ({
      voice: recordedLine(lines[i])?.src,
      ...lineOf(step),
      value: step.value,
      focus: step.cells?.length === 1,
      why: teachingReasons[step.labelKey] ?? thVectorHard.hintL1,
    }));
  },
  workedSteps: (item) => workedSteps(asVector(item)).map(lineOf),
  hints: {
    l1: (item) => {
      const { form } = asVector(item).data;
      return form === 'hard' ? thVectorHard.hintL1 : thVector.hintL1[form];
    },
    firstStep: (item) => lineOf(workedSteps(asVector(item))[0]).text,
    step: (item) => lineOf(hintStep(asVector(item))),
  },

  scenes: vectorScenes,

  tokens: (item, answer, options) => resolveVectorTokens(asVector(item), answer, options),

  llm: {
    topicWord: TOPIC_WORD,
    focusRule: FOCUS_RULE,
    examples: EXAMPLES,
    skillWord: (id) => skillWord(id as SkillId),
    sceneWord,
    attemptContext,
  },

  copy: {
    prompt: (item) => {
      const { key, params } = asVector(item).prompt;
      return fillTokens(promptTemplate(key), params);
    },
    choiceLabel: (labelKey) => thVector.choices[labelKey as keyof typeof thVector.choices],
    misconceptionShort: (id) => thVector.misconceptionShort[id as MisconceptionId],
    misconceptionHint: (id) => thVector.hints[id as MisconceptionId],
    // No misconception has named variants yet, so every variant reads the same.
    misconceptionFeedback: (id) =>
      fillTokens(thVector.feedback.misconception, {
        name: thVector.misconceptionNames[id as MisconceptionId],
        hint: thVector.hints[id as MisconceptionId],
      }),
    slip: ([i]) => fillTokens(thVector.feedback.slip, { i: String(i) }),
  },

  // In the pack, not in the app: lib/sync/assessment.ts wires in the matrix test only (VECTORS §6.1).
  assessment: {
    forms: ['A', 'B'],
    formFor,
    items: (form) => assessmentForm(form as AssessmentFormId),
    mark: (form, answers) => markAssessment(form as AssessmentFormId, answers),
    score: (marked) => scoreOf(marked as readonly VectorMarked[]),
    pretestResults: (marked) => pretestResults(marked as readonly VectorMarked[]),
  },

  exam: {
    sets: EXAM_SETS,
    itemsPerSet: EXAM_BLUEPRINT.length,
    minutes: EXAM_MINUTES,
    items: (set) => examItems(asExamSet(set)),
    mark: (set, answers) => markExam(asExamSet(set), answers),
    workedClip: (set, itemNo, item, studentAnswer) =>
      examWorkedScene(asExamSet(set), itemNo, asVector(item), studentAnswer),
  },
};
