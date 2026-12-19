import { Rational } from '@/lib/core/rational';
import { Surd } from '@/lib/core/surd';
import { arrow, factor, num, surd } from '../latex';
import { cross, dot, normSq, sub } from '../ops';
import { asSurd, asVector } from '../school/form';
import type { Vec } from '../types';
import type { Step } from '../worked';
import {
  addChain,
  chain,
  factoredLatex,
  ijk,
  normChain,
  quadraticLatex,
  R,
  rationalRoots,
  S,
  scaleChain,
  subChain,
  tupleOf,
} from './kit';
import { hard } from './spec';

// Rows 4 to 6 of sets 2–4: points in space found from a condition (on an axis, a right angle, a length),
// points of a parallelogram and a triangle, and points along a line.

const AXIS_NAMES = ['x', 'y', 'z'] as const;
/** The coordinate plane where one coordinate is zero: yz, xz or xy. */
const PLANE_NAMES = ['yz', 'xz', 'xy'] as const;

const vec = (parts: readonly number[]): Vec => parts.map((part) => R(part));
const point = (name: string, v: Vec): string => `${name}${tupleOf(v)}`;
const sumSq = (parts: readonly number[]): number => parts.reduce((s, p) => s + p * p, 0);
const isZeroVec = (v: Vec): boolean => v.every((part) => part.isZero());
/** 3 as a coefficient: nothing for 1, a bare sign for −1. */
const coeff = (k: number): string => (k === 1 ? '' : k === -1 ? '-' : String(k));
/** "+ 3" or "− 3" after a term, with body after the number. */
const plus = (k: number, body = ''): string =>
  `${k < 0 ? '-' : '+'} ${Math.abs(k) === 1 && body ? '' : Math.abs(k)}${body}`;
const three = (draw: () => number): number[] => [draw(), draw(), draw()];
/** The point on an axis at the given coordinate. */
const onAxis = (ax: number, value: Rational): Vec =>
  [0, 1, 2].map((i) => (i === ax ? value : Rational.ZERO));
/** (0, 0, z): a point on an axis with its coordinate still unknown. */
const axisLatex = (ax: number): string =>
  `\\left(${[0, 1, 2].map((i) => (i === ax ? AXIS_NAMES[ax] : '0')).join(', ')}\\right)`;
/** A − P for P on an axis: (a₁, a₂, a₃ − z). */
const fromAxisLatex = (A: readonly number[], ax: number): string => {
  const x = AXIS_NAMES[ax];
  const parts = A.map((a, i) => (i !== ax ? String(a) : a === 0 ? `-${x}` : `${a} - ${x}`));
  return `\\left(${parts.join(', ')}\\right)`;
};

/** |PA|² for P on an axis, written out, expanded and collected into a quadratic in the coordinate. */
function distSqLatex(label: string, A: readonly number[], ax: number): string {
  const x = AXIS_NAMES[ax];
  const a = A[ax];
  const written = A.map((part, i) =>
    i !== ax ? `${factor(R(part))}^2` : a === 0 ? `${x}^2` : `\\left(${x} ${plus(-a)}\\right)^2`,
  );
  const others = A.filter((_, i) => i !== ax).map((part) => String(part * part));
  const opened = a === 0 ? `${x}^2` : `${x}^2 ${plus(-2 * a, x)} ${plus(a * a)}`;
  const collected = quadraticLatex(R(1), R(-2 * a), R(sumSq(A)), x);
  return chain(`|${label}|^2`, written.join(' + '), [...others, opened].join(' + '), collected);
}

const equidistantAt = (A: readonly number[], B: readonly number[], ax: number): Rational =>
  R(sumSq(B) - sumSq(A), 2 * (B[ax] - A[ax]));

