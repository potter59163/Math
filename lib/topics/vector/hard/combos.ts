import { thVector } from '@/lib/content/th.vector';
import { Rational } from '@/lib/core/rational';
import { fillTokens } from '@/lib/core/tokens';
import { arrow, factor, num } from '../latex';
import { cross, dot, isParallel, scale, sub } from '../ops';
import { asScalar, asVector } from '../school/form';
import type { Vec } from '../types';
import type { Step } from '../worked';
import {
  addChain,
  coeff,
  crossLatex,
  ijk,
  ijkWith,
  plus,
  R,
  S,
  scaleChain,
  signedSum,
  solveTwo,
  subChain,
  tupleOf,
} from './kit';
import { hard } from './spec';

// Rows 7 and 8 of sets 2–4: unknowns found from three vectors on one plane, from a vector built of two
// others, from two vector equations at once, and from vectors or points that line up.

const vec = (parts: readonly number[]): Vec => parts.map((part) => R(part));
const three = (draw: () => number): number[] => [draw(), draw(), draw()];
const isZeroVec = (v: Vec): boolean => v.every((part) => part.isZero());
const fits = (v: Vec, max: number): boolean => v.every((part) => part.abs().compare(R(max)) <= 0);
const unknown = (name: string) => fillTokens(thVector.answer.unknown, { x: name });
const point = (name: string, v: Vec): string => `${name}${tupleOf(v)}`;
/** The two axes other than one. */
const others = (at: number): [number, number] =>
  [0, 1, 2].filter((i) => i !== at) as [number, number];
/** px + qy with whole coefficients, zero terms left out. */
const xy = (p: number, q: number): string => {
  if (p === 0 && q === 0) return '0';
  if (p === 0) return `${coeff(q)}y`;
  if (q === 0) return `${coeff(p)}x`;
  return `${coeff(p)}x ${plus(q, 'y')}`;
};

/** m for which (u × v) · w = 0, where w has m at one slot. */
function coplanarAt(u: readonly number[], v: readonly number[], w: readonly number[], at: number) {
  const n = cross(vec(u), vec(v));
  if (n[at].isZero()) return null;
  const rest = others(at).reduce((s, i) => s.add(n[i].mul(R(w[i]))), Rational.ZERO);
  return rest.neg().div(n[at]);
}

export const coplanarM = hard({
  skill: 'v_solve',
  sample: (rng) => ({
    u: three(() => rng.int(-3, 3)),
    v: three(() => rng.int(-3, 3)),
    w: three(() => rng.int(-4, 4)),
    at: rng.int(0, 2),
  }),
  check({ u, v, w, at }) {
    if (isZeroVec(vec(u)) || isZeroVec(vec(v)) || isParallel(vec(u), vec(v))) return 'u ∦ v';
    if (u.filter((p) => p !== 0).length < 2 || v.filter((p) => p !== 0).length < 2) {
      return 'u and v have two parts each';
    }
    const m = coplanarAt(u, v, w, at);
    if (!m || !m.isInteger() || m.isZero() || Math.abs(m.n) > 9) return 'm is a whole number';
    return others(at).some((i) => w[i] === 0) ? 'w has its other parts' : null;
  },
  solve: ({ u, v, w, at }) => {
    const m = coplanarAt(u, v, w, at);
    if (!m) throw new Error('no m');
    return asScalar(m);
  },
  exact({ u, v, w, at }, correct) {
    if (correct.kind !== 'scalar') return 'm is a number';
    // The scalar triple product as the 3×3 determinant, expanded by its first row.
    const c = vec(w).map((part, i) => (i === at ? correct.value : part));
    const [a, b] = [vec(u), vec(v)];
    const det = a[0]
      .mul(b[1].mul(c[2]).sub(b[2].mul(c[1])))
      .sub(a[1].mul(b[0].mul(c[2]).sub(b[2].mul(c[0]))))
      .add(a[2].mul(b[0].mul(c[1]).sub(b[1].mul(c[0]))));
    return det.isZero() ? null : 'the three are not on one plane';
  },
  numbers: ({ u, v, w, at }) => [...u, ...v, ...w.filter((_, i) => i !== at)].map((p) => R(p)),
  products: ({ u, v, w }) => {
    const n = cross(vec(u), vec(v));
    return [
      ...u.flatMap((a) => v.map((b) => S(a * b))),
      ...n.map((part, i) => S(part.mul(R(w[i])))),
    ];
  },
  latex: ({ u, v, w, at }) => ({
    u: ijk(vec(u)),
    v: ijk(vec(v)),
    w: ijkWith(vec(w), at, 'm'),
  }),
  affix: () => ({ before: unknown('m') }),
  steps({ u, v, w, at }, correct): Step[] {
    const n = cross(vec(u), vec(v));
    const m = correct.kind === 'scalar' ? correct.value : Rational.ZERO;
    const written = [0, 1, 2].map((i) =>
      i === at ? `${factor(n[i])}m` : `${factor(n[i])}(${w[i]})`,
    );
    const rest = others(at).reduce((s, i) => s.add(n[i].mul(R(w[i]))), Rational.ZERO);
    return [
      {
        labelKey: 'h_coplanar_rule',
        latex: '(\\mathbf{u} \\times \\mathbf{v}) \\cdot \\mathbf{w} = 0',
      },
      {
        labelKey: 'h_cross',
        params: { a: 'u', b: 'v' },
        latex: crossLatex(vec(u), vec(v), '\\mathbf{u} \\times \\mathbf{v}', ijk(n)),
        visual: { kind: 'cross', a: vec(u), b: vec(v), names: ['u', 'v'] },
      },
      {
        labelKey: 'h_dot',
        params: { a: 'u × v', b: 'w' },
        latex: `${written.join(' + ')} = 0 \\;\\Rightarrow\\; ${coeff(n[at].n)}m ${plus(rest.n)} = 0 \\;\\Rightarrow\\; m = ${num(m)}`,
        value: correct,
      },
    ];
  },
});

