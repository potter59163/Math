import type { Item } from '@/lib/core/types';
import { packOf } from './index';

export function lessonFor(item: Item) {
  const pack = packOf(item.ref.topic);
  const { skill } = item.ref;
  const example = pack.lessonExample(item);
  return {
    ...pack.lesson(skill),
    example,
    steps: pack.teachingSteps(example),
    mistakes: pack.catalog
      .filter((m) => m.skills.includes(skill))
      .slice(0, 2)
      .map((m) => m.nameTh),
  };
}
