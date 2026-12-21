import type { Item } from '@/lib/core/types';
import { examplePractice } from './guided';
import { packOf } from './index';

export function lessonFor(item: Item) {
  const pack = packOf(item.ref.topic);
  const { skill } = item.ref;
  const example = pack.lessonExample(item);
  // One skill may test different ideas at each level. Prefer the diagnoses for this form.
  const relevant = [...new Set(item.diagnostics.map((d) => d.id))];
  const mistakes = relevant.length
    ? relevant.map((id) => pack.catalogEntry(id))
    : pack.catalog.filter((m) => m.skills.includes(skill));
  return {
    ...pack.lesson(skill, example),
    example,
    ...examplePractice(example),
    mistakes: mistakes.slice(0, 2).map((m) => m.nameTh),
  };
}
