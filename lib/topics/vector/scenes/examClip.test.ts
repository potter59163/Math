import { describe, expect, it } from 'vitest';
import { th } from '@/lib/content/th';
import { VOICE_TAIL_MS, type VoiceTake } from '@/lib/topics/matrix/scenes/voice';
import { estimate } from '@/lib/topics/matrix/scenes/voice.record';
import { EXAM_SETS, examItems } from '../exam';
import { workedSteps } from '../worked';
import {
  EXAM_BEAT_MAX_MS,
  EXAM_LINE_MAX_S,
  EXAM_MOMENT_MS,
  EXAM_STEP_MS,
  examBeats,
  examTake,
  examWorkedScene,
  isExamTake,
  resultOf,
  splitWorking,
  walkScene,
} from './examClip';
import { VECTOR_TAKES, VECTOR_VOICE, estimatedMs, type VoiceId } from './voice';
import vectorRecorded from './voice.json';

const voice = th.voice as unknown as Record<string, Record<string, string>>;

// `estimate` counts characters, the pauses between lines included. eleven_v4 bills about 0.4 credit a
// character (v_x2_18's first take: 149 credits for 373 characters, 19 Dec 2026).
/** Every take: what one recording costs, a take whose steps play animations being the longest. */
const TAKE_CREDITS = 700;
/** All eighty takes: about 12,000 credits, well within the 30,000 Potter has, with room to redo some. */
const EXAM_CREDITS = 30000;

describe.each(EXAM_SETS)('the narration of exam set %s', (set) => {
  const items = examItems(set);

  it('has one take for each item, with a line for each beat of its walkthrough, in order', () => {
    items.forEach((item, index) => {
      const take = examTake(set, index + 1);
      const lines = voice[take];
      expect(lines, take).toBeDefined();
      expect(Object.keys(lines), take).toEqual(examBeats(item));
    });
  });

  it('says only Thai words: no digit, no Latin letter, nothing empty', () => {
    items.forEach((_, index) => {
      const take = examTake(set, index + 1);
      for (const [line, text] of Object.entries(voice[take] ?? {})) {
        expect(text.trim(), `${take}.${line}`).not.toBe('');
        expect(text, `${take}.${line}`).not.toMatch(/[0-9๐-๙A-Za-z]/);
        expect(text, `${take}.${line}`).not.toMatch(/vector|เว็กเตอร์|เวคเตอร์|\[|\]/i);
      }
    });
  });

  it('says each line within the longest beat a step may have', () => {
    items.forEach((_, index) => {
      const take = examTake(set, index + 1);
      for (const line of Object.keys(voice[take] ?? {})) {
        const id = `${take}.${line}` as VoiceId;
        expect(estimatedMs(id) + VOICE_TAIL_MS, id).toBeLessThanOrEqual(EXAM_BEAT_MAX_MS);
      }
    });
  });

  it('keeps every take within what one recording should cost', () => {
    items.forEach((_, index) => {
      const take = examTake(set, index + 1) as VoiceTake;
      if (!voice[take]) return;
      expect(estimate({ ...VECTOR_VOICE, takes: [take] }).total, take).toBeLessThanOrEqual(
        TAKE_CREDITS,
      );
    });
  });

  it('plays each step on its own, a beat per moment of its animation, each with its own line', () => {
    items.forEach((item, index) => {
      const spec = examWorkedScene(set, index + 1, item);
      const steps = workedSteps(item);
      expect(spec.params.segments).toHaveLength(steps.length);
      expect(spec.beats).toEqual(spec.params.segments.flatMap((segment) => segment.beats));
      for (const [n, segment] of spec.params.segments.entries()) {
        // Only a step tagged for an animation plays one, and only when the lesson picture fits it.
        expect(Boolean(segment.scene), `${set}/${index + 1} s${n + 1}`).toBe(
          Boolean(steps[n].visual && walkScene(steps[n].visual)),
        );
        expect(segment.parts.length).toBeGreaterThan(0);
        for (const beat of segment.beats) {
          expect(beat.startsWith(`s${n + 1}`)).toBe(true);
          expect(spec.voice[beat]).toBe(`${examTake(set, index + 1)}.${beat}`);
          const least = segment.scene ? EXAM_MOMENT_MS : EXAM_STEP_MS;
          expect(spec.beatMs[beat]).toBeGreaterThanOrEqual(least);
          expect(spec.beatMs[beat]).toBeLessThanOrEqual(EXAM_BEAT_MAX_MS);
        }
      }
    });
  });

  it('writes each step in pieces that join back into the whole working', () => {
    items.forEach((item) => {
      for (const step of workedSteps(item)) {
        const { parts, rows } = splitWorking(step.latex);
        const squash = (text: string) => text.replace(/\s+|\\;|\\\\/g, '');
        if (rows) {
          expect(squash(`\\begin{gathered}${parts.join('')}\\end{gathered}`)).toBe(
            squash(step.latex),
          );
        } else {
          expect(squash(parts.join(''))).toBe(squash(step.latex));
        }
      }
    });
  });
});

