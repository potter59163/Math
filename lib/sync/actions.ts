import { restoreAnswer, type StoredAnswer } from '@/lib/core/answerJson';
import { guidedSteps } from '@/lib/topics/guided';
import { sameRef, rebuildItem } from '@/lib/director/items';
import {
  closeHelped,
  beginSession,
  practiceSkill,
  requestHelp,
  submitAttempt,
} from '@/lib/director/rules';
import { dropOtherTopics, finishScene, finishTurn, noteWorkedView } from '@/lib/director/turn';
import type { Condition, NextTurn, Profile, SceneRequest } from '@/lib/director/types';
import { advanceHint } from '@/lib/learner/profile';
import { isRegisteredTopic } from '@/lib/topics';
import type { AttemptEvent, AttemptOutcome, HintLevel, ThemeId } from '@/lib/learner/types';
import type { ItemRef } from '@/lib/core/types';
import type { ScenePurpose, SkillId, TemplateId, TopicId } from '@/lib/topics/types';

// Everything a student does that changes their profile, as data. The browser applies an action at once
// and the server applies the same one to its own copy, through the same pure code. So feedback never
// waits for the network, a lost connection loses nothing, and the server still does its own counting.

export interface SceneViewLog {
  template: TemplateId;
  purpose: ScenePurpose;
  beatsTotal: number;
  beatsSeen: number;
  replays: number;
  skipped: boolean;
  durationMs: number;
}

export type LearnerAction =
  | { type: 'start' }
  | { type: 'practice'; skill: SkillId }
  | { type: 'hint' }
  | {
      type: 'attempt';
      ref: ItemRef;
      answer: StoredAnswer;
      hintLevel: HintLevel;
      timeMs: number;
      at: number;
    }
  | { type: 'lesson_view'; ref: ItemRef }
  | { type: 'guided_step'; ref: ItemRef; step: number; pick: number | null }
  | { type: 'ask_help'; ref: ItemRef }
  /** Legacy clip-only request, replayed by older offline queues. */
  | { type: 'help'; ref: ItemRef; nth: number }
  | { type: 'finish_scene' }
  | { type: 'finish_turn' }
  | { type: 'note_worked'; request: SceneRequest }
  | { type: 'scene_view'; view: SceneViewLog }
  | { type: 'set_theme'; theme: ThemeId }
  /** The topic tab on the lessons page. Only sent when more than one topic is switched on. */
  | { type: 'set_topic'; topic: TopicId };

/**
 * "ไม่เข้าใจ" on an open item: guided steps on this item, then an easier item (SPEC §9). The lesson page
 * is not a rung, since it opened as the skill began and stays in the header. `helpCount` 2 marks guided
 * steps, as it did when the lesson was the first rung, so an item left on that rung goes on to them.
 */
export function helpStage(helpCount: number) {
  return helpCount < 2 ? 'guided' : 'helped';
}

export interface TeachingLog {
  ref: ItemRef;
  event: 'lesson_view' | 'guided_step' | 'ask_help';
  result: 'view' | 'wrong' | 'right' | 'reveal' | ReturnType<typeof helpStage>;
  step?: number;
  pick?: number | null;
}
export interface ActionResult {
  teaching?: TeachingLog;
  profile: Profile;
  /** The decision this action led to, if it led to one. */
  turn?: NextTurn;
  outcome?: AttemptOutcome;
}

/** Null when the ref or the answer cannot be rebuilt, which only an old or a forged action can cause. */
export function attemptEvent(
  action: Extract<LearnerAction, { type: 'attempt' }>,
  profile?: Profile,
): AttemptEvent | null {
  const item = rebuildItem(action.ref);
  if (!item) return null;
  try {
    return {
      item,
      answer: restoreAnswer(action.answer),
      hintLevel:
        profile?.current &&
        sameRef(profile.current.ref, action.ref) &&
        profile.current.helpCount === 2
          ? (Math.max(profile.current.hintLevel, action.hintLevel, 2) as HintLevel)
          : action.hintLevel,
      timeMs: action.timeMs,
      at: action.at,
    };
  } catch {
    return null;
  }
}

/** Pure. An action that makes no sense in this state changes nothing rather than throwing. */
export function applyAction(
  profile: Profile,
  action: LearnerAction,
  condition: Condition = 'adaptive',
): ActionResult {
  switch (action.type) {
    case 'start': {
      const started = beginSession(profile, condition);
      return { profile: started.profile, ...(started.turn && { turn: started.turn }) };
    }
    case 'practice':
      return practiceSkill(profile, action.skill) ?? { profile };
    case 'hint':
      return { profile: advanceHint(profile) };
    case 'attempt': {
      const event = attemptEvent(action, profile);
      return event ? submitAttempt(profile, event, condition) : { profile };
    }
    case 'lesson_view': {
      const ref = [profile.current?.ref, profile.pending?.closed?.ref].find(
        (r) => r && sameRef(r, action.ref),
      );
      return ref && rebuildItem(ref)
        ? { profile, teaching: { ref, event: action.type, result: 'view' } }
        : { profile };
    }
    case 'ask_help':
    case 'guided_step': {
      const current = profile.current;
      if (!current || profile.pending || !sameRef(current.ref, action.ref)) return { profile };
      const { ref, helpCount = 0, guidedStep = 0 } = current;
      const item = rebuildItem(ref);
      if (!item) return { profile };
      if (action.type === 'guided_step') {
        if (helpCount !== 2 || action.step !== guidedStep) return { profile };
        const line = guidedSteps(item)[guidedStep];
        const { pick } = action;
        if (!line || (pick === null ? line.options.length !== 0 : !line.options[pick]))
          return { profile };
        const result = pick === null ? 'reveal' : line.options[pick].error ? 'wrong' : 'right';
        return {
          profile:
            result === 'wrong'
              ? profile
              : { ...profile, current: { ...current, guidedStep: guidedStep + 1 } },
          teaching: { ref, event: action.type, step: guidedStep, pick, result },
        };
      }
      const teaching: TeachingLog = { ref, event: action.type, result: helpStage(helpCount) };
      if (helpCount >= 2) return { ...closeHelped(profile, item, condition), teaching };
      // Guided steps count like an L2 hint, so the answer after them is neither clean nor counted right.
      let next: Profile = { ...profile, current: { ...current, helpCount: 2 } };
      for (let i = current.hintLevel; i < 2; i++) next = advanceHint(next);
      return { profile: next, teaching };
    }
    case 'help': {
      const item = rebuildItem(action.ref);
      return (item && requestHelp(profile, item, action.nth)) ?? { profile };
    }
    case 'finish_scene':
      return { profile: finishScene(profile) };
    case 'finish_turn':
      return { profile: finishTurn(profile) };
    case 'note_worked':
      return { profile: noteWorkedView(profile, action.request) };
    case 'scene_view':
      return { profile };
    case 'set_theme':
      return { profile: { ...profile, student: { ...profile.student, theme: action.theme } } };
    case 'set_topic':
      return isRegisteredTopic(action.topic)
        ? { profile: withTopic(profile, action.topic) }
        : { profile };
  }
}

/**
 * The student's topic, and nothing left open from another one: an item on screen or a decision still
 * to play would otherwise take them straight back to the topic they just left.
 */
function withTopic(profile: Profile, topic: TopicId): Profile {
  return dropOtherTopics(
    { ...profile, student: { ...profile.student, activeTopic: topic } },
    topic,
  );
}
