import { describe, expect, it } from 'vitest';
import { th } from '@/lib/content/th';
import { VOICE_TAIL_MS, type VoiceTake } from '@/lib/topics/matrix/scenes/voice';
import { estimate } from '@/lib/topics/matrix/scenes/voice.record';
import { EXAM_SETS, examItems } from '../exam';
import { workedSteps } from '../worked';
import { EXAM_BEAT_MAX_MS, EXAM_STEP_MS, examTake, examWorkedScene, isExamTake } from './examClip';
import { VECTOR_TAKES, VECTOR_VOICE, estimatedMs, type VoiceId } from './voice';

const voice = th.voice as unknown as Record<string, Record<string, string>>;

/** Every take: what one recording costs, the pauses between its lines included. */
const TAKE_CREDITS = 520;
/** All eighty takes, within the 30,000 credits Potter has (18 Dec 2026), with room to redo a few. */
const EXAM_CREDITS = 26000;

describe.each(EXAM_SETS)('the narration of exam set %s', (set) => {
  const items = examItems(set);

  it('has one take for each item, with one line for each step, s1, s2, … in order', () => {
    items.forEach((item, index) => {
      const take = examTake(set, index + 1);
      const lines = voice[take];
      expect(lines, take).toBeDefined();
      const steps = workedSteps(item);
      expect(Object.keys(lines), take).toEqual(steps.map((_, step) => `s${step + 1}`));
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

  it('plays one beat for each step, each with its own line', () => {
    items.forEach((item, index) => {
      const spec = examWorkedScene(set, index + 1, item);
      expect(spec.beats).toHaveLength(workedSteps(item).length);
      expect(spec.params.steps).toHaveLength(workedSteps(item).length);
      for (const [n, beat] of spec.beats.entries()) {
        expect(spec.voice[beat]).toBe(`${examTake(set, index + 1)}.s${n + 1}`);
        expect(spec.beatMs[beat]).toBeGreaterThanOrEqual(EXAM_STEP_MS);
        expect(spec.beatMs[beat]).toBeLessThanOrEqual(EXAM_BEAT_MAX_MS);
      }
    });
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
