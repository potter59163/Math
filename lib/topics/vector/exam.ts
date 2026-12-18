import { classify } from '@/lib/core/classify';
import { deriveSeed } from '@/lib/core/prng';
import type { Answer } from '@/lib/core/types';
import type { MarkedResponse } from './assessment';
import { generate } from './generators';
import { skillById, type SkillId } from './skills';
import type { VectorItem } from './types';

// A mock midterm to practise on (Potter, 18 Dec 2026; docs/VECTORS.md §11): four fixed sets of twenty
// items with written answers, one item per skill in teaching order, each at the skill's hardest level, so
// it is as hard as the school's test or harder. Unlike the pre/post test of RESEARCH §4 it is not
// research: it is marked on the student's device, shows the answers and worked solutions once sent, and
// can be taken again. Every set is the same for everyone, like a printed paper, and the sets differ.

export const EXAM_SETS = ['1', '2', '3', '4'] as const;
export type ExamSet = (typeof EXAM_SETS)[number];

/** What the intro suggests. Nothing stops a student at the end of it. */
export const EXAM_MINUTES = 90;

interface ExamRow {
  skill: SkillId;
  /** The rest of the row's spec, which the generator alone does not promise. */
  fits?(item: VectorItem): boolean;
}

/** A dot product of zero gives the angle away before any working. */
const notZero = ({ correct }: VectorItem) =>
  !(correct.kind === 'surd' || correct.kind === 'scalar') || !correct.value.isZero();

/** The length of a difference, such as |3u − 2v|, as the school's test asks (Potter, 18 Dec 2026). */
const difference = ({ data }: VectorItem) =>
  data.form === 'magnitude_combo' && data.terms.some(({ k }) => k < 0);

/** A vector parallel to another, which points either way, as the school's test asks. */
const parallel = ({ data }: VectorItem) => data.form === 'sized_like' && data.parallel === true;

/**
 * Every skill with written answers, in teaching order, except v_linear and v_unit, whose L3 items are
 * steps of v_solve, v_scaled and v_cross_use. v_quantity and v_geom only ask choices at L3.
 */
export const EXAM_BLUEPRINT: readonly ExamRow[] = [
  { skill: 'v_bearing' },
  { skill: 'v_express' },
  { skill: 'v_vector_eq' },
  { skill: 'v_space' },
  { skill: 'v_points' },
  { skill: 'v_endpoint' },
  { skill: 'v_solve' },
  { skill: 'v_parallel' },
  { skill: 'v_magnitude', fits: difference },
  { skill: 'v_scaled', fits: parallel },
  { skill: 'v_dot', fits: notZero },
  { skill: 'v_dot_props' },
  { skill: 'v_angle' },
  { skill: 'v_dircos' },
  { skill: 'v_perp' },
  { skill: 'v_projection' },
  { skill: 'v_cross' },
  { skill: 'v_cross_use' },
  { skill: 'v_area' },
  { skill: 'v_volume' },
];

const MAX_TRIES = 2000;

function itemFor(set: ExamSet, itemNo: number, row: ExamRow, taken: ReadonlySet<string>) {
  const { skill } = row;
  for (let attempt = 0; attempt < MAX_TRIES; attempt += 1) {
    let item: VectorItem;
    try {
      item = generate({
        skill,
        difficulty: skillById(skill).maxLevel,
        seed: deriveSeed(`vector-midterm:${set}:${itemNo}`, attempt),
      });
    } catch {
      continue;
    }
    const fits = item.kind !== 'choice' && (row.fits?.(item) ?? true);
    if (fits && !taken.has(JSON.stringify(item.data))) return item;
  }
  throw new Error(`exam: no vector item for set ${set} row ${itemNo}`);
}

/** All four sets, built in order, so that no set asks what an earlier one asked in the same row. */
export function buildExam(): VectorItem[][] {
  const taken = EXAM_BLUEPRINT.map(() => new Set<string>());
  return EXAM_SETS.map((set) =>
    EXAM_BLUEPRINT.map((row, index) => {
      const item = itemFor(set, index + 1, row, taken[index]);
      taken[index].add(JSON.stringify(item.data));
      return item;
    }),
  );
}

let built: VectorItem[][] | null = null;

/** Fixed for ever by its seeds. If a teacher rejects an item, change its row or the seed base. */
export function examItems(set: ExamSet): VectorItem[] {
  const index = EXAM_SETS.indexOf(set);
  if (index < 0) throw new Error(`exam: unknown set ${set}`);
  built ??= buildExam();
  return built[index];
}

export const isExamSet = (set: string): set is ExamSet =>
  (EXAM_SETS as readonly string[]).includes(set);

/** An item left blank is simply not right, and tells nothing about any mistake. */
export function markExam(
  set: ExamSet,
  answers: ReadonlyMap<number, Answer | null>,
): MarkedResponse[] {
  return examItems(set).map((item, index) => {
    const itemNo = index + 1;
    const answer = answers.get(itemNo) ?? null;
    const classification = answer ? classify(item, answer) : null;
    return { itemNo, item, answer, classification, correct: classification?.type === 'correct' };
  });
}

export const examScore = (marked: readonly MarkedResponse[]) => ({
  score: marked.filter(({ correct }) => correct).length,
  total: marked.length,
});