/** a = xu + yv, whose slot `at` is hidden as m. */
const spanVector = (u: readonly number[], v: readonly number[], x: number, y: number): Vec =>
  vec(u.map((part, i) => x * part + y * v[i]));

export const spanFindM = hard({
  skill: 'v_solve',
  sample: (rng) => ({
    u: three(() => rng.int(-3, 3)),
    v: three(() => rng.int(-3, 3)),
    x: rng.pick([-3, -2, -1, 1, 2, 3]),
    y: rng.pick([-3, -2, -1, 1, 2, 3]),
    at: rng.int(0, 2),
  }),
  check({ u, v, x, y, at }) {
    const [i, j] = others(at);
    if (u[i] * v[j] - u[j] * v[i] === 0) return 'the two known parts fix x and y';
    if (u[at] === 0 || v[at] === 0) return 'm takes both x and y';
    const a = spanVector(u, v, x, y);
    if (!fits(a, 9)) return 'a stays small';
    return a.some((part, k) => k !== at && part.isZero()) ? 'a has its parts' : null;
  },
  solve: ({ u, v, x, y, at }) => asScalar(spanVector(u, v, x, y)[at]),
  exact({ u, v, x, y, at }, correct) {
    if (correct.kind !== 'scalar') return 'm is a number';
    // a lies on the plane of u and v exactly when a · (u × v) = 0.
    const a = spanVector(u, v, x, y).map((part, k) => (k === at ? correct.value : part));
    return dot(a, cross(vec(u), vec(v))).isZero() ? null : 'a is off the plane of u and v';
  },
  numbers: ({ u, v, x, y, at }) => [
    ...vec(u),
    ...vec(v),
    ...spanVector(u, v, x, y).filter((_, k) => k !== at),
  ],
  products: ({ u, v, x, y }) => [...u.map((p) => S(p * x)), ...v.map((p) => S(p * y))],
  latex: ({ u, v, x, y, at }) => ({
    u: ijk(vec(u)),
    v: ijk(vec(v)),
    a: ijkWith(spanVector(u, v, x, y), at, 'm'),
  }),
  affix: () => ({ before: unknown('m') }),
  steps({ u, v, x, y, at }, correct): Step[] {
    const a = spanVector(u, v, x, y);
    const [i, j] = others(at);
    const solved = solveTwo([u[i], v[i], a[i].n], [u[j], v[j], a[j].n]);
    const rows = [0, 1, 2].map((k) => `${xy(u[k], v[k])} = ${k === at ? 'm' : num(a[k])}`);
    return [
      {
        labelKey: 'h_span_setup',
        latex: `x\\mathbf{u} + y\\mathbf{v} = \\mathbf{a} \\;\\Rightarrow\\; \\begin{cases} ${rows.join(' \\\\ ')} \\end{cases}`,
      },
      { labelKey: 'h_solve_two', latex: `${solved.eliminate},\\; ${solved.back}` },
      {
        labelKey: 'h_eq_back',
        latex: `m = ${u[at]}(${x}) + (${v[at]})(${y}) = ${signedSum([R(u[at] * x), R(v[at] * y)])} = ${num(a[at])}`,
        value: correct,
      },
    ];
  },
});