export const axisEquidistant = hard({
  skill: 'v_space',
  sample: (rng) => ({
    ax: rng.int(0, 2),
    A: three(() => rng.int(-5, 5)),
    B: three(() => rng.int(-5, 5)),
  }),
  check({ ax, A, B }) {
    if (A[ax] === B[ax]) return 'A and B differ along the axis';
    const t = equidistantAt(A, B, ax);
    if (!t.isInteger() || t.isZero()) return 'P has a whole nonzero coordinate';
    return Math.abs(t.n) > 9 ? 'P stays near' : null;
  },
  solve: ({ ax, A, B }) => asVector(onAxis(ax, equidistantAt(A, B, ax))),
  exact({ ax, A, B }, correct) {
    if (correct.kind !== 'vector') return 'P is a point';
    const P = correct.value.map((part) => part.toRational());
    if (P.some((part, i) => i !== ax && !part.isZero())) return 'P is not on the axis';
    return normSq(sub(vec(A), P)).equals(normSq(sub(vec(B), P))) ? null : 'PA ≠ PB';
  },
  numbers: ({ A, B }) => [...A, ...B].map((part) => R(part)),
  products: ({ A, B }) => [...A, ...B].map((part) => S(part * part)),
  between: ({ A, B }) => [S(sumSq(A)), S(sumSq(B))],
  params: ({ ax }) => ({ axis: AXIS_NAMES[ax] }),
  latex: ({ A, B }) => ({ a: point('A', vec(A)), b: point('B', vec(B)) }),
  steps({ ax, A, B }, correct): Step[] {
    const x = AXIS_NAMES[ax];
    const t = equidistantAt(A, B, ax);
    const lead = 2 * (B[ax] - A[ax]);
    return [
      { labelKey: 'h_axis_point', params: { axis: x }, latex: `P = ${axisLatex(ax)}` },
      { labelKey: 'h_dist_sq', params: { p: 'PA' }, latex: distSqLatex('PA', A, ax) },
      { labelKey: 'h_dist_sq', params: { p: 'PB' }, latex: distSqLatex('PB', B, ax) },
      {
        labelKey: 'h_equidistant_solve',
        params: { x },
        latex: `${quadraticLatex(R(1), R(-2 * A[ax]), R(sumSq(A)), x)} = ${quadraticLatex(R(1), R(-2 * B[ax]), R(sumSq(B)), x)} \\;\\Rightarrow\\; ${coeff(lead)}${x} = ${sumSq(B) - sumSq(A)} \\;\\Rightarrow\\; ${x} = ${num(t)}`,
      },
      {
        labelKey: 'h_answer_point',
        params: { p: 'P' },
        latex: `P${tupleOf(onAxis(ax, t))}`,
        value: correct,
      },
    ];
  },
});

/** PA · PB for P on an axis, as a quadratic in its coordinate: [a, b, c]. */
const rightAngleQuadratic = (
  A: readonly number[],
  B: readonly number[],
  ax: number,
): [Rational, Rational, Rational] => {
  const rest = A.reduce((s, a, i) => (i === ax ? s : s + a * B[i]), 0);
  return [R(1), R(-(A[ax] + B[ax])), R(A[ax] * B[ax] + rest)];
};

const rightAngleRoots = (A: readonly number[], B: readonly number[], ax: number) =>
  rationalRoots(...rightAngleQuadratic(A, B, ax));

