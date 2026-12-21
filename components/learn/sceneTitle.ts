import { th } from '@/lib/content/th';
import { fillTokens } from '@/lib/core/tokens';
import { skillOf, unitNumberOf, unitOf } from '@/lib/topics';
import type { SceneSpec, SkillId } from '@/lib/topics/types';

/** The title over a clip: its unit for an intro, the worked title for a solution, else the skill. */
export function sceneTitle(spec: SceneSpec, skill: SkillId): string {
  const { nameTh, unit } = skillOf(skill);
  if (spec.purpose === 'intro') {
    return fillTokens(th.scenes.player.unitTitle, {
      n: String(unitNumberOf(unit)),
      name: unitOf(unit).titleTh,
    });
  }
  return spec.purpose === 'reveal' ? th.session.workedTitle : nameTh;
}
