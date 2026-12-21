import { Surd } from '@/lib/core/surd';
import { fillTokens } from '@/lib/core/tokens';
import type { Answer } from '@/lib/core/types';
import { VOICE_TAIL_MS, voiceText } from '@/lib/topics/matrix/scenes/voice';
import { hasDrawing, workedTemplate } from '../display';
import type { ExamSet } from '../exam';
import { cross, dot, dotTerms, norm, normSq } from '../ops';
import type { VectorItem } from '../types';
import { workedSteps, type Step, type StepVisual } from '../worked';
import { factor, rationalText, squaresText, sumText } from './build';
import { crossLines, dotLine } from './crossCover';
import { rootLine } from './magnitudeBox';
import type { VectorSceneOf, WalkBeat, WalkScene, WalkSegment } from './types';
import { lineMs, type VoiceId } from './voice';

// The clip behind "ดูวิธีทำ" of a mock-midterm item (template exam_walk): one step of the worked
// solution at a time. A step's working is written a piece at a time while the voice reads it, and a
// cross product, a dot product or a length plays the lesson's own animation with the item's numbers,
// one beat per moment of it. Each beat is read from a take written for that item alone (lib/content/
// th.exam.voice.*.ts), so the voice says the item's own numbers as a teacher would on the board.
// The exam is fixed (every set is built from fixed seeds), so each take matches one item for good;
// examClip.test.ts fails if a step is added or the numbers move without the take being rewritten.

/** A step's working is on screen at least this long, and long enough to write each piece. */
export const EXAM_STEP_MS = 3000;
export const EXAM_PIECE_MS = 700;

/** One moment of an animation, while it has no recording. */
export const EXAM_MOMENT_MS = 2400;

/** The longest one beat may be talked about. */
export const EXAM_BEAT_MAX_MS = 14000;

/** The longest a recorded exam line may be, so that its beat still holds it and the tail after it. */
export const EXAM_LINE_MAX_S = (EXAM_BEAT_MAX_MS - VOICE_TAIL_MS) / 1000;

/** Exam takes are named for their set and item, v_x2_07, and are vector takes (VECTORS §5). */
export const EXAM_TAKE = /^v_x[1-4]_\d{2}$/;

export const isExamTake = (take: string): boolean => EXAM_TAKE.test(take);

export function examTake(set: ExamSet, itemNo: number): string {
  return `v_x${set}_${String(itemNo).padStart(2, '0')}`;
}

/** The line of step n (from 1) of an item's take, or of one moment of the animation it plays. */
export function examLine(set: ExamSet, itemNo: number, beat: WalkBeat | number): VoiceId {
  const line = typeof beat === 'number' ? `s${beat}` : beat;
  return `${examTake(set, itemNo)}.${line}` as VoiceId;
}

// ---- writing a step a piece at a time

/**
 * A step's working cut where a student would pause writing it: before each top-level = and ⇒, and
 * after each top-level comma between two results. Nothing inside braces, \left … \right or an
 * environment is cut. A step that is one gathered block (a cross product) is cut into its rows.
 */
export function splitWorking(latex: string): { parts: string[]; rows: boolean } {
  const gathered = /^\\begin\{gathered\}([\s\S]*)\\end\{gathered\}$/.exec(latex.trim());
  if (gathered) {
    return { parts: cutTopLevel(gathered[1], [{ text: '\\\\', keep: 'drop' }]), rows: true };
  }
  return {
    parts: cutTopLevel(latex, [
      { text: ' = ', keep: 'next' },
      { text: '\\;\\Rightarrow\\;', keep: 'next' },
      { text: ',\\;', keep: 'prev' },
    ]),
    rows: false,
  };
}

interface Cut {
  text: string;
  /** Which piece the separator stays with: the one it opens, the one it closes, or neither. */
  keep: 'next' | 'prev' | 'drop';
}