export const rightAngleOnAxis = hard({
  skill: 'v_space',
  sample: (rng) => ({
    ax: rng.int(0, 2),
    A: three(() => rng.int(-5, 5)),
    B: three(() => rng.int(-5, 5)),
  }),
  check({ ax, A, B }) {
    const roots = rightAngleRoots(A, B, ax);
    if (!roots || roots.length !== 2) return 'two points';
    if (roots.some((r) => !r.isInteger() || Math.abs(r.n) > 9)) return 'whole points nearby';
    if (roots[1].isZero()) return 'P is not the origin';
    const P = onAxis(ax, roots[1]);
    return isZeroVec(sub(vec(A), P)) || isZeroVec(sub(vec(B), P)) ? 'P is not A or B' : null;
  },
  solve: ({ ax, A, B }) => {
    const roots = rightAngleRoots(A, B, ax);
    if (!roots || roots.length !== 2) throw new Error('no right angle on the axis');
    return asVector(onAxis(ax, roots[1]));
  },
  exact({ ax, A, B }, correct) {
    if (correct.kind !== 'vector') return 'P is a point';
    const P = correct.value.map((part) => part.toRational());
    if (P.some((part, i) => i !== ax && !part.isZero())) return 'P is not on the axis';
    return dot(sub(vec(A), P), sub(vec(B), P)).isZero() ? null : 'the angle is not right';
  },
  numbers: ({ A, B }) => [...A, ...B].map((part) => R(part)),
  products: ({ A, B }) => A.map((a, i) => S(a * B[i])),
  params: ({ ax }) => ({ axis: AXIS_NAMES[ax] }),
  latex: ({ A, B }) => ({ a: point('A', vec(A)), b: point('B', vec(B)) }),
  steps({ ax, A, B }, correct): Step[] {
    const x = AXIS_NAMES[ax];
    const [qa, qb, qc] = rightAngleQuadratic(A, B, ax);
    const roots = rationalRoots(qa, qb, qc) ?? [];
    const factorOf = (a: number) => (a === 0 ? `-${x}` : `${a} - ${x}`);
    const written = A.map((a, i) =>
      i === ax
        ? `\\left(${factorOf(a)}\\right)\\left(${factorOf(B[i])}\\right)`
        : `(${a})(${B[i]})`,
    );
    const opened = A.map((a, i) =>
      i === ax ? `${x}^2 ${plus(-(a + B[i]), x)} ${plus(a * B[i])}` : String(a * B[i]),
    );
    return [
      { labelKey: 'h_axis_point', params: { axis: x }, latex: `P = ${axisLatex(ax)}` },
      {
        labelKey: 'h_right_angle_dot',
        latex: `${arrow('P', 'A')} = ${fromAxisLatex(A, ax)},\\; ${arrow('P', 'B')} = ${fromAxisLatex(B, ax)}`,
      },
      {
        labelKey: 'h_dot',
        params: { a: 'PA', b: 'PB' },
        latex: `${chain(written.join(' + '), opened.join(' + '), quadraticLatex(qa, qb, qc, x))} = 0`,
      },
      {
        labelKey: 'h_quadratic',
        latex: `${factoredLatex(qa, roots, x)} \\;\\Rightarrow\\; ${x} = ${roots.map(num).join(',\\; ')}`,
      },
      {
        labelKey: 'h_pick_larger',
        params: { x },
        latex: `P${tupleOf(onAxis(ax, roots[roots.length - 1]))}`,
        value: correct,
      },
    ];
  },
});

