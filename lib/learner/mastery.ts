import { CONFIG } from '@/lib/config';
import type { Level } from '@/lib/core/types';
import { packOfSkill, skillOf } from '@/lib/topics';
import type { SkillId } from '@/lib/topics/types';
import type { LearnerConfig, SkillState } from './types';

/**
 * The level a skill passes at (SPEC §7.1): L2, or the skill's top level in a topic of
 * `mastery.topLevelToPass`, where finishing means being able to do the school's exam.
 */
export function passLevelOf(skill: SkillId, config: LearnerConfig = CONFIG): Level {
  const { minLevelToPass, topLevelToPass } = config.mastery;
  const top = topLevelToPass.includes(packOfSkill(skill).id) ? skillOf(skill).maxLevel : 1;
  return Math.max(minLevelToPass, top) as Level;
}

/** A clean answer, right the first time with no hint, at this level or above. */
export function reachedPassLevel(state: Pick<SkillState, 'attempts'>, passLevel: Level): boolean {
  return state.attempts.some((attempt) => attempt.clean && attempt.level >= passLevel);
}

/**
 * Conditions 1–4 of Mastered (SPEC §7.1). The latch lives in `SkillState.passed`, so this asks only
 * about now. A skill right on the pre-test needs one clean answer until the first wrong one, and after
 * that goes "by the normal rules", as SPEC §7.1 puts it.
 */
export function meetsMastery(
  state: SkillState,
  hasOpenMisconception: boolean,
  config: LearnerConfig = CONFIG,
  passLevel: Level = config.mastery.minLevelToPass as Level,
): boolean {
  if (hasOpenMisconception || state.pKnown < config.mastery.pKnown) return false;

  const clean = state.attempts.filter((attempt) => attempt.clean);
  const fast = state.pretestCorrect && state.attempts.every((attempt) => attempt.countsCorrect);
  const needed = fast
    ? config.mastery.minFirstTryCorrectIfPretestCorrect
    : config.mastery.minFirstTryCorrect;
  return clean.length >= needed && reachedPassLevel(state, passLevel);
}
