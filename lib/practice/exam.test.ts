import { describe, expect, it } from 'vitest';
import { Surd } from '@/lib/core/surd';
import { pressKey, type DraftItem } from './draft';
import { answersOf, examKey, itemState, newProgress, readProgress } from './exam';

const surdItem: DraftItem = { kind: 'surd' };
const vectorItem: DraftItem = { kind: 'vector', grid: { rows: 3, cols: 1 } };
const items = [surdItem, vectorItem];
const REFS = '[{"skill":"v_area"},{"skill":"v_cross"}]';

const typed = (item: DraftItem, keys: string) =>
  [...keys].reduce(
    (draft, key) => pressKey(draft, item, key === '>' ? 'next' : (key as never)),
    newProgress(items, REFS, 0).drafts[items.indexOf(item)],
  );

describe('exam progress on this device', () => {
  it('starts with every box empty on the first item', () => {
    const progress = newProgress(items, REFS, 1000);
    expect(progress).toMatchObject({ v: 1, refs: REFS, startedAt: 1000, current: 0 });
    expect(progress.drafts.map(({ cells }) => cells)).toEqual([[''], ['', '', '']]);
    expect(progress.submittedAt).toBeUndefined();
  });

  it('is read back as it was written', () => {
    const progress = { ...newProgress(items, REFS, 5), current: 1, submittedAt: 9 };
    progress.drafts[0] = typed(surdItem, '2√3');
    expect(readProgress(JSON.stringify(progress), items, REFS)).toEqual(progress);
  });

  it('is dropped when the items it was for have changed', () => {
    const raw = JSON.stringify(newProgress(items, REFS, 5));
    expect(readProgress(raw, items, '[{"skill":"v_dot"}]')).toBeNull();
    expect(readProgress(raw, [surdItem], REFS)).toBeNull();
    expect(readProgress(raw, [vectorItem, surdItem], REFS)).toBeNull();
  });

  it('is dropped when it is damaged', () => {
    const good = newProgress(items, REFS, 5);
    for (const raw of [
      null,
      '',
      '{',
      'null',
      JSON.stringify({ ...good, v: 2 }),
      JSON.stringify({ ...good, current: 7 }),
      JSON.stringify({ ...good, current: -1 }),
      JSON.stringify({ ...good, startedAt: 'now' }),
      JSON.stringify({ ...good, submittedAt: 'later' }),
      JSON.stringify({ ...good, drafts: [good.drafts[0], { cells: ['1'], active: 0 }] }),
      JSON.stringify({ ...good, drafts: [{ ...good.drafts[0], active: 3 }, good.drafts[1]] }),
    ]) {
      expect(readProgress(raw, items, REFS), String(raw)).toBeNull();
    }
  });

  it('keeps one key per topic, set and student', () => {
    expect(examKey('vector', '2', 'guest-1')).toBe('math:exam:vector:2:guest-1');
  });
});

describe('what each item holds', () => {
  it('tells a blank item from one half typed and one answered', () => {
    expect(itemState(surdItem, typed(surdItem, ''))).toBe('blank');
    expect(itemState(surdItem, typed(surdItem, '3/'))).toBe('partial');
    expect(itemState(vectorItem, typed(vectorItem, '1>2'))).toBe('partial');
    expect(itemState(surdItem, typed(surdItem, '3√2'))).toBe('answered');
    expect(itemState(vectorItem, typed(vectorItem, '1>-2>√3'))).toBe('answered');
  });

  it('sends only answers that can be read, and nothing for the rest', () => {
    const answers = answersOf(items, [typed(surdItem, '3√2'), typed(vectorItem, '1>2')]);
    expect(answers.get(1)).toEqual({ kind: 'surd', value: Surd.of(3, 2) });
    expect(answers.get(2)).toBeNull();
    expect([...answers.keys()]).toEqual([1, 2]);
  });
});