export const axisAtDistance = hard({
  skill: 'v_space',
  sample: (rng) => ({ ax: rng.int(0, 2), A: three(() => rng.int(-5, 5)), k: rng.int(1, 6) }),
  check({ ax, A, k }) {
    const rest = sumSq(A) - A[ax] * A[ax];
    if (rest === 0) return 'A is off the axis';
    return rest + k * k > 100 ? 'the length stays small' : null;
  },
  solve: ({ ax, A, k }) => asVector(onAxis(ax, R(A[ax] + k))),
  exact({ ax, A, k }, correct) {
    if (correct.kind !== 'vector') return 'P is a point';
    const P = correct.value.map((part) => part.toRational());
    if (P.some((part, i) => i !== ax && !part.isZero())) return 'P is not on the axis';
    const d2 = R(sumSq(A) - A[ax] * A[ax] + k * k);
    if (!normSq(sub(vec(A), P)).equals(d2)) return 'PA has the wrong length';
    // The other point at that distance is the mirror image of P in the foot of A on the axis.
    const other = R(2 * A[ax]).sub(P[ax]);
    return other.compare(P[ax]) < 0 ? null : 'P is not the larger one';
  },
  numbers: ({ A }) => A.map((part) => R(part)),
  products: ({ A, k }) => [...A.map((part) => S(part * part)), S(k * k)],
  between: ({ ax, A, k }) => [S(sumSq(A) - A[ax] * A[ax] + k * k)],
  params: ({ ax }) => ({ axis: AXIS_NAMES[ax] }),
  latex: ({ ax, A, k }) => ({
    a: point('A', vec(A)),
    d: surd(Surd.sqrt(R(sumSq(A) - A[ax] * A[ax] + k * k))),
  }),
  steps({ ax, A, k }, correct): Step[] {
    const x = AXIS_NAMES[ax];
    const a = A[ax];
    const rest = sumSq(A) - a * a;
    const d2 = rest + k * k;
    const inner = a === 0 ? x : `${x} ${plus(-a)}`;
    const shift = a === 0 ? x : `\\left(${inner}\\right)`;
    const others = A.filter((_, i) => i !== ax).map((part) => `${factor(R(part))}^2`);
    const d = surd(Surd.sqrt(R(d2)));
    return [
      { labelKey: 'h_axis_point', params: { axis: x }, latex: `P = ${axisLatex(ax)}` },
      {
        labelKey: 'h_dist_sq',
        params: { p: 'PA' },
        latex: chain(`|PA|^2`, [...others, `${shift}^2`].join(' + '), `${rest} + ${shift}^2`),
      },
      {
        labelKey: 'h_distance_root',
        latex: `${rest} + ${shift}^2 = \\left(${d}\\right)^2 = ${d2} \\;\\Rightarrow\\; ${shift}^2 = ${k * k} \\;\\Rightarrow\\; ${inner} = \\pm ${k}`,
      },
      {
        labelKey: 'h_two_values',
        latex: `${x} = ${a} + ${k} = ${a + k},\\quad ${x} = ${a} - ${k} = ${a - k}`,
      },
      {
        labelKey: 'h_pick_larger',
        params: { x },
        latex: `P${tupleOf(onAxis(ax, R(a + k)))}`,
        value: correct,
      },
    ];
  },
});

/** Three points that are not on one line. */
const noLine = (A: Vec, B: Vec, C: Vec): boolean => !isZeroVec(cross(sub(B, A), sub(C, A)));
const half = (v: Vec): Vec => v.map((part) => part.div(R(2)));
const plusVec = (u: Vec, v: Vec): Vec => u.map((part, i) => part.add(v[i]));
const fits = (v: Vec, max: number): boolean => v.every((part) => part.abs().compare(R(max)) <= 0);
const centreOf = (B: readonly number[], D: readonly number[]): Vec => half(plusVec(vec(B), vec(D)));

export const parallelogramCenter = hard({
  skill: 'v_points',
  sample: (rng) => ({
    A: three(() => rng.int(-4, 4)),
    B: three(() => rng.int(-4, 4)),
    D: three(() => rng.int(-4, 4)),
  }),
  check({ A, B, D }) {
    if (!noLine(vec(A), vec(B), vec(D))) return 'a real parallelogram';
    const C = sub(plusVec(vec(B), vec(D)), vec(A));
    if (!fits(C, 9)) return 'C stays near';
    // M with at least one half, so the centre is not read off by eye.
    return centreOf(B, D).every((part) => part.isInteger()) ? 'M has a half' : null;
  },
  solve: ({ A, D }) => asVector(sub(vec(D), vec(A))),
  exact({ A, B, D }, correct) {
    if (correct.kind !== 'vector') return 'AD is a vector';
    const AD = correct.value.map((part) => part.toRational());
    // ABCD is a parallelogram exactly when AB + AD = AC, with C found from M on the diagonal AC.
    const C = sub(
      centreOf(B, D).map((part) => part.mul(R(2))),
      vec(A),
    );
    const AC = sub(C, vec(A));
    const AB = sub(vec(B), vec(A));
    return plusVec(AB, AD).every((part, i) => part.equals(AC[i])) ? null : 'AD is wrong';
  },
  numbers: ({ A, B, D }) => [...vec(A), ...vec(B), ...centreOf(B, D)],
  latex: ({ A, B, D }) => ({
    a: point('A', vec(A)),
    b: point('B', vec(B)),
    m: point('M', centreOf(B, D)),
    ad: arrow('A', 'D'),
  }),
  steps({ A, B, D }, correct): Step[] {
    const M = centreOf(B, D);
    const twoM = M.map((part) => part.mul(R(2)));
    const written = M.map((part, i) => `2\\left(${num(part)}\\right) - ${factor(R(B[i]))}`);
    return [
      {
        labelKey: 'h_center_mid',
        latex: `M = \\frac{B + D}{2} \\;\\Rightarrow\\; D = 2M - B`,
      },
      {
        labelKey: 'h_put',
        latex: chain(
          `D = \\left(${written.join(', ')}\\right)`,
          `\\left(${twoM.map((part, i) => `${num(part)} - ${factor(R(B[i]))}`).join(', ')}\\right)`,
          tupleOf(vec(D)),
        ),
      },
      {
        labelKey: 'h_points',
        params: { a: 'AD' },
        latex: `${arrow('A', 'D')} = ${subChain(vec(D), vec(A))}`,
      },
      {
        labelKey: 'h_to_ijk',
        latex: `${arrow('A', 'D')} = ${ijk(sub(vec(D), vec(A)))}`,
        value: correct,
      },
    ];
  },
});

