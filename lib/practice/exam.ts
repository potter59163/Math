import type { Answer } from '@/lib/core/types';
import { emptyDraft, readiness, type Draft, type DraftItem } from './draft';

// What a mock exam keeps on this device (docs/VECTORS.md §11): the boxes of every item as the student
// left them, so a reload or a locked phone loses nothing, and when the set was sent. It never reaches the
// server, and the marks are worked out again from the boxes whenever they are shown.

export interface ExamProgress {
  v: 1;
  /** The set's item refs as built, so that progress on other items is never picked up. */
  refs: string;
  startedAt: number;
  /** The item on screen, from 0. */
  current: number;
  drafts: Draft[];
  submittedAt?: number;
}

export const examKey = (topic: string, set: string, student: string): string =>
  `math:exam:${topic}:${set}:${student}`;

export const refsOf = (items: readonly { ref: unknown }[]): string =>
  JSON.stringify(items.map(({ ref }) => ref));

export function newProgress(items: readonly DraftItem[], refs: string, now: number): ExamProgress {
  return { v: 1, refs, startedAt: now, current: 0, drafts: items.map(emptyDraft) };
}

const isWhole = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value);

function isDraftFor(item: DraftItem, value: unknown): value is Draft {
  if (typeof value !== 'object' || value === null) return false;
  const draft = value as Partial<Draft>;
  const boxes = emptyDraft(item).cells.length;
  return (
    Array.isArray(draft.cells) &&
    draft.cells.length === boxes &&
    draft.cells.every((cell) => typeof cell === 'string') &&
    isWhole(draft.active) &&
    draft.active >= 0 &&
    draft.active < Math.max(boxes, 1) &&
    (draft.choice === null || typeof draft.choice === 'string') &&
    typeof draft.isUndefined === 'boolean'
  );
}

/** What was kept for these items, or null when nothing usable was. */
export function readProgress(
  raw: string | null,
  items: readonly DraftItem[],
  refs: string,
): ExamProgress | null {
  if (!raw) return null;
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return null;
  }
  if (typeof value !== 'object' || value === null) return null;
  const progress = value as Partial<ExamProgress>;
  const fits =
    progress.v === 1 &&
    progress.refs === refs &&
    typeof progress.startedAt === 'number' &&
    isWhole(progress.current) &&
    progress.current >= 0 &&
    progress.current < items.length &&
    (progress.submittedAt === undefined || typeof progress.submittedAt === 'number') &&
    Array.isArray(progress.drafts) &&
    progress.drafts.length === items.length &&
    progress.drafts.every((draft, index) => isDraftFor(items[index], draft));
  return fits ? (progress as ExamProgress) : null;
}

export type ItemState = 'blank' | 'partial' | 'answered';

/** Answered once every box can be read. A box half typed is worth a look before the set is sent. */
export function itemState(item: DraftItem, draft: Draft): ItemState {
  if (readiness(item, draft).ready) return 'answered';
  const touched = draft.cells.some((cell) => cell !== '') || draft.choice !== null;
  return touched || draft.isUndefined ? 'partial' : 'blank';
}

/** The answers to mark, by item number from 1. An item that cannot be read counts as blank. */
export function answersOf(
  items: readonly DraftItem[],
  drafts: readonly Draft[],
): Map<number, Answer | null> {
  return new Map(
    items.map((item, index) => {
      const state = readiness(item, drafts[index]);
      return [index + 1, state.ready ? state.answer : null];
    }),
  );
}