const sideA = (p: number, x: readonly number[], y: readonly number[]): Vec =>
  vec(x.map((part, i) => part + p * y[i]));
const sideB = (q: number, x: readonly number[], y: readonly number[]): Vec =>
  vec(x.map((part, i) => q * part - y[i]));

export const simultaneousVectors = hard({
  skill: 'v_solve',
  sample: (rng) => ({
    p: rng.int(1, 3),
    q: rng.int(1, 3),
    x: three(() => rng.int(-3, 3)),
    y: three(() => rng.int(-3, 3)),
  }),
  check({ p, q, x, y }) {
    if (x.filter((part) => part !== 0).length < 2) return 'x has two parts';
    if (y.every((part) => part === 0)) return 'y is a real vector';
    const [a, b] = [sideA(p, x, y), sideB(q, x, y)];
    return fits(a, 9) && fits(b, 9) && !isZeroVec(a) && !isZeroVec(b) ? null : 'a, b stay small';
  },
  solve: ({ x }) => asVector(vec(x)),
  exact({ p, q, x, y }, correct) {
    if (correct.kind !== 'vector') return 'x is a vector';
    // Put the key back: y from the second equation, then the first must hold.
    const X = correct.value.map((part) => part.toRational());
    const Y = sub(scale(R(q), X), sideB(q, x, y));
    const first = X.map((part, i) => part.add(Y[i].mul(R(p))));
    return first.every((part, i) => part.equals(sideA(p, x, y)[i])) ? null : 'x does not solve it';
  },
  numbers: ({ p, q, x, y }) => [R(p), R(q), ...sideA(p, x, y), ...sideB(q, x, y)],
  latex: ({ p, q, x, y }) => ({
    e1: `\\mathbf{x} + ${coeff(p)}\\mathbf{y} = ${ijk(sideA(p, x, y))}`,
    e2: `${coeff(q)}\\mathbf{x} - \\mathbf{y} = ${ijk(sideB(q, x, y))}`,
  }),
  steps({ p, q, x, y }, correct): Step[] {
    const [a, b] = [sideA(p, x, y), sideB(q, x, y)];
    const pb = scale(R(p), b);
    const sum = a.map((part, i) => part.add(pb[i]));
    const k = 1 + p * q;
    const times = coeff(p);
    return [
      {
        labelKey: 'h_vec_system',
        latex: `\\begin{cases} \\mathbf{x} + ${times}\\mathbf{y} = \\mathbf{a} \\\\ ${coeff(p * q)}\\mathbf{x} - ${times}\\mathbf{y} = ${times}\\mathbf{b} \\end{cases} \\;\\Rightarrow\\; ${k}\\mathbf{x} = \\mathbf{a} + ${times}\\mathbf{b}`,
      },
      {
        labelKey: 'h_put',
        latex: `\\mathbf{a} + ${times}\\mathbf{b} = ${tupleOf(a)} + ${scaleChain(R(p), b)} = ${addChain(a, pb)}`,
      },
      {
        labelKey: 'h_divide',
        params: { k: String(k) },
        latex: `\\mathbf{x} = ${scaleChain(R(1, k), sum)} = ${ijk(vec(x))}`,
        value: correct,
      },
    ];
  },
});

const PARALLEL_KS = [2, 3, -2, -3] as const;
/** u and v with v = k·u, or the other way round. */
const pairOf = (base: readonly number[], k: number, swap: number): [Vec, Vec] =>
  swap ? [scale(R(k), vec(base)), vec(base)] : [vec(base), scale(R(k), vec(base))];