const cornerC = (A: readonly number[], B: readonly number[], D: readonly number[]): Vec =>
  sub(plusVec(vec(B), vec(D)), vec(A));

export const parallelogramMidpoint = hard({
  skill: 'v_points',
  sample: (rng) => ({
    A: three(() => rng.int(-4, 4)),
    B: three(() => rng.int(-4, 4)),
    D: three(() => rng.int(-4, 4)),
  }),
  check({ A, B, D }) {
    if (!noLine(vec(A), vec(B), vec(D))) return 'a real parallelogram';
    const C = cornerC(A, B, D);
    if (!fits(C, 9)) return 'C stays near';
    const E = half(plusVec(C, vec(D)));
    return E.every((part) => part.isInteger()) ? 'E has a half' : null;
  },
  solve: ({ A, B, D }) => asVector(sub(half(plusVec(cornerC(A, B, D), vec(D))), vec(A))),
  exact({ A, B, D }, correct) {
    if (correct.kind !== 'vector') return 'AE is a vector';
    // AE = AD + ½DC = AD + ½AB, a walk along the sides.
    const AB = sub(vec(B), vec(A));
    const AD = sub(vec(D), vec(A));
    const AE = plusVec(AD, half(AB));
    return correct.value.every((part, i) => part.toRational().equals(AE[i])) ? null : 'AE is wrong';
  },
  numbers: ({ A, B, D }) => [...A, ...B, ...D].map((part) => R(part)),
  latex: ({ A, B, D }) => ({
    a: point('A', vec(A)),
    b: point('B', vec(B)),
    d: point('D', vec(D)),
    ae: arrow('A', 'E'),
  }),
  steps({ A, B, D }, correct): Step[] {
    const AB = sub(vec(B), vec(A));
    const C = plusVec(vec(D), AB);
    const E = half(plusVec(C, vec(D)));
    const sums = C.map((part, i) => `\\frac{${num(part)} + ${factor(R(D[i]))}}{2}`);
    return [
      {
        labelKey: 'h_parallelogram_c',
        latex: `${arrow('A', 'B')} = ${subChain(vec(B), vec(A))},\\; C = D + ${arrow('A', 'B')} = ${addChain(vec(D), AB)}`,
      },
      {
        labelKey: 'h_midpoint',
        params: { p: 'E', side: 'CD' },
        latex: chain(`E = \\left(${sums.join(', ')}\\right)`, tupleOf(E)),
      },
      {
        labelKey: 'h_points',
        params: { a: 'AE' },
        latex: `${arrow('A', 'E')} = ${subChain(E, vec(A))}`,
      },
      {
        labelKey: 'h_to_ijk',
        latex: `${arrow('A', 'E')} = ${ijk(sub(E, vec(A)))}`,
        value: correct,
      },
    ];
  },
});

