import { packOf, registeredTopics } from '@/lib/topics';
import { describe, expect, it } from 'vitest';
import { th } from '@/lib/content/th';
import { generate } from '@/lib/topics/matrix/generators';
import { CATALOG } from '@/lib/topics/matrix/misconceptions';
import {
  latestStepsIn,
  MAX_NOTE_UNITS,
  noteFor,
  pathStepFor,
  stripKind,
  stripNote,
} from './pathStep';
import type { PathKind, PathStep, PendingTurn } from './types';

const KINDS = Object.keys(th.pathNotes) as PathKind[];
const NEEDS_NAME: PathKind[] = ['probe', 'pretest_probe', 'remediate'];
const DIGIT = /[0-9๐-๙]/;

const everyNote = KINDS.flatMap((kind) =>
  NEEDS_NAME.includes(kind) ? CATALOG.map(({ id }) => noteFor(kind, id)) : [noteFor(kind)],
);

describe('path notes (AI_DIRECTOR §3.2)', () => {
  it('has a short name of at most 16 code units for every ★ misconception', () => {
    for (const { id } of CATALOG) {
      expect(th.misconceptionShort[id].length).toBeLessThanOrEqual(16);
    }
  });

  it.each(everyNote)('stays within 40 code units with no digits: %s', (note) => {
    expect(note.length).toBeLessThanOrEqual(MAX_NOTE_UNITS);
    expect(note).not.toMatch(DIGIT);
    expect(note).not.toMatch(/[{}]/);
  });

  it('reaches the limit exactly at the longest name, so the screen check matters', () => {
    expect(noteFor('remediate', 'M03_TRANSPOSE_WRONG')).toHaveLength(MAX_NOTE_UNITS);
  });

  it('uses the wording of the table', () => {
    expect(noteFor('probe', 'M09_MULT_ELEMENTWISE')).toBe('เพิ่มข้อนี้เพราะเมื่อกี้คูณทีละช่อง');
    expect(noteFor('remediate', 'M09_MULT_ELEMENTWISE')).toBe(
      'พาดูคลิปนี้เพราะเมื่อกี้คูณทีละช่อง',
    );
    expect(noteFor('pretest_probe', 'M20_INV2_RECIPE')).toBe('ตอนแบบทดสอบขาดขั้นอินเวอร์ส');
    expect(noteFor('review')).toBe('เรื่องนี้ผ่านมาสักพัก ขอทบทวนหน่อย');
  });

  it('gives the fixed path no reason (AI_DIRECTOR §3.1)', () => {
    expect(noteFor('fixed')).toBe('');
  });
});

describe('stripNote', () => {
  const step = (kind: PathKind, note: string): PathStep => ({
    kind,
    skill: 'mult',
    level: 1,
    note,
  });
  const probe = generate({ skill: 'mult', difficulty: 1, seed: 1, target: 'M09_MULT_ELEMENTWISE' });
  const clipNote = noteFor('remediate', 'M09_MULT_ELEMENTWISE');
  const remediate = step('remediate', clipNote);
  const open = { ref: probe.ref, hintLevel: 0 as const };
  const pending = {} as PendingTurn;

  it('is empty before the first step', () => {
    expect(stripNote({ path: [] })).toBe('');
  });

  it('shows the latest note', () => {
    expect(stripNote({ path: [step('start', 'a'), step('review', 'b')] })).toBe('b');
  });

  it('says why the clip is coming while the feedback is up', () => {
    expect(stripNote({ path: [remediate], pending, current: open })).toBe(clipNote);
  });

  it('says why this item is here once the clip has played', () => {
    expect(stripNote({ path: [remediate], current: open })).toBe(
      noteFor('probe', 'M09_MULT_ELEMENTWISE'),
    );
  });

  it('goes back to the reason for the item after "ไม่เข้าใจ"', () => {
    const path = [step('review', 'b'), step('request', noteFor('request'))];
    expect(stripNote({ path })).toBe('b');
  });
});

describe('stripKind', () => {
  const step = (kind: PathKind): PathStep => ({ kind, skill: 'dim', level: 2, note: kind });
  const probe = generate({ skill: 'mult', difficulty: 1, seed: 1, target: 'M09_MULT_ELEMENTWISE' });
  const open = { ref: probe.ref, hintLevel: 0 as const };

  it('names the kind of the step whose note is shown', () => {
    expect(stripKind({ path: [] })).toBeNull();
    expect(stripKind({ path: [step('start'), step('skip_clip')] })).toBe('skip_clip');
    expect(stripKind({ path: [step('pretest_probe'), step('request')] })).toBe('pretest_probe');
  });

  it('follows the note to the probe once a compare clip has played', () => {
    expect(stripKind({ path: [step('remediate')], current: open })).toBe('probe');
    expect(
      stripKind({ path: [step('remediate')], pending: {} as PendingTurn, current: open }),
    ).toBe('remediate');
  });
});

describe('pathStepFor', () => {
  it('reports the real level of the item, which a probe can move', () => {
    const step = pathStepFor(
      {
        stepKind: 'probe',
        misconception: 'M05_SUB_REVERSED',
        next: { skill: 'addsub', level: 2, purpose: 'probe', target: 'M05_SUB_REVERSED' },
      },
      2,
    );
    expect(step).toEqual({
      kind: 'probe',
      skill: 'addsub',
      level: 2,
      note: 'เพิ่มข้อนี้เพราะเมื่อกี้ลบสลับลำดับ',
    });
  });
});

describe('latestStepsIn', () => {
  const step = (skill: string, note: string): PathStep => ({
    kind: KINDS[0],
    skill,
    level: 1,
    note,
  });
  const steps = [
    step('dim', 'a'),
    step('v_quantity', 'b'),
    step('index', 'c'),
    step('v_points', 'd'),
    step('a_skill_that_is_gone', 'e'),
    step('v_linear', 'f'),
    step('v_magnitude', 'g'),
  ];

  it('keeps the latest steps of the topic on screen, newest first', () => {
    expect(latestStepsIn(steps, 'vector', 3).map(({ note }) => note)).toEqual(['g', 'f', 'd']);
    expect(latestStepsIn(steps, 'matrix', 3).map(({ note }) => note)).toEqual(['c', 'a']);
  });

  it('shows nothing for a topic not begun, and skips a skill that no longer exists', () => {
    expect(latestStepsIn(steps.slice(0, 1), 'vector', 3)).toEqual([]);
    expect(latestStepsIn(steps, 'vector', 10).map(({ note }) => note)).toEqual([
      'g',
      'f',
      'd',
      'b',
    ]);
  });
});

it('describes each new level on one line within the strip budget', () => {
  for (const topic of registeredTopics()) {
    const pack = packOf(topic);
    for (const { id: skill } of pack.skills) {
      const notes = new Set([noteFor('level_up')]);
      for (const level of pack.levelsOf(skill)) {
        if (level === 1) continue;
        const { note } = pathStepFor(
          { stepKind: 'level_up', next: { skill, level, purpose: 'practice' } },
          level,
        );
        expect(note.length).toBeGreaterThan(0);
        expect(note.length).toBeLessThanOrEqual(MAX_NOTE_UNITS);
        expect(note).not.toMatch(DIGIT);
        expect(notes.has(note)).toBe(false);
        notes.add(note);
      }
    }
  }
});
