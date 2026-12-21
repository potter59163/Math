import { thVector } from '@/lib/content/th.vector';
import type { Rational } from '@/lib/core/rational';
import { fillTokens } from '@/lib/core/tokens';
import { arrow, factor, num } from '../latex';
import { det2 } from '../ops';
import { asScalar, asVector, linearLatex } from '../school/form';
import type { Vec } from '../types';
import type { Step } from '../worked';
import { chain, factoredLatex, quadraticLatex, R, rationalRoots } from './kit';
import { hard } from './spec';

// Rows 2 and 3 of sets 2–4: vectors of a figure written in u and v, and equations in u and v, where
// u ∦ v lets the coefficients of each side be compared. A point is kept as its coefficients [x, y] of
// u and v from the figure's own origin.

const UV = ['u', 'v'];
const uv = (p: Vec): string => linearLatex(p, UV);
const at = (x: Rational, y: Rational): Vec => [x, y];
const minus = (p: Vec, q: Vec): Vec => [p[0].sub(q[0]), p[1].sub(q[1])];
const unknown = (name: string) => fillTokens(thVector.answer.unknown, { x: name });
/** 3 as a coefficient: nothing for 1, a bare sign for −1. */
const coeff = (k: number): string => (k === 1 ? '' : k === -1 ? '-' : String(k));
/** "+ 3" or "− 3" after a term. */
const plus = (k: number, body = ''): string =>
  `${k < 0 ? '-' : '+'} ${Math.abs(k) === 1 && body ? '' : Math.abs(k)}${body}`;

/** m : n with no common factor, as a ratio is given. */
const RATIOS = [
  [1, 1],
  [1, 2],
  [2, 1],
  [1, 3],
  [3, 1],
  [2, 3],
  [3, 2],
] as const;

/** (x − y) written out, for one coefficient. */
const difference = (x: Rational, y: Rational): string => `\\left(${num(x)} - ${factor(y)}\\right)`;

export const centroidExpress = hard({
  skill: 'v_express',
  sample: (rng) => {
    const [m, n] = rng.pick(RATIOS.filter(([a, b]) => a !== b));
    return { m, n };
  },
  solve: ({ m, n }) => {
    const P = at(R(n, m + n), R(m, m + n));
    return asVector(minus(at(R(1, 3), R(1, 3)), P));
  },
  exact({ m, n }, correct) {
    if (correct.kind !== 'vector') return 'PG is a vector';
    // G is two thirds of the way from A to the midpoint of BC; P is m/(m+n) of the way from B to C.
    const G = at(R(1, 3), R(1, 3));
    const fromMedian = at(R(1, 2).mul(R(2, 3)), R(1, 2).mul(R(2, 3)));
    if (!G[0].equals(fromMedian[0])) return 'the centroid is wrong';
    const P = at(R(1).sub(R(m, m + n)), R(m, m + n));
    const PG = minus(fromMedian, P);
    return correct.value.every((part, i) => part.toRational().equals(PG[i])) ? null : 'PG is wrong';
  },
  numbers: ({ m, n }) => [R(m), R(n)],
  params: ({ m, n }) => ({ m: String(m), n: String(n) }),
  latex: () => ({ ab: arrow('A', 'B'), ac: arrow('A', 'C'), pg: arrow('P', 'G') }),
  steps({ m, n }, correct): Step[] {
    const P = at(R(n, m + n), R(m, m + n));
    const G = at(R(1, 3), R(1, 3));
    return [
      {
        labelKey: 'h_ex_origin',
        params: { o: 'A' },
        latex: `${arrow('A', 'B')} = u,\\; ${arrow('A', 'C')} = v`,
      },
      {
        labelKey: 'h_ex_cut',
        params: { p: 'P', side: 'BC', m: String(m), n: String(n) },
        latex: chain(
          `${arrow('A', 'P')} = \\frac{${n}${arrow('A', 'B')} + ${m}${arrow('A', 'C')}}{${m + n}}`,
          `\\frac{${linearLatex([R(n), R(m)], UV)}}{${m + n}}`,
          uv(P),
        ),
      },
      {
        labelKey: 'h_ex_centroid',
        latex: chain(
          `${arrow('A', 'G')} = \\frac{${arrow('A', 'B')} + ${arrow('A', 'C')}}{3}`,
          '\\frac{u + v}{3}',
          uv(G),
        ),
      },
      {
        labelKey: 'express_subtract',
        latex: chain(
          `${arrow('P', 'G')} = ${arrow('A', 'G')} - ${arrow('A', 'P')}`,
          `${difference(G[0], P[0])}u + ${difference(G[1], P[1])}v`,
          uv(minus(G, P)),
        ),
        value: correct,
      },
    ];
  },
});