const centroidOf = (A: readonly number[], B: readonly number[], C: readonly number[]): Vec =>
  A.map((a, i) => R(a + B[i] + C[i], 3));

export const centroidMedian = hard({
  skill: 'v_points',
  sample: (rng) => ({
    A: three(() => rng.int(-4, 4)),
    B: three(() => rng.int(-4, 4)),
    C: three(() => rng.int(-4, 4)),
  }),
  check({ A, B, C }) {
    if (!noLine(vec(A), vec(B), vec(C))) return 'a real triangle';
    if (A.some((a, i) => (a + B[i]) % 2 !== 0)) return 'the midpoint of AB is whole';
    return centroidOf(A, B, C).every((part) => part.isInteger()) ? null : 'G is whole';
  },
  solve: ({ A, B, C }) => {
    const M = half(plusVec(vec(A), vec(B)));
    return asSurd(Surd.sqrt(normSq(sub(M, vec(C)))));
  },
  exact({ A, B, C }, correct) {
    if (correct.kind !== 'surd') return 'a length';
    // G is two thirds of the way down the median from C: |CM| = (3/2)|CG|.
    const CG = sub(centroidOf(A, B, C), vec(C));
    const expected = normSq(CG).mul(R(9, 4));
    return correct.value.square().equals(expected) ? null : 'the median is wrong';
  },
  numbers: ({ A, B, C }) => [...vec(A), ...vec(B), ...centroidOf(A, B, C)],
  between: ({ A, B, C }) => [S(normSq(sub(half(plusVec(vec(A), vec(B))), vec(C))))],
  latex: ({ A, B, C }) => ({
    a: point('A', vec(A)),
    b: point('B', vec(B)),
    g: point('G', centroidOf(A, B, C)),
  }),
  steps({ A, B, C }, correct): Step[] {
    const G = centroidOf(A, B, C);
    const M = half(plusVec(vec(A), vec(B)));
    const CM = sub(M, vec(C));
    const written = G.map((g, i) => `3(${num(g)}) - ${factor(R(A[i]))} - ${factor(R(B[i]))}`);
    const sums = A.map((a, i) => `\\frac{${a} + ${factor(R(B[i]))}}{2}`);
    return [
      {
        labelKey: 'h_centroid_point',
        latex: chain(`C = 3G - A - B`, `\\left(${written.join(', ')}\\right)`, tupleOf(vec(C))),
      },
      {
        labelKey: 'h_midpoint',
        params: { p: 'M', side: 'AB' },
        latex: chain(`M = \\left(${sums.join(', ')}\\right)`, tupleOf(M)),
      },
      {
        labelKey: 'h_points',
        params: { a: 'CM' },
        latex: `${arrow('C', 'M')} = ${subChain(M, vec(C))}`,
      },
      {
        labelKey: 'h_norm',
        params: { a: 'CM' },
        latex: normChain('CM', CM),
        value: correct,
        visual: { kind: 'norm', v: CM, name: 'CM' },
      },
    ];
  },
});

/** m : n with m > n, for a point outside the segment beyond B. */
const OUTSIDE = [
  [2, 1],
  [3, 1],
  [3, 2],
  [4, 1],
  [4, 3],
  [5, 2],
] as const;

const endB = (m: number, n: number, A: readonly number[], w: readonly number[]): Vec =>
  vec(A.map((a, i) => a + (m - n) * w[i]));