function cutTopLevel(latex: string, cuts: Cut[]): string[] {
  const parts: string[] = [];
  let depth = 0;
  let start = 0;
  let i = 0;
  const word = (at: number) => /[a-zA-Z]/.test(latex[at] ?? '');
  while (i < latex.length) {
    if (latex.startsWith('\\left', i) && !word(i + 5)) {
      depth += 1;
      i += 5;
    } else if (latex.startsWith('\\right', i) && !word(i + 6)) {
      depth -= 1;
      i += 6;
    } else if (latex.startsWith('\\begin', i) && !word(i + 6)) {
      depth += 1;
      i += 6;
    } else if (latex.startsWith('\\end', i) && !word(i + 4)) {
      depth -= 1;
      i += 4;
    } else if (latex.startsWith('\\{', i) || latex.startsWith('\\}', i)) {
      i += 2;
    } else if (latex[i] === '{') {
      depth += 1;
      i += 1;
    } else if (latex[i] === '}') {
      depth -= 1;
      i += 1;
    } else {
      const cut = depth === 0 ? cuts.find((c) => latex.startsWith(c.text, i)) : undefined;
      if (cut && i > start) {
        const end = cut.keep === 'prev' ? i + cut.text.length : i;
        parts.push(latex.slice(start, end));
        start = cut.keep === 'next' ? i : i + cut.text.length;
        i += cut.text.length;
      } else {
        i += 1;
      }
    }
  }
  parts.push(latex.slice(start));
  return parts.map((part) => part.trim()).filter(Boolean);
}

const RIGHTARROW = /^(\\;)?\\Rightarrow\\;\s*/;
const COMMA = /,\\;$/;

/**
 * What a step found, from its pieces: for each result it gives (pieces up to a top-level comma), the
 * last thing it names and the value that thing comes to, as "AB = (−2, −1, 3)" or "m = 3".
 */
export function resultOf(parts: readonly string[]): string | undefined {
  if (parts.length < 2) return undefined;
  const groups: string[][] = [[]];
  for (const part of parts) {
    groups[groups.length - 1].push(part.replace(COMMA, ''));
    if (COMMA.test(part)) groups.push([]);
  }
  const results = groups
    .filter((group) => group.length > 0)
    .map((group) => {
      const tail = group[group.length - 1];
      const head = [...group].reverse().find((part) => !part.startsWith('= ')) ?? group[0];
      const named = head.replace(RIGHTARROW, '');
      if (head === tail) return named;
      return named.length <= 60 ? `${named} ${tail}` : tail.slice(2);
    });
  return results.join(',\\; ');
}

// ---- the lesson animations, with a step's own numbers

const MOMENTS = {
  cross: ['setup', 'cover_i', 'cover_j', 'cover_k', 'result'],
  dot: ['setup', 'pair', 'multiply', 'sum'],
  norm: ['box', 'floor', 'square', 'root'],
  flatNorm: ['box', 'square', 'root'],
} as const;

/** Names the lesson pictures can write on an arrow: u, v, AB, BC. */
const PLAIN_NAME = /^[A-Za-z]{1,2}$/;