export const parallelogramExpress = hard({
  skill: 'v_express',
  sample: (rng) => {
    const [m, n] = rng.pick(RATIOS);
    const [p, q] = rng.pick(RATIOS);
    return { m, n, p, q };
  },
  check: ({ m, n, p, q }) => (m === n && p === q ? 'not both midpoints' : null),
  solve: ({ m, n, p, q }) => asVector(minus(at(R(1), R(p, p + q)), at(R(m, m + n), R(1)))),
  exact({ m, n, p, q }, correct) {
    if (correct.kind !== 'vector') return 'EF is a vector';
    // The other way round: E → C → F, with EC = n/(m+n)·DC and CF = −q/(p+q)·BC.
    const EF = at(R(n, m + n), R(-q, p + q));
    return correct.value.every((part, i) => part.toRational().equals(EF[i])) ? null : 'EF is wrong';
  },
  numbers: ({ m, n, p, q }) => [R(m), R(n), R(p), R(q)],
  params: ({ m, n, p, q }) => ({ m: String(m), n: String(n), p: String(p), q: String(q) }),
  latex: () => ({ ab: arrow('A', 'B'), ad: arrow('A', 'D'), ef: arrow('E', 'F') }),
  steps({ m, n, p, q }, correct) {
    const e = R(m, m + n);
    const f = R(p, p + q);
    const E = at(e, R(1));
    const F = at(R(1), f);
    return [
      {
        labelKey: 'h_ex_parallelogram',
        latex: `${arrow('A', 'B')} = ${arrow('D', 'C')} = u,\\; ${arrow('A', 'D')} = ${arrow('B', 'C')} = v`,
      },
      {
        labelKey: 'h_ex_walk',
        params: { p: 'E' },
        latex: chain(
          `${arrow('A', 'E')} = ${arrow('A', 'D')} + ${arrow('D', 'E')}`,
          `v + \\frac{${m}}{${m + n}}${arrow('D', 'C')}`,
          uv(E),
        ),
      },
      {
        labelKey: 'h_ex_walk',
        params: { p: 'F' },
        latex: chain(
          `${arrow('A', 'F')} = ${arrow('A', 'B')} + ${arrow('B', 'F')}`,
          `u + \\frac{${p}}{${p + q}}${arrow('B', 'C')}`,
          uv(F),
        ),
      },
      {
        labelKey: 'express_subtract',
        latex: chain(
          `${arrow('E', 'F')} = ${arrow('A', 'F')} - ${arrow('A', 'E')}`,
          `${difference(R(1), e)}u + ${difference(f, R(1))}v`,
          uv(minus(F, E)),
        ),
        value: correct,
      },
    ];
  },
});

/** Where AN and BM meet, with OM = αu and ON = βv: s along AN. */
const meetS = (alpha: Rational, beta: Rational): Rational =>
  R(1)
    .sub(alpha)
    .div(R(1).sub(alpha.mul(beta)));