export const externalDivision = hard({
  skill: 'v_endpoint',
  sample: (rng) => {
    const [m, n] = rng.pick(OUTSIDE);
    return { m, n, A: three(() => rng.int(-5, 5)), w: three(() => rng.int(-2, 2)) };
  },
  check({ m, n, A, w }) {
    if (w.every((part) => part === 0)) return 'A and B differ';
    return fits(endB(m, n, A, w), 9) ? null : 'B stays near';
  },
  solve: ({ m, A, w }) => asVector(vec(A.map((a, i) => a + m * w[i]))),
  exact({ m, n, A, w }, correct) {
    if (correct.kind !== 'vector') return 'P is a point';
    const P = correct.value.map((part) => part.toRational());
    // n·AP = m·BP as vectors: the lengths are m : n and both point away from A.
    const AP = sub(P, vec(A));
    const BP = sub(P, endB(m, n, A, w));
    return AP.every((part, i) => part.mul(R(n)).equals(BP[i].mul(R(m))))
      ? null
      : 'not m : n outside';
  },
  numbers: ({ m, n, A, w }) => [R(m), R(n), ...vec(A), ...endB(m, n, A, w)],
  params: ({ m, n }) => ({ m: String(m), n: String(n) }),
  latex: ({ m, n, A, w }) => ({ a: point('A', vec(A)), b: point('B', endB(m, n, A, w)) }),
  steps({ m, n, A, w }, correct): Step[] {
    const B = endB(m, n, A, w);
    const AB = sub(B, vec(A));
    const k = R(m, m - n);
    const AP = AB.map((part) => part.mul(k));
    return [
      {
        labelKey: 'h_external_ratio',
        params: { m: String(m), n: String(n), k: String(m - n) },
        latex: `${arrow('A', 'P')} = \\frac{${m}}{${m - n}}${arrow('A', 'B')}`,
      },
      {
        labelKey: 'h_points',
        params: { a: 'AB' },
        latex: `${arrow('A', 'B')} = ${subChain(B, vec(A))}`,
      },
      { labelKey: 'h_scale', latex: `${arrow('A', 'P')} = ${scaleChain(k, AB)}` },
      {
        labelKey: 'h_add_point',
        latex: `P = A + ${arrow('A', 'P')} = ${addChain(vec(A), AP)}`,
        value: correct,
      },
    ];
  },
});

/** Whole vectors with whole lengths: a² + b² + c² = L². */
const QUADRUPLES: readonly (readonly [readonly [number, number, number], number])[] = [
  [[1, 2, 2], 3],
  [[0, 3, 4], 5],
  [[2, 3, 6], 7],
  [[1, 4, 8], 9],
  [[4, 4, 7], 9],
  [[2, 6, 9], 11],
  [[6, 6, 7], 11],
];
const ORDERS = [
  [0, 1, 2],
  [1, 2, 0],
  [2, 0, 1],
  [0, 2, 1],
  [2, 1, 0],
  [1, 0, 2],
] as const;

const endAlong = (A: readonly number[], q: readonly number[], s: number): Vec =>
  vec(A.map((a, i) => a + s * q[i]));

export const pointAtLength = hard({
  skill: 'v_endpoint',
  sample: (rng) => {
    const [base, L] = rng.pick(QUADRUPLES);
    const q = rng.pick(ORDERS).map((i) => base[i] * rng.pick([1, -1]));
    return { A: three(() => rng.int(-3, 3)), q, L, s: rng.pick([1, 2]), t: rng.pick([1, 2, 3]) };
  },
  check({ A, q, s, t }) {
    if (s === t) return 'P is not B';
    return fits(endAlong(A, q, s), 9) ? null : 'B stays near';
  },
  solve: ({ A, q, t }) => asVector(endAlong(A, q, t)),
  exact({ A, q, s, L, t }, correct) {
    if (correct.kind !== 'vector') return 'P is a point';
    const AP = sub(
      correct.value.map((part) => part.toRational()),
      vec(A),
    );
    const AB = vec(q.map((part) => s * part));
    // The right length, and the same way as AB: AP · AB = |AP||AB|.
    if (!normSq(AP).equals(R(t * t * L * L))) return 'AP has the wrong length';
    return dot(AP, AB).equals(R(t * s * L * L)) ? null : 'AP points away from B';
  },
  numbers: ({ A, q, s }) => [...vec(A), ...endAlong(A, q, s)],
  products: ({ q, s }) => q.map((part) => S(s * part * s * part)),
  params: ({ L, t }) => ({ d: String(t * L) }),
  latex: ({ A, q, s }) => ({ a: point('A', vec(A)), b: point('B', endAlong(A, q, s)) }),
  steps({ A, q, s, L, t }, correct): Step[] {
    const B = endAlong(A, q, s);
    const AB = sub(B, vec(A));
    const unit = AB.map((part) => part.div(R(s * L)));
    const AP = unit.map((part) => part.mul(R(t * L)));
    return [
      {
        labelKey: 'h_points',
        params: { a: 'AB' },
        latex: `${arrow('A', 'B')} = ${subChain(B, vec(A))}`,
      },
      {
        labelKey: 'h_norm',
        params: { a: 'AB' },
        latex: normChain(arrow('A', 'B'), AB),
        visual: { kind: 'norm', v: AB, name: 'AB' },
      },
      { labelKey: 'h_unit_vector', latex: `\\frac{1}{${s * L}}${tupleOf(AB)} = ${tupleOf(unit)}` },
      {
        labelKey: 'h_length_times',
        params: { d: String(t * L) },
        latex: `${arrow('A', 'P')} = ${scaleChain(R(t * L), unit)}`,
      },
      {
        labelKey: 'h_add_point',
        latex: `P = A + ${arrow('A', 'P')} = ${addChain(vec(A), AP)}`,
        value: correct,
      },
    ];
  },
});

