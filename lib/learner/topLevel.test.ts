import { describe, expect, it, vi } from 'vitest';

// Vectors are switched on for this file only, as NEXT_PUBLIC_TOPICS=matrix,vector does in dev.
vi.hoisted(() => {
  process.env.NEXT_PUBLIC_TOPICS = 'matrix,vector';
});

import { CONFIG } from '@/lib/config';
import type { Item, Level } from '@/lib/core/types';
import { packOf } from '@/lib/topics';
import { generate } from '@/lib/topics/vector/generators';
import { nextLevel } from './difficulty';
import { meetsMastery, passLevelOf, reachedPassLevel } from './mastery';
import { applyAttempt, applyPretest, newLearnerProfile } from './profile';
import { awaitsTopCheck, hasPassed, isUnlocked, nextSkill, skillStatus } from './progress';
import type { FirstAttempt, LearnerProfile, SkillState } from './types';

// Vector skills pass only at their top level, the level of the mock midterm, so that a student who
// finishes the topic can do the school's exam (Potter, 18 Dec 2026). Matrices are unchanged.

const AT = 1_800_000_000_000;

const attempt = (level: Level, countsCorrect: boolean, clean: boolean): FirstAttempt => ({
  level,
  countsCorrect,
  clean,
  timeMs: 1000,
});
const clean = (level: Level) => attempt(level, true, true);
const wrong = (level: Level) => attempt(level, false, false);
const hinted = (level: Level) => attempt(level, true, false);

function state(attempts: FirstAttempt[], extra: Partial<SkillState> = {}): SkillState {
  return {
    pKnown: 0.99,
    level: 2,
    attempts,
    passed: false,
    wrongStreak: 0,
    stuck: false,
    lastSeen: attempts.length,
    ...extra,
  };
}

const vectorStudent = (): LearnerProfile =>
  newLearnerProfile({ id: 'VEC-1', units: [1, 2, 3, 4, 5], activeTopic: 'vector' });

const VECTOR_SKILLS = packOf('vector').skills.map(({ id }) => id);

/** Every vector skill passed with a clean answer at its top level, except the ones left out. */
function allPassedBut(profile: LearnerProfile, ...left: string[]): LearnerProfile {
  const skills = { ...profile.skills };
  for (const id of VECTOR_SKILLS) {
    if (left.includes(id)) continue;
    const top = passLevelOf(id);
    skills[id] = state([clean(1), clean(1), clean(top)], { passed: true, level: top });
  }
  return { ...profile, skills };
}

/** Passed under the old rule, at L2, before the top level was asked for. */
const passedAtL2 = (): SkillState =>
  state([clean(1), clean(1), clean(2)], { passed: true, level: 2 });

function rightAnswer(item: Item, hintLevel: 0 | 1 = 0) {
  return { item, answer: item.correct, hintLevel, timeMs: 5000, at: AT } as const;
}

type VectorSkill = Parameters<typeof generate>[0]['skill'];

const item = (skill: VectorSkill, difficulty: Level, seed = 1) =>
  generate({ skill, difficulty, seed });

describe('the level a skill passes at', () => {
  it('is L2 for a matrix skill and the top level for a vector skill', () => {
    expect(passLevelOf('det2')).toBe(2);
    expect(passLevelOf('v_dot')).toBe(3);
    expect(passLevelOf('v_scaled')).toBe(3);
    expect(passLevelOf('v_space')).toBe(2);
    expect(passLevelOf('v_volume')).toBe(2);
  });

  it('comes from the config', () => {
    const config = { ...CONFIG, mastery: { ...CONFIG.mastery, topLevelToPass: [] } };
    expect(passLevelOf('v_dot', config)).toBe(2);
  });

  it('is reached by a clean answer at that level or above, never a helped one', () => {
    expect(reachedPassLevel(state([clean(1), clean(2)]), 3)).toBe(false);
    expect(reachedPassLevel(state([hinted(3)]), 3)).toBe(false);
    expect(reachedPassLevel(state([wrong(3), clean(3)]), 3)).toBe(true);
    expect(reachedPassLevel(state([clean(2)]), 2)).toBe(true);
  });
});

describe('mastery at the top level', () => {
  it('is not met by clean answers up to L2, however many', () => {
    const attempts = [clean(1), clean(1), clean(2), clean(2), clean(2)];
    expect(meetsMastery(state(attempts), false, CONFIG, 3)).toBe(false);
    expect(meetsMastery(state([...attempts, hinted(3)]), false, CONFIG, 3)).toBe(false);
    expect(meetsMastery(state([...attempts, clean(3)]), false, CONFIG, 3)).toBe(true);
  });

  it('still lets a skill right on the pre-test pass with one clean answer, at the top level', () => {
    const fast = { pretestCorrect: true };
    expect(meetsMastery(state([clean(3)], fast), false, CONFIG, 3)).toBe(true);
    expect(meetsMastery(state([clean(2)], fast), false, CONFIG, 3)).toBe(false);
  });

  it('is unchanged at L2', () => {
    expect(meetsMastery(state([clean(1), clean(1), clean(2)]), false)).toBe(true);
  });
});