describe('splitWorking and resultOf', () => {
  it('cuts at each top-level = and ⇒ but nothing inside braces', () => {
    expect(splitWorking('\\vec{AB} = (-2, -1, 3)').parts).toEqual(['\\vec{AB}', '= (-2, -1, 3)']);
    expect(splitWorking('|u| = \\sqrt{1 + 4} = \\sqrt{5}').parts).toEqual([
      '|u|',
      '= \\sqrt{1 + 4}',
      '= \\sqrt{5}',
    ]);
    expect(splitWorking('\\frac{a = b}{2}').parts).toEqual(['\\frac{a = b}{2}']);
    expect(splitWorking('\\left( x = 1 \\right) = 2').parts).toEqual([
      '\\left( x = 1 \\right)',
      '= 2',
    ]);
  });

  it('keeps a step that gives two results as two', () => {
    const { parts } = splitWorking('a = 1 + 2 = 3,\\; b = 4');
    expect(parts).toEqual(['a', '= 1 + 2', '= 3,\\;', 'b', '= 4']);
    expect(resultOf(parts)).toBe('a = 3,\\; b = 4');
  });

  it('names what a step found with the value it came to', () => {
    expect(resultOf(['|u|', '= \\sqrt{1 + 4}', '= \\sqrt{5}'])).toBe('|u| = \\sqrt{5}');
    expect(resultOf(['x = 2', '\\;\\Rightarrow\\; y = 3'])).toBe('y = 3');
    expect(resultOf(['a = 1', '\\Rightarrow\\; u \\times v = (0, 1, 2)'])).toBe(
      'u \\times v = (0, 1, 2)',
    );
    expect(resultOf(['\\vec{AB}'])).toBeUndefined();
  });

  it('cuts a block into its rows', () => {
    const { parts, rows } = splitWorking('\\begin{gathered}a = 1 \\\\ b = 2\\end{gathered}');
    expect(rows).toBe(true);
    expect(parts).toEqual(['a = 1', 'b = 2']);
  });
});

describe('the exam narration as a whole', () => {
  const takes = VECTOR_TAKES.filter(isExamTake);

  it('has a take for every item of every set and no other', () => {
    expect([...takes].sort()).toEqual(
      EXAM_SETS.flatMap((set) => examItems(set).map((_, index) => examTake(set, index + 1))).sort(),
    );
  });

  it('comes to no more credits than Potter set aside for it', () => {
    expect(estimate({ ...VECTOR_VOICE, takes }).total).toBeLessThanOrEqual(EXAM_CREDITS);
  });

  it('has every recorded line short enough for its beat to hold it and the tail', () => {
    expect(EXAM_LINE_MAX_S * 1000 + VOICE_TAIL_MS).toBe(EXAM_BEAT_MAX_MS);
    for (const [id, { ms }] of Object.entries(vectorRecorded.lines)) {
      if (isExamTake(id.split('.')[0]))
        expect(ms + VOICE_TAIL_MS, id).toBeLessThanOrEqual(EXAM_BEAT_MAX_MS);
    }
  });

  // Each take says the numbers of one item. If a worked step changes, this snapshot changes with it:
  // rewrite that item's take in lib/content/th.exam.voice.<set>.ts before updating the snapshot.
  it('was written for these very steps', () => {
    const steps = Object.fromEntries(
      EXAM_SETS.map((set) => [
        set,
        examItems(set).map((item) => workedSteps(item).map(({ latex }) => latex)),
      ]),
    );
    expect(steps).toMatchSnapshot();
  });
});
