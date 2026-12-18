import { Rational } from '@/lib/core/rational';
import { Surd } from '@/lib/core/surd';
import { num } from '../latex';
import { add, det2, equals, scale, triple } from '../ops';
import type { DataOf, Vec } from '../types';
import { allCells, asVector, linearLatex, type FormSpec } from './form';

// v_solve (docs/VECTORS.md §10.6): the numbers x, y (and z) with xu + yv (+ zw) = a. Matching the
// components gives a system of equations, which is solved by Cramer's rule as in the matrix unit.

type Combo = DataOf<'combo_solve'>;

const UNKNOWNS = ['x', 'y', 'z'];
const VECTOR_NAMES = ['u', 'v', 'w'];

/** The determinant whose columns are these vectors. */
export function det(columns: readonly Vec[]): Rational {
  if (columns.length === 2) return det2(columns[0], columns[1]);
  return triple(columns[0], columns[1], columns[2]);
}

/** Cramer's rule: each unknown is the determinant with its column replaced, over the determinant. */
export function cramer(columns: readonly Vec[], right: Vec): Rational[] | null {
  const d = det(columns);
  if (d.isZero()) return null;
  return columns.map((_, i) => det(columns.map((column, j) => (j === i ? right : column))).div(d));
}

/** The vectors read across instead of down: row i of the system holds the components of vector i. */
export function transposed(vectors: readonly Vec[]): Vec[] {
  return vectors[0].map((_, i) => vectors.map((vector) => vector[i]));
}

function solution({ vectors, a }: Combo): Rational[] {
  const found = cramer(vectors, a);
  if (!found) throw new Error('solve: the vectors do not span the space');
  return found;
}

const square = ({ vectors, a }: Combo): boolean =>
  (vectors.length === 2 || vectors.length === 3) &&
  [...vectors, a].every((vector) => vector.length === vectors.length);

/** a₁x + b₁y = c₁ for row i of the system. */
function equation({ vectors, a }: Combo, row: number): string {
  const left = linearLatex(
    vectors.map((vector) => vector[row]),
    UNKNOWNS,
  );
  return `${left} = ${num(a[row])}`;
}

function grid(columns: readonly Vec[]): string {
  const rows = columns[0].map((_, i) => columns.map((column) => num(column[i])).join(' & '));
  return `\\begin{vmatrix} ${rows.join(' \\\\ ')} \\end{vmatrix}`;
}

export const comboSolve: FormSpec<'combo_solve'> = {
  solve: (data) => asVector(solution(data)),

  shape(data, skill, level) {
    if (skill !== 'v_solve') return 'combo_solve is v_solve';
    if (!square(data)) return 'as many vectors as components';
    const size = level === 3 ? 3 : 2;
    if (data.vectors.length !== size) return `v_solve L${level} has ${size} unknowns`;
    const found = cramer(data.vectors, data.a);
    if (!found) return 'the vectors are dependent';
    const whole = found.every((part) => part.isInteger());
    if (level === 2) return whole ? 'v_solve L2 has a fraction in its answer' : null;
    return whole ? null : `v_solve L${level} has whole answers`;
  },

  givens: ({ vectors, a }) => [
    ...vectors.map((value, i) => ({
      label: VECTOR_NAMES[i],
      kind: 'vector' as const,
      value,
      notation: 'tuple' as const,
    })),
    { label: 'a', kind: 'vector', value: a, notation: 'tuple' },
  ],

  numbers: ({ vectors, a }) => [...vectors.flat(), ...a],

  between: (data) =>
    [
      det(data.vectors),
      ...data.vectors.map((_, i) =>
        det(data.vectors.map((column, j) => (j === i ? data.a : column))),
      ),
    ].map((value) => Surd.rational(value)),

  exact(data) {
    const found = solution(data);
    const built = data.vectors
      .map((vector, i) => scale(found[i], vector))
      .reduce((total, part) => add(total, part));
    return equals(built, data.a) ? null : 'the combination does not give a';
  },

  steps(data, correct) {
    const { vectors, a } = data;
    const d = det(vectors);
    const found = solution(data);
    const rows = vectors[0].map((_, row) => equation(data, row));
    const each = found.map((value, i) => {
      const top = det(vectors.map((column, j) => (j === i ? a : column)));
      return `${UNKNOWNS[i]} = \\frac{${num(top)}}{${num(d)}} = ${num(value)}`;
    });
    return [
      {
        labelKey: 'solve_system',
        latex: `\\begin{cases} ${rows.join(' \\\\ ')} \\end{cases}`,
        cells: allCells(vectors.length),
      },
      { labelKey: 'solve_det', latex: `D = ${grid(vectors)} = ${num(d)}` },
      { labelKey: 'solve_cramer', latex: each.join(',\\; '), value: correct },
    ];
  },
};
