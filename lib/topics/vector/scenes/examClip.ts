import { fillTokens } from '@/lib/core/tokens';
import type { Answer } from '@/lib/core/types';
import type { SceneSpecOf, WorkedBeat, WorkedSceneStep } from '@/lib/topics/matrix/scenes/types';
import { VOICE_TAIL_MS } from '@/lib/topics/matrix/scenes/voice';
import { hasDrawing, workedTemplate } from '../display';
import type { ExamSet } from '../exam';
import type { VectorItem } from '../types';
import { workedSteps } from '../worked';
import { lineMs, type VoiceId } from './voice';

// The clip behind "ดูวิธีทำ" of a mock-midterm item: the shared worked_solution template, one beat for
// every step of the worked solution, each read from a take written for that item alone (lib/content/
// th.exam.voice.*.ts), so the voice says the item's own numbers as a teacher would on the board.
// The exam is fixed (every set is built from fixed seeds), so each take matches one item for good;
// examClip.test.ts fails if a step is added or the numbers move without the take being rewritten.

/** A beat with no recording yet stays long enough to read its step. */
export const EXAM_STEP_MS = 3000;

/** The longest one step may be talked about: a 3 × 3 cross product, line by line. */
export const EXAM_BEAT_MAX_MS = 14000;

/** Exam takes are named for their set and item, v_x2_07, and are vector takes (VECTORS §5). */
export const EXAM_TAKE = /^v_x[1-4]_\d{2}$/;

export const isExamTake = (take: string): boolean => EXAM_TAKE.test(take);

export function examTake(set: ExamSet, itemNo: number): string {
  return `v_x${set}_${String(itemNo).padStart(2, '0')}`;
}

/** The line of step n (from 1) of an item's take. */
export function examLine(set: ExamSet, itemNo: number, step: number): VoiceId {
  return `${examTake(set, itemNo)}.s${step}` as VoiceId;
}

/** The worked solution of exam item `itemNo` of `set`, one beat a step, in that item's own voice. */
export function examWorkedScene(
  set: ExamSet,
  itemNo: number,
  item: Pick<VectorItem, 'data' | 'correct'>,
  studentAnswer?: Answer,
): SceneSpecOf<'worked_solution'> {
  const all = workedSteps(item);
  const beats = all.map((_, index): WorkedBeat => `step_${index + 1}`);
  const steps: WorkedSceneStep[] = all.map((step, index) => ({
    text: fillTokens(workedTemplate(step.labelKey), step.params),
    latex: step.latex,
    beat: beats[index],
  }));
  const voice = Object.fromEntries(
    beats.map((beat, index) => [beat, examLine(set, itemNo, index + 1)]),
  ) as Partial<Record<WorkedBeat, VoiceId>>;
  const beatMs = Object.fromEntries(
    beats.map((beat, index) => {
      const spoken = lineMs(examLine(set, itemNo, index + 1)) + VOICE_TAIL_MS;
      return [beat, Math.max(EXAM_STEP_MS, Math.min(spoken, EXAM_BEAT_MAX_MS))];
    }),
  ) as Partial<Record<WorkedBeat, number>>;
  return {
    template: 'worked_solution',
    params: {
      steps,
      ...(hasDrawing(item.data) && { givens: { topic: 'vector', data: item.data } }),
    },
    beats,
    captions: {},
    beatMs,
    voice,
    ...(studentAnswer && { compare: { studentAnswer } }),
    purpose: 'reveal',
  };
}