export const parallelTwoUnknowns = hard({
  skill: 'v_parallel',
  sample: (rng) => ({
    base: three(() => rng.pick([-3, -2, -1, 1, 2, 3])),
    k: rng.pick(PARALLEL_KS),
    swap: rng.int(0, 1),
    i: rng.int(0, 2),
    j: rng.int(0, 2),
  }),
  check({ base, k, i, j }) {
    if (i === j) return 'the unknowns sit in different slots';
    return fits(scale(R(k), vec(base)), 9) ? null : 'v stays small';
  },
  solve: ({ base, k, swap, i, j }) => {
    const [u, v] = pairOf(base, k, swap);
    return asVector([u[i], v[j]]);
  },
  exact({ base, k, swap, i, j }, correct) {
    if (correct.kind !== 'vector') return 'm and n';
    const [u, v] = pairOf(base, k, swap);
    const [m, n] = correct.value.map((part) => part.toRational());
    const U = u.map((part, s) => (s === i ? m : part));
    const V = v.map((part, s) => (s === j ? n : part));
    return isZeroVec(cross(U, V)) ? null : 'u ∦ v';
  },
  numbers: ({ base, k }) => [...vec(base), ...scale(R(k), vec(base))],
  latex: ({ base, k, swap, i, j }) => {
    const [u, v] = pairOf(base, k, swap);
    return { u: ijkWith(u, i, 'm'), v: ijkWith(v, j, 'n') };
  },
  steps({ base, k, swap, i, j }, correct): Step[] {
    const [u, v] = pairOf(base, k, swap);
    const l = [0, 1, 2].find((s) => s !== i && s !== j) ?? 0;
    const t = v[l].div(u[l]);
    const show = (w: Vec, at: number, name: string) =>
      `\\left(${w.map((part, s) => (s === at ? name : num(part))).join(', ')}\\right)`;
    return [
      { labelKey: 'h_parallel_rule', latex: `${show(v, j, 'n')} = t${show(u, i, 'm')}` },
      {
        labelKey: 'h_find_t',
        params: { axis: ['i', 'j', 'k'][l] },
        latex: `${num(v[l])} = ${factor(u[l])}t \\;\\Rightarrow\\; t = ${num(t)}`,
      },
      {
        labelKey: 'h_eq_back',
        latex: `${num(v[i])} = ${factor(t)}m \\;\\Rightarrow\\; m = ${num(u[i])},\\quad n = ${factor(t)}(${num(u[j])}) = ${num(v[j])}`,
      },
      { labelKey: 'h_answer', latex: `m = ${num(u[i])},\\; n = ${num(v[j])}`, value: correct },
    ];
  },
});

/** u = sw − tv, so that u + tv = sw. */
const comboU = (v: readonly number[], w: readonly number[], s: number, t: number): Vec =>
  vec(w.map((part, i) => s * part - t * v[i]));

export const parallelComboT = hard({
  skill: 'v_parallel',
  sample: (rng) => ({
    v: three(() => rng.int(-3, 3)),
    w: three(() => rng.pick([-3, -2, -1, 1, 2, 3])),
    s: rng.pick([-2, -1, 1, 2, 3]),
    t: rng.pick([-3, -2, -1, 1, 2, 3]),
  }),
  check({ v, w, s, t }) {
    if (isZeroVec(vec(v)) || isParallel(vec(v), vec(w))) return 'v ∦ w';
    const u = comboU(v, w, s, t);
    if (!fits(u, 9) || isParallel(u, vec(w))) return 'u stays small and off w';
    return u.filter((part) => !part.isZero()).length < 2 ? 'u has two parts' : null;
  },
  solve: ({ t }) => asScalar(R(t)),
  exact({ v, w, s, t }, correct) {
    if (correct.kind !== 'scalar') return 't is a number';
    const u = comboU(v, w, s, t);
    const sum = u.map((part, i) => part.add(correct.value.mul(R(v[i]))));
    return isZeroVec(cross(sum, vec(w))) ? null : 'u + tv ∦ w';
  },
  numbers: ({ v, w, s, t }) => [...vec(v), ...vec(w), ...comboU(v, w, s, t)],
  products: ({ v, w }) => v.flatMap((a) => w.map((b) => S(a * b))),
  latex: ({ v, w, s, t }) => ({ u: ijk(comboU(v, w, s, t)), v: ijk(vec(v)), w: ijk(vec(w)) }),
  affix: () => ({ before: unknown('t') }),
  steps({ v, w, s, t }, correct): Step[] {
    const u = comboU(v, w, s, t);
    // Two rows whose coefficients of t and s give one solution; the third checks it.
    const pairs: [number, number][] = [
      [0, 1],
      [0, 2],
      [1, 2],
    ];
    const [a, b] = pairs.find(([p, q]) => v[p] * w[q] - w[p] * v[q] !== 0) ?? [0, 1];
    const c = [0, 1, 2].find((r) => r !== a && r !== b) ?? 2;
    const solved = solveTwo([v[a], -w[a], -u[a].n], [v[b], -w[b], -u[b].n], ['t', 's']);
    const parts = u.map((part, i) =>
      v[i] === 0
        ? num(part)
        : part.isZero()
          ? `${coeff(v[i])}t`
          : `${num(part)} ${plus(v[i], 't')}`,
    );
    return [
      {
        labelKey: 'h_combo_vector',
        latex: `\\mathbf{u} + t\\mathbf{v} = \\left(${parts.join(', ')}\\right) = s${tupleOf(vec(w))}`,
      },
      { labelKey: 'h_combo_system', latex: solved.system },
      { labelKey: 'h_solve_ts', latex: `${solved.eliminate},\\; ${solved.back}` },
      {
        labelKey: 'h_check_third',
        latex: `${num(u[c])} + (${v[c]})(${t}) = ${num(u[c].add(R(v[c] * t)))} = (${s})(${w[c]})`,
      },
      { labelKey: 'h_answer', latex: `t = ${t}`, value: correct },
    ];
  },
});