export const intersectionExpress = hard({
  skill: 'v_express',
  sample: (rng) => {
    const [a, b] = rng.pick(RATIOS);
    const [c, d] = rng.pick(RATIOS);
    return { a, b, c, d };
  },
  check: ({ a, b, c, d }) => (a === b && c === d ? 'not both midpoints' : null),
  solve: ({ a, b, c, d }) => {
    const [alpha, beta] = [R(a, a + b), R(c, c + d)];
    const s = meetS(alpha, beta);
    return asVector(at(R(1).sub(s), s.mul(beta)));
  },
  exact({ a, b, c, d }, correct) {
    if (correct.kind !== 'vector') return 'OP is a vector';
    const P = correct.value.map((part) => part.toRational());
    const M = at(R(a, a + b), R(0));
    const N = at(R(0), R(c, c + d));
    const [A, B] = [at(R(1), R(0)), at(R(0), R(1))];
    // P is on line AN and on line BM: each pair of directions has a zero 2×2 determinant.
    if (!det2(minus(P, A), minus(N, A)).isZero()) return 'P is not on AN';
    return det2(minus(P, B), minus(M, B)).isZero() ? null : 'P is not on BM';
  },
  numbers: ({ a, b, c, d }) => [R(a), R(b), R(c), R(d)],
  params: ({ a, b, c, d }) => ({ a: String(a), b: String(b), c: String(c), d: String(d) }),
  latex: () => ({ oa: arrow('O', 'A'), ob: arrow('O', 'B'), op: arrow('O', 'P') }),
  steps({ a, b, c, d }, correct) {
    const [alpha, beta] = [R(a, a + b), R(c, c + d)];
    const s = meetS(alpha, beta);
    const al = num(alpha);
    const be = num(beta);
    return [
      {
        labelKey: 'h_ex_ratios',
        latex: `${arrow('O', 'M')} = ${al}u,\\; ${arrow('O', 'N')} = ${be}v`,
      },
      {
        labelKey: 'h_ex_on_line',
        params: { line: 'AN', t: 's' },
        latex: chain(
          `${arrow('O', 'P')} = (1 - s)${arrow('O', 'A')} + s${arrow('O', 'N')}`,
          `(1 - s)u + ${be}s\\,v`,
        ),
      },
      {
        labelKey: 'h_ex_on_line',
        params: { line: 'BM', t: 't' },
        latex: chain(
          `${arrow('O', 'P')} = t${arrow('O', 'M')} + (1 - t)${arrow('O', 'B')}`,
          `${al}t\\,u + (1 - t)v`,
        ),
      },
      {
        labelKey: 'h_ex_compare',
        latex: `\\begin{cases} 1 - s = ${al}t \\\\ ${be}s = 1 - t \\end{cases}`,
      },
      {
        labelKey: 'h_ex_solve',
        latex: `t = 1 - ${be}s \\;\\Rightarrow\\; 1 - s = ${al}\\left(1 - ${be}s\\right) \\;\\Rightarrow\\; ${num(R(1).sub(alpha.mul(beta)))}s = ${num(R(1).sub(alpha))} \\;\\Rightarrow\\; s = ${num(s)}`,
      },
      {
        labelKey: 'h_ex_put_back',
        latex: chain(
          `${arrow('O', 'P')} = \\left(1 - ${num(s)}\\right)u + ${be}\\left(${num(s)}\\right)v`,
          uv(at(R(1).sub(s), s.mul(beta))),
        ),
        value: correct,
      },
    ];
  },
});

/** A whole number from −max to max, without zero. */
const nonZero = (max: number): number[] =>
  Array.from({ length: 2 * max + 1 }, (_, i) => i - max).filter((value) => value !== 0);

