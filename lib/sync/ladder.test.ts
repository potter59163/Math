import { it, expect } from 'vitest';
import { storeAnswer } from '@/lib/core/answerJson';
import { newProfile } from '@/lib/director/turn';
import type { Condition, Profile } from '@/lib/director/types';
import { skillStateOf } from '@/lib/learner/profile';
import { packOf } from '@/lib/topics';
import { applyAction, helpStage } from './actions';
import { guidedSteps } from '@/lib/topics/guided';

function open(skill = 'dim', difficulty: 1 | 2 | 3 = 1) {
  const profile = newProfile({ id: 'test', units: [1, 2, 3, 4, 5] });

  const item = packOf('matrix').generate({ skill, seed: 251, difficulty });
  const current = { ref: item.ref, hintLevel: 0 as const };
  return { profile: { ...profile, current } as Profile, item };
}
function press(p: Profile, condition: Condition = 'adaptive') {
  return applyAction(p, { type: 'ask_help', ref: p.current!.ref }, condition).profile;
}
it('derives the stage from the item count, including repeated requests', () => {
  expect([0, 1, 2, 3].map(helpStage)).toEqual(['lesson', 'guided', 'helped', 'helped']);
  const { profile, item } = open();
  expect(applyAction(profile, { type: 'lesson_view', ref: item.ref }).profile).toBe(profile);
  const first = press(profile);
  expect(first.current?.hintLevel).toBe(0);
  const guided = press(first);
  expect(guided.current?.hintLevel).toBe(2);
  const attempt = applyAction(guided, {
    type: 'attempt',
    ref: item.ref,
    hintLevel: 0,
    answer: storeAnswer(item.correct),
    timeMs: 1500,
    at: 1800000000000,
  });
  expect(attempt.profile.skills.dim?.attempts[0]).toMatchObject({
    countsCorrect: false,
    clean: false,
  });
  const next = press(guided);
  expect(next.current?.ref).toMatchObject({ skill: 'dim', difficulty: 1 });
  expect(next.current?.ref.seed).not.toBe(item.ref.seed);
  expect(next.itemsDone).toBe(0);
  expect(next.xp).toBe(0);
  expect(next.current?.helpCount).toBeUndefined();
  expect(applyAction(next, { type: 'ask_help', ref: item.ref }).profile).toBe(next);
});
it('checks the step and option against the regenerated item before advancing', () => {
  const { profile, item } = open('det2');
  const guided = press(press(profile));
  const opts = guidedSteps(item)[0].options;
  const choose = (pick: number, step = 0) =>
    applyAction(guided, { type: 'guided_step', ref: item.ref, step, pick });
  expect(opts).toHaveLength(3);
  expect(choose(8).teaching).toBeUndefined();
  expect(choose(0, 1).teaching).toBeUndefined();
  expect(choose(opts.findIndex((o) => !!o.error)).teaching?.result).toBe('wrong');
  expect(choose(opts.findIndex((o) => !o.error)).profile.current?.guidedStep).toBe(1);
});
it('steps down from the item level then visits the weakest prerequisite', () => {
  const { profile } = open('det_props', 3);
  profile.skills.mult = { ...skillStateOf(profile, 'mult'), pKnown: 0.01 };
  const close = (p: Profile) => press(press(press(p)));
  const lower = close(profile);
  expect(lower.current?.ref).toMatchObject({ skill: 'det_props', difficulty: 2 });
  expect(close(close(lower)).current?.ref).toMatchObject({ skill: 'mult', difficulty: 1 });
});
it('consumes the next fixed slot without recording an answer', () => {
  let { profile } = open();
  for (const difficulty of [1, 2, 2, 3]) {
    for (let i = 0; i < 3; i++) profile = press(profile, 'fixed');
    expect(profile.current?.ref).toMatchObject({ skill: 'dim', difficulty });
    expect(profile.itemsDone).toBe(0);
  }
});