describe('the level below the pass level', () => {
  it('goes up as soon as P(L) ≥ 0.95 after a right answer at this level', () => {
    expect(nextLevel(2, [clean(1), clean(1), wrong(2), clean(2)], 0.99, 3, CONFIG, 3)).toBe(3);
  });

  it('does not go up on a right answer to an easier item', () => {
    expect(nextLevel(2, [clean(2), clean(1)], 0.99, 3, CONFIG, 3)).toBe(2);
  });

  it('stays as it was for a skill that passes at L2', () => {
    expect(nextLevel(2, [clean(1), clean(1), wrong(2), clean(2)], 0.99, 3)).toBe(2);
  });
});

describe('a vector skill', () => {
  it('does not pass on L1 and L2 alone, then passes on its first clean L3 answer', () => {
    let profile = vectorStudent();
    for (const [level, seed] of [
      [1, 1],
      [1, 2],
      [2, 3],
      [2, 4],
    ] as const) {
      const result = applyAttempt(profile, rightAnswer(item('v_dot', level, seed)));
      profile = result.profile;
      expect(result.outcome.skillPassed).toBeNull();
    }
    expect(hasPassed(profile, 'v_dot')).toBe(false);
    expect(profile.skills.v_dot?.level).toBe(3);

    const helped = applyAttempt(profile, rightAnswer(item('v_dot', 3, 5), 1));
    expect(helped.outcome.skillPassed).toBeNull();

    const passed = applyAttempt(helped.profile, rightAnswer(item('v_dot', 3, 6)));
    expect(passed.outcome.skillPassed).toBe('v_dot');
    expect(hasPassed(passed.profile, 'v_dot')).toBe(true);
  });

  it('starts its pre-test check at the level it passes at', () => {
    const correct = { outcome: 'correct' } as const;
    const profile = applyPretest(
      vectorStudent(),
      { v_dot: correct, v_space: correct, det2: correct },
      { at: AT },
    );
    expect(profile.skills.v_dot?.level).toBe(3);
    expect(profile.skills.v_space?.level).toBe(2);
    expect(profile.skills.det2?.level).toBe(2);
  });

  it('known on the pre-test passes on one clean answer at the top level', () => {
    const known = applyPretest(vectorStudent(), { v_dot: { outcome: 'correct' } }, { at: AT });
    const result = applyAttempt(known, rightAnswer(item('v_dot', 3, 7)));
    expect(result.outcome.skillPassed).toBe('v_dot');
  });
});

describe('a vector skill passed at L2 before the top level was asked for', () => {
  const legacy = (): LearnerProfile => {
    const profile = vectorStudent();
    return { ...profile, skills: { ...profile.skills, v_quantity: passedAtL2() } };
  };

  it('waits for a check at the top level and is not passed until then', () => {
    const profile = legacy();
    expect(awaitsTopCheck(profile, 'v_quantity')).toBe(true);
    expect(hasPassed(profile, 'v_quantity')).toBe(false);
    expect(skillStatus(profile, 'v_quantity')).not.toBe('passed');
  });

  it('keeps open what it opened', () => {
    expect(isUnlocked(legacy(), 'v_geom')).toBe(true);
  });

  it('comes after everything still to learn', () => {
    expect(nextSkill(legacy(), 'vector')).toBe('v_geom');
    expect(nextSkill(allPassedBut(legacy(), 'v_quantity'), 'vector')).toBe('v_quantity');
  });

  it('passes on one clean answer at the top level, with the stamp', () => {
    const result = applyAttempt(legacy(), rightAnswer(item('v_quantity', 3)));
    expect(result.outcome.skillPassed).toBe('v_quantity');
    expect(hasPassed(result.profile, 'v_quantity')).toBe(true);
    expect(awaitsTopCheck(result.profile, 'v_quantity')).toBe(false);
  });

  it('stays a check after an answer at L2, and nothing locks', () => {
    const result = applyAttempt(legacy(), rightAnswer(item('v_quantity', 2)));
    expect(result.outcome.skillPassed).toBeNull();
    expect(awaitsTopCheck(result.profile, 'v_quantity')).toBe(true);
    expect(isUnlocked(result.profile, 'v_geom')).toBe(true);
  });

  it('leaves a matrix skill passed at L2 as it was', () => {
    const profile = newLearnerProfile({ id: 'MAT-1', units: [1, 2, 3, 4, 5] });
    const passed = { ...profile, skills: { det2: passedAtL2() } };
    expect(awaitsTopCheck(passed, 'det2')).toBe(false);
    expect(hasPassed(passed, 'det2')).toBe(true);
  });
});