export const eqTwoUnknowns = hard({
  skill: 'v_vector_eq',
  sample: (rng) => ({
    a: rng.pick(nonZero(4)),
    b: rng.pick(nonZero(4)),
    c: rng.pick(nonZero(4)),
    d: rng.pick(nonZero(4)),
    x: rng.pick(nonZero(4)),
    y: rng.pick(nonZero(4)),
  }),
  check: ({ a, b, c, d, x, y }) =>
    a * d - b * c === 0
      ? 'the system has one solution'
      : a * x + b * y === 0 || c * x + d * y === 0
        ? 'both coefficients on the right are shown'
        : null,
  solve: ({ x, y }) => asVector([R(x), R(y)]),
  exact({ a, b, c, d, x, y }, correct) {
    if (correct.kind !== 'vector') return 'x and y';
    const [cx, cy] = correct.value.map((part) => part.toRational());
    // Cramer's rule against the key.
    const det = R(a * d - b * c);
    const [e, f] = [a * x + b * y, c * x + d * y];
    const ok = cx.equals(R(e * d - b * f).div(det)) && cy.equals(R(a * f - e * c).div(det));
    return ok ? null : 'Cramer disagrees';
  },
  numbers: ({ a, b, c, d, x, y }) => [a, b, c, d, a * x + b * y, c * x + d * y].map((v) => R(v)),
  latex: ({ a, b, c, d, x, y }) => ({
    left: `\\left(${linearLatex([R(a), R(b)], ['x', 'y'])}\\right)u + \\left(${linearLatex([R(c), R(d)], ['x', 'y'])}\\right)v`,
    right: linearLatex([R(a * x + b * y), R(c * x + d * y)], UV),
  }),
  steps({ a, b, c, d, x, y }, correct) {
    const [e, f] = [a * x + b * y, c * x + d * y];
    const xy = ['x', 'y'];
    return [
      {
        labelKey: 'h_eq_compare',
        latex: `\\begin{cases} ${linearLatex([R(a), R(b)], xy)} = ${e} \\\\ ${linearLatex([R(c), R(d)], xy)} = ${f} \\end{cases}`,
      },
      {
        labelKey: 'h_eq_eliminate',
        params: { p: String(d), q: String(b) },
        latex: `${linearLatex([R(a * d), R(b * d)], xy)} = ${e * d},\\; ${linearLatex([R(b * c), R(b * d)], xy)} = ${b * f} \\;\\Rightarrow\\; ${coeff(a * d - b * c)}x =${e * d - b * f} \\;\\Rightarrow\\; x = ${x}`,
      },
      {
        labelKey: 'h_eq_back',
        latex: `${a}(${x}) ${plus(b, 'y')} = ${e} \\;\\Rightarrow\\; ${coeff(b)}y = ${e - a * x} \\;\\Rightarrow\\; y = ${y}`,
      },
      { labelKey: 'h_answer', latex: `x = ${x},\\; y = ${y}`, value: correct },
    ];
  },
});

export const eqParallelQuadratic = hard({
  skill: 'v_vector_eq',
  sample: (rng) => {
    const r1 = rng.int(1, 6);
    const r2 = -rng.int(1, 6);
    const product = -r1 * r2;
    const divisors = nonZero(9).filter((a) => product % a === 0 && Math.abs(product / a) <= 9);
    const a = rng.pick(divisors);
    return { r1, r2, a, b: -(r1 + r2), c: product / a };
  },
  check: ({ b }) => (b === 0 ? 'the right side has a number beside m' : null),
  solve: ({ r1 }) => asScalar(R(r1)),
  exact({ a, b, c }, correct) {
    if (correct.kind !== 'scalar') return 'm is a number';
    const m = correct.value;
    if (m.sign() <= 0) return 'm is positive';
    // au + mv = t((m + b)u + cv): t from v, then the u parts must agree.
    const t = m.div(R(c));
    return R(a).equals(t.mul(m.add(R(b)))) ? null : 'the two are not parallel at m';
  },
  numbers: ({ a, b, c }) => [R(a), R(b), R(c)],
  latex: ({ a, b, c }) => ({
    left: `${coeff(a)}u + mv`,
    right: `\\left(m ${plus(b)}\\right)u ${plus(c, 'v')}`,
  }),
  affix: () => ({ before: unknown('m') }),
  steps({ a, b, c, r1, r2 }, correct) {
    const mb = `m ${plus(b)}`;
    const [qa, qb, qc] = [R(1), R(b), R(-a * c)];
    return [
      {
        labelKey: 'h_eq_parallel_ratio',
        latex: `${coeff(a)}u + mv = t\\left[\\left(${mb}\\right)u ${plus(c, 'v')}\\right] \\;\\Rightarrow\\; \\frac{${a}}{${mb}} = \\frac{m}{${c}}`,
      },
      {
        labelKey: 'h_cross_multiply',
        latex: `m\\left(${mb}\\right) = (${a})(${c}) \\;\\Rightarrow\\; ${quadraticLatex(qa, qb, qc, 'm')} = 0`,
      },
      {
        labelKey: 'h_quadratic',
        latex: `${factoredLatex(qa, rationalRoots(qa, qb, qc) ?? [], 'm')} \\;\\Rightarrow\\; m = ${r2},\\; ${r1}`,
      },
      { labelKey: 'h_pick_positive', params: { x: 'm' }, latex: `m = ${r1}`, value: correct },
    ];
  },
});