const ALONG = [-2, -1, 2, 3] as const;
const lineC = (A: readonly number[], B: readonly number[], t: number): Vec =>
  vec(A.map((a, i) => a + t * (B[i] - a)));

export const collinearPoints = hard({
  skill: 'v_parallel',
  sample: (rng) => ({
    A: three(() => rng.int(-4, 4)),
    B: three(() => rng.int(-4, 4)),
    t: rng.pick(ALONG),
    known: rng.int(0, 2),
  }),
  check({ A, B, t, known }) {
    if (A.some((a, i) => a === B[i])) return 'AB has all three parts';
    const C = lineC(A, B, t);
    if (!fits(C, 9)) return 'C stays near';
    return C[known].isZero() ? 'the known part is shown' : null;
  },
  solve: ({ A, B, t, known }) => asVector(lineC(A, B, t).filter((_, i) => i !== known)),
  exact({ A, B, t, known }, correct) {
    if (correct.kind !== 'vector') return 'm and n';
    const [m, n] = correct.value.map((part) => part.toRational());
    const [i, j] = others(known);
    const C = lineC(A, B, t).map((part, s) => (s === i ? m : s === j ? n : part));
    return isZeroVec(cross(sub(C, vec(A)), sub(vec(B), vec(A)))) ? null : 'C is off the line';
  },
  numbers: ({ A, B, t, known }) => [...vec(A), ...vec(B), lineC(A, B, t)[known]],
  latex: ({ A, B, t, known }) => {
    const C = lineC(A, B, t);
    const [i, j] = others(known);
    const shown = [0, 1, 2].map((s) => (s === i ? 'm' : s === j ? 'n' : num(C[s])));
    return {
      a: point('A', vec(A)),
      b: point('B', vec(B)),
      c: `C\\left(${shown.join(', ')}\\right)`,
    };
  },
  steps({ A, B, t, known }, correct): Step[] {
    const C = lineC(A, B, t);
    const [i, j] = others(known);
    const AB = sub(vec(B), vec(A));
    const name = (s: number) => (s === i ? 'm' : 'n');
    const ac = [0, 1, 2].map((s) =>
      s === known ? num(C[s].sub(R(A[s]))) : A[s] === 0 ? name(s) : `${name(s)} ${plus(-A[s])}`,
    );
    return [
      {
        labelKey: 'h_points',
        params: { a: 'AB' },
        latex: `${arrow('A', 'B')} = ${subChain(vec(B), vec(A))}`,
      },
      {
        labelKey: 'h_collinear_points',
        latex: `${arrow('A', 'C')} = \\left(${ac.join(', ')}\\right) = t${tupleOf(AB)}`,
      },
      {
        labelKey: 'h_find_t',
        params: { axis: ['i', 'j', 'k'][known] },
        latex: `${num(C[known].sub(R(A[known])))} = ${factor(AB[known])}t \\;\\Rightarrow\\; t = ${t}`,
      },
      {
        labelKey: 'h_eq_back',
        latex: `m = ${A[i]} + (${num(AB[i])})(${t}) = ${num(C[i])},\\quad n = ${A[j]} + (${num(AB[j])})(${t}) = ${num(C[j])}`,
      },
      { labelKey: 'h_answer', latex: `m = ${num(C[i])},\\; n = ${num(C[j])}`, value: correct },
    ];
  },
});
