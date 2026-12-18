import { CONFIG } from '@/lib/config';
import {
  activeTopicOf,
  DEFAULT_TOPIC,
  packOf,
  packOfSkill,
  packOfUnit,
  skillOf,
} from '@/lib/topics';
import type { SkillId, TopicId } from '@/lib/topics/types';
import { passLevelOf, reachedPassLevel } from './mastery';
import type { LearnerConfig, LearnerProfile, UnitId } from './types';

/** Every matrix unit, which is what `student.units` holds for a new student. */
export const ALL_UNITS: readonly UnitId[] = packOf(DEFAULT_TOPIC).units.map(({ id }) => id);

export type SkillStatus = 'passed' | 'current' | 'open' | 'locked';

export interface UnitOnMap {
  unit: UnitId;
  passed: boolean;
  skills: { id: SkillId; status: SkillStatus }[];
}

type Progress = Pick<LearnerProfile, 'student' | 'skills'>;

/** Each topic's units are open or not by its own pack: stored `student.units` means matrix units. */
export const inOpenUnit = (profile: Pick<LearnerProfile, 'student'>, id: SkillId): boolean =>
  packOfSkill(id).openUnits(profile.student).includes(skillOf(id).unit);

/**
 * Passed before its topic asked for the top level (Potter, 18 Dec 2026): it keeps open what it opened,
 * and คิว brings it back for an item at its top level once nothing else is left to learn. One clean
 * answer there passes it again.
 */
export function awaitsTopCheck(
  profile: Pick<LearnerProfile, 'skills'>,
  id: SkillId,
  config: LearnerConfig = CONFIG,
): boolean {
  const state = profile.skills[id];
  return (
    state?.passed === true &&
    config.mastery.topLevelToPass.includes(packOfSkill(id).id) &&
    !reachedPassLevel(state, passLevelOf(id, config))
  );
}

export const hasPassed = (
  profile: Pick<LearnerProfile, 'skills'>,
  id: SkillId,
  config: LearnerConfig = CONFIG,
): boolean => profile.skills[id]?.passed === true && !awaitsTopCheck(profile, id, config);

/**
 * Items answered in one topic. Every topic adds to the one `itemsDone`, so a student who has only done
 * matrices has done nothing in vectors yet, which is what the lessons page must say on that tab.
 */
export function itemsDoneIn(profile: Pick<LearnerProfile, 'skills'>, topic: TopicId): number {
  return packOf(topic).skills.reduce(
    (sum, { id }) => sum + (profile.skills[id]?.attempts.length ?? 0),
    0,
  );
}

/**
 * A skill the pre-test found known, still waiting for its one-item check (SPEC §7.1). It opens what
 * follows it, and คิว comes to it once nothing is left to learn (Potter, 25 Nov 2026). A wrong answer
 * on it makes it a skill to learn like any other.
 */
export function awaitsCheck(profile: Pick<LearnerProfile, 'skills'>, id: SkillId): boolean {
  const state = profile.skills[id];
  return (
    state?.pretestCorrect === true &&
    !state.passed &&
    state.attempts.every(({ countsCorrect }) => countsCorrect)
  );
}

/**
 * A prereq in a closed unit counts as passed (SPEC §3), and so does one the pre-test found known, whose
 * check need not come first and whose wrong check does not lock again what it opened (SPEC §7.1). The
 * latch counts, not `hasPassed`, so a skill waiting for its top-level check locks nothing again.
 * Prereqs never leave their own topic.
 */
export function isUnlocked(profile: Progress, id: SkillId): boolean {
  return skillOf(id).prereq.every(
    (prereq) =>
      !inOpenUnit(profile, prereq) ||
      profile.skills[prereq]?.passed === true ||
      profile.skills[prereq]?.pretestCorrect === true,
  );
}

/**
 * The skill คิว leads to next in a topic, by default the one the student is learning: the first in
 * teaching order still to learn, and once there is none, the first waiting for its check, from the
 * pre-test or at the top level. A pack lists prereqs first, and a known or once-passed prereq opens
 * what follows it, so any of them is always unlocked.
 */
export function nextSkill(
  profile: Progress,
  topic: TopicId = activeTopicOf(profile.student),
): SkillId | null {
  const left = packOf(topic).skills.filter(
    ({ id }) => inOpenUnit(profile, id) && !hasPassed(profile, id),
  );
  const toLearn = left.find(({ id }) => !awaitsCheck(profile, id) && !awaitsTopCheck(profile, id));
  return (toLearn ?? left[0])?.id ?? null;
}

export function skillStatus(profile: Progress, id: SkillId): SkillStatus {
  if (hasPassed(profile, id)) return 'passed';
  if (nextSkill(profile, packOfSkill(id).id) === id) return 'current';
  return isUnlocked(profile, id) ? 'open' : 'locked';
}

export function isUnitPassed(profile: Progress, unit: UnitId): boolean {
  return packOfUnit(unit)
    .skills.filter((skill) => skill.unit === unit)
    .every(({ id }) => hasPassed(profile, id));
}

/** One topic's open units in order, each with its skills, for the map and the summary. */
export function mapOf(
  profile: Progress,
  topic: TopicId = activeTopicOf(profile.student),
): UnitOnMap[] {
  const pack = packOf(topic);
  return [...pack.openUnits(profile.student)]
    .sort((a, b) => a - b)
    .map((unit) => ({
      unit,
      passed: isUnitPassed(profile, unit),
      skills: pack.skills
        .filter((skill) => skill.unit === unit)
        .map(({ id }) => ({ id, status: skillStatus(profile, id) })),
    }));
}