export const collinearM = hard({
  skill: 'v_vector_eq',
  sample: (rng) => ({
    a1: rng.int(-4, 4),
    a2: rng.int(-4, 4),
    b1: rng.int(-4, 4),
    b2: rng.int(-4, 4),
    t: rng.pick([-2, -1, 2, 3]),
  }),
  check: ({ a1, a2, b1, b2 }) => (a1 === b1 || a2 === b2 ? 'AB has both parts' : null),
  solve: ({ a1, b1, t }) => asScalar(R(a1 + t * (b1 - a1))),
  exact({ a1, a2, b1, b2, t }, correct) {
    if (correct.kind !== 'scalar') return 'm is a number';
    const C = at(correct.value, R(a2 + t * (b2 - a2)));
    const A = at(R(a1), R(a2));
    return det2(minus(C, A), minus(at(R(b1), R(b2)), A)).isZero() ? null : 'not on one line';
  },
  numbers: ({ a1, a2, b1, b2, t }) => [a1, a2, b1, b2, a2 + t * (b2 - a2)].map((v) => R(v)),
  latex: ({ a1, a2, b1, b2, t }) => ({
    a: linearLatex([R(a1), R(a2)], UV),
    b: linearLatex([R(b1), R(b2)], UV),
    c: `mu ${plus(a2 + t * (b2 - a2), 'v')}`,
  }),
  affix: () => ({ before: unknown('m') }),
  steps({ a1, a2, b1, b2, t }, correct) {
    const c2 = a2 + t * (b2 - a2);
    const m = a1 + t * (b1 - a1);
    const head = a1 === 0 ? 'm' : `m ${plus(-a1)}`;
    return [
      {
        labelKey: 'express_subtract',
        latex: chain(
          `${arrow('A', 'B')} = ${arrow('O', 'B')} - ${arrow('O', 'A')}`,
          uv(at(R(b1 - a1), R(b2 - a2))),
        ),
      },
      {
        labelKey: 'express_subtract',
        latex: `${arrow('A', 'C')} = ${arrow('O', 'C')} - ${arrow('O', 'A')} = \\left(${head}\\right)u ${plus(c2 - a2, 'v')}`,
      },
      {
        labelKey: 'h_collinear_rule',
        latex: `\\begin{cases} ${head} = ${coeff(b1 - a1)}t \\\\ ${c2 - a2} = ${coeff(b2 - a2)}t \\end{cases}`,
      },
      {
        labelKey: 'h_eq_back',
        latex: `t = \\frac{${c2 - a2}}{${b2 - a2}} = ${t} \\;\\Rightarrow\\; m = ${a1} + (${b1 - a1})(${t}) = ${m}`,
        value: correct,
      },
    ];
  },
});