/** The lesson animation of a step, or null when its numbers or names do not fit one. */
export function walkScene(
  visual: StepVisual,
): { spec: WalkScene; moments: readonly string[] } | null {
  const base = { captions: {}, beatMs: {}, voice: {}, purpose: 'reveal' as const };
  switch (visual.kind) {
    case 'cross': {
      const { a, b, names } = visual;
      if (a.length !== 3 || b.length !== 3 || !names.every((name) => PLAIN_NAME.test(name))) {
        return null;
      }
      const result = cross(a, b);
      const spec: VectorSceneOf<'cross_cover'> = {
        ...base,
        template: 'cross_cover',
        params: {
          first: a,
          second: b,
          names,
          lines: crossLines(a, b),
          result,
          checkLines: [dotLine(result, a), dotLine(result, b)],
          flipped: cross(b, a),
        },
        beats: [...MOMENTS.cross],
      };
      return { spec, moments: MOMENTS.cross };
    }
    case 'dot': {
      const { a, b, names } = visual;
      if (a.length !== b.length || !names.every((name) => PLAIN_NAME.test(name))) return null;
      const terms = dotTerms(a, b);
      const value = dot(a, b);
      const spec: VectorSceneOf<'dot_pairs'> = {
        ...base,
        template: 'dot_pairs',
        params: {
          mode: 'pairs',
          names,
          u: a,
          v: b,
          uFilled: a,
          vFilled: b,
          products: terms.map(
            (product, i) => `${factor(a[i])} · ${factor(b[i])} = ${rationalText(product)}`,
          ),
          sumLine: `${names[0]} · ${names[1]} = ${sumText(terms)} = ${rationalText(value)}`,
          value: Surd.rational(value),
          sign: value.isZero() ? 'right' : value.sign() > 0 ? 'acute' : 'obtuse',
        },
        beats: [...MOMENTS.dot],
      };
      return { spec, moments: MOMENTS.dot };
    }
    case 'norm': {
      const { v, name } = visual;
      // A box needs every edge: a vector along an axis or with a fraction is clearer written out.
      const boxed = v.every((part) => !part.isZero() && part.isInteger());
      if (!PLAIN_NAME.test(name) || v.length < 2 || v.length > 3 || !boxed) return null;
      const moments = v.length === 3 ? MOMENTS.norm : MOMENTS.flatNorm;
      const square = normSq(v);
      const floorSquare = v[0].mul(v[0]).add(v[1].mul(v[1]));
      const spec: VectorSceneOf<'magnitude_box'> = {
        ...base,
        template: 'magnitude_box',
        params: {
          mode: 'box',
          v,
          name,
          edges: v.map((part) => part.abs()),
          ...(v.length === 3 && {
            floor: { line: `√(${squaresText(v.slice(0, 2))}) = ${rootLine(floorSquare)}` },
          }),
          squaresLine: `${squaresText(v)} = ${rationalText(square)}`,
          rootLine: rootLine(square),
          norm: norm(v),
        },
        beats: [...moments],
      };
      return { spec, moments };
    }
  }
}

// ---- the clip

function segmentOf(step: Step, n: number): WalkSegment {
  const { parts, rows } = splitWorking(step.latex);
  const text = fillTokens(workedTemplate(step.labelKey), step.params);
  const result = resultOf(parts);
  const animated = step.visual && walkScene(step.visual);
  if (!animated) return { text, parts, rows, ...(result && { result }), beats: [`s${n}`] };
  const beats = animated.moments.map((moment): WalkBeat => `s${n}_${moment}`);
  return {
    text,
    parts,
    rows,
    ...(result && { result }),
    beats,
    scene: {
      spec: animated.spec,
      at: Object.fromEntries(beats.map((beat, i) => [beat, animated.moments[i]])),
    },
  };
}

/** The beats of an item's walkthrough, in order: the line names its take must have. */
export function examBeats(item: Pick<VectorItem, 'data' | 'correct'>): WalkBeat[] {
  return workedSteps(item).flatMap((step, index) => segmentOf(step, index + 1).beats);
}

/** How long a line is expected to take, or 0 while it is not written yet. */
const spokenMs = (id: VoiceId): number => (voiceText(id) === undefined ? 0 : lineMs(id));

/** The walkthrough of exam item `itemNo` of `set`, a step at a time, in that item's own voice. */
export function examWorkedScene(
  set: ExamSet,
  itemNo: number,
  item: Pick<VectorItem, 'data' | 'correct'>,
  studentAnswer?: Answer,
): VectorSceneOf<'exam_walk'> {
  const segments = workedSteps(item).map((step, index) => segmentOf(step, index + 1));
  const beats = segments.flatMap((segment) => segment.beats);
  const voice: Partial<Record<WalkBeat, VoiceId>> = {};
  const beatMs: Partial<Record<WalkBeat, number>> = {};
  for (const segment of segments) {
    for (const beat of segment.beats) {
      const id = examLine(set, itemNo, beat);
      voice[beat] = id;
      const least = segment.scene
        ? EXAM_MOMENT_MS
        : Math.max(EXAM_STEP_MS, segment.parts.length * EXAM_PIECE_MS);
      beatMs[beat] = Math.min(Math.max(least, spokenMs(id) + VOICE_TAIL_MS), EXAM_BEAT_MAX_MS);
    }
  }
  return {
    template: 'exam_walk',
    params: {
      segments,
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