/** t at which A + tv reaches the plane where coordinate ax is zero. */
const hitAt = (A: readonly number[], v: readonly number[], ax: number): Rational =>
  R(-A[ax], v[ax]);
const hitPoint = (A: readonly number[], v: readonly number[], ax: number): Vec =>
  vec(A).map((a, i) => a.add(hitAt(A, v, ax).mul(R(v[i]))));

export const planeHit = hard({
  skill: 'v_endpoint',
  sample: (rng) => ({
    ax: rng.int(0, 2),
    A: three(() => rng.int(-6, 6)),
    v: three(() => rng.int(-3, 3)),
  }),
  check({ ax, A, v }) {
    if (v.some((part) => part === 0)) return 'v has all three parts';
    if (A[ax] === 0) return 'A starts off the plane';
    const t = hitAt(A, v, ax);
    if (t.sign() <= 0) return 'the point moves towards the plane';
    return t.isInteger() || t.d > 3 ? 't is a simple fraction' : null;
  },
  solve: ({ ax, A, v }) => asVector(hitPoint(A, v, ax)),
  exact({ ax, A, v }, correct) {
    if (correct.kind !== 'vector') return 'P is a point';
    const P = correct.value.map((part) => part.toRational());
    if (!P[ax].isZero()) return 'P is not on the plane';
    // AP is parallel to v and points the same way.
    const AP = sub(P, vec(A));
    if (!isZeroVec(cross(AP, vec(v)))) return 'P is off the path';
    return dot(AP, vec(v)).sign() > 0 ? null : 'P is behind A';
  },
  numbers: ({ A, v }) => [...A, ...v].map((part) => R(part)),
  params: ({ ax }) => ({ plane: PLANE_NAMES[ax] }),
  latex: ({ A, v }) => ({ a: point('A', vec(A)), v: ijk(vec(v)) }),
  steps({ ax, A, v }, correct): Step[] {
    const t = hitAt(A, v, ax);
    const parts = A.map((a, i) => (a === 0 ? `${coeff(v[i])}t` : `${a} ${plus(v[i], 't')}`));
    const put = A.map((a, i) => `${a} + (${v[i]})\\left(${num(t)}\\right)`);
    return [
      {
        labelKey: 'h_line_point',
        latex: `P = A + t\\mathbf{v} = \\left(${parts.join(', ')}\\right)`,
      },
      {
        labelKey: 'h_plane_zero',
        params: { plane: PLANE_NAMES[ax], x: AXIS_NAMES[ax] },
        latex: `${A[ax]} ${plus(v[ax], 't')} = 0 \\;\\Rightarrow\\; t = ${num(t)}`,
      },
      {
        labelKey: 'h_put',
        latex: chain(`P = \\left(${put.join(', ')}\\right)`, tupleOf(hitPoint(A, v, ax))),
        value: correct,
      },
    ];
  },
});
