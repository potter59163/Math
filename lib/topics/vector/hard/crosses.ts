import { thVector } from '@/lib/content/th.vector';
import { thVectorHard } from '@/lib/content/th.vector.hard';
import { Rational } from '@/lib/core/rational';
import { Surd } from '@/lib/core/surd';
import { fillTokens } from '@/lib/core/tokens';
import { arrow, num, surd } from '../latex';
import { cross, dot, normSq, sub } from '../ops';
import { asScalar, asSurd, asSurdVector, asVector } from '../school/form';
import type { Vec } from '../types';
import type { Step } from '../worked';
import {
  coeff,
  crossLatex,
  dotChain,
  factoredLatex,
  ijk,
  ijkWith,
  normChain,
  plus,
  quadraticLatex,
  R,
  ratioChain,
  rationalRoots,
  S,
  scaleChain,
  subChain,
  tupleOf,
  tupleWith,
} from './kit';
import { hard } from './spec';

// Rows 17 to 20 of sets 2–4: cross products with unknowns or brackets, what a cross product measures
// (a normal, a sine, a height), areas and volumes.

const vec = (parts: readonly number[]): Vec => parts.map((part) => R(part));
const three = (draw: () => number): number[] => [draw(), draw(), draw()];
const isZeroVec = (v: Vec): boolean => v.every((part) => part.isZero());
const fits = (v: Vec, max: number): boolean => v.every((part) => part.abs().compare(R(max)) <= 0);
const unknown = (name: string) => fillTokens(thVector.answer.unknown, { x: name });
const bold = (name: string) => `\\mathbf{${name}}`;
const [U, V, W] = [bold('u'), bold('v'), bold('w')];
const point = (name: string, v: Vec): string => `${name}${tupleOf(v)}`;
const shifted = (A: readonly number[], d: readonly number[], k = 1): Vec =>
  vec(A.map((a, i) => a + k * d[i]));
const tidy = (value: Surd): boolean => value.coeff.d <= 12 && value.radicand <= 200;
const sizeOf = (v: Vec): Surd => Surd.sqrt(normSq(v));
const SIGNED = [-3, -2, -1, 1, 2, 3] as const;

const isPlain = (name: string): boolean => /^[A-Za-z]{1,2}$/.test(name);

/** x × y worked by the determinant, ending on the vector. */
function crossStep(x: Vec, y: Vec, [xn, yn]: [string, string], [xt, yt]: [string, string]): Step {
  const name = `${xn} \\times ${yn}`;
  const step: Step = {
    labelKey: 'h_cross',
    params: { a: xt, b: yt },
    latex: crossLatex(x, y, name, tupleOf(cross(x, y))),
  };
  // A clip animates the product only when both factors have a short plain name (u, AB), not u × v.
  if (isPlain(xt) && isPlain(yt)) step.visual = { kind: 'cross', a: x, b: y, names: [xt, yt] };
  return step;
}

/** lm + k with the m term first, tidily: 2m − 4, −m + 3, 5. */
function linM(k: Rational, l: Rational): string {
  if (l.isZero()) return num(k);
  const lm = l.equals(R(1)) ? 'm' : l.equals(R(-1)) ? '-m' : `${num(l)}m`;
  if (k.isZero()) return lm;
  return `${lm} ${k.sign() < 0 ? '-' : '+'} ${num(k.abs())}`;
}

// ── Row 17: cross products ─────────────────────────────────────────────────────────────────────

const comboOf = (u: Vec, v: Vec, p: number, q: number): Vec =>
  u.map((part, i) => part.mul(R(p)).add(v[i].mul(R(q))));
const combo = (p: number, q: number): string => `${coeff(p)}${U} ${plus(q, V)}`;

export const crossCombo = hard({
  skill: 'v_cross',
  sample: (rng) => ({
    u: three(() => rng.int(-3, 3)),
    v: three(() => rng.int(-3, 3)),
    p: rng.int(1, 3),
    q: rng.pick(SIGNED),
    r: rng.int(1, 3),
    s: rng.pick(SIGNED),
  }),
  check({ u, v, p, q, r, s }) {
    const k = p * s - q * r;
    if (Math.abs(k) < 2) return 'a real factor';
    const n = cross(vec(u), vec(v));
    if (isZeroVec(n) || !fits(n, 9)) return 'u ∦ v, small u × v';
    return fits(
      n.map((part) => part.mul(R(k))),
      60,
    )
      ? null
      : 'a small answer';
  },
  solve: ({ u, v, p, q, r, s }) =>
    asVector(cross(vec(u), vec(v)).map((x) => x.mul(R(p * s - q * r)))),
  exact({ u, v, p, q, r, s }, correct) {
    if (correct.kind !== 'vector') return 'a vector';
    // The long way: build both combinations, then cross them.
    const n = cross(comboOf(vec(u), vec(v), p, q), comboOf(vec(u), vec(v), r, s));
    return correct.value.every((part, i) => part.equals(S(n[i])))
      ? null
      : 'the cross product is wrong';
  },
  numbers: ({ u, v, p, q, r, s }) => [...vec(u), ...vec(v), ...[p, q, r, s].map((n) => R(n))],
  products: ({ u, v }) => u.flatMap((x) => v.map((y) => S(x * y))),
  latex: ({ u, v, p, q, r, s }) => ({
    u: ijk(vec(u)),
    v: ijk(vec(v)),
    expr: `(${combo(p, q)}) \\times (${combo(r, s)})`,
  }),
  steps({ u, v, p, q, r, s }, correct): Step[] {
    const k = p * s - q * r;
    const [uv, vu] = [`(${U} \\times ${V})`, `(${V} \\times ${U})`];
    const n = cross(vec(u), vec(v));
    return [
      {
        labelKey: 'h_cross_expand',
        latex: `(${combo(p, q)}) \\times (${combo(r, s)}) = ${coeff(p * r)}(${U} \\times ${U}) ${plus(p * s, uv)} ${plus(q * r, vu)} ${plus(q * s, `(${V} \\times ${V})`)} = ${coeff(p * s)}${uv} ${plus(-q * r, uv)} = ${coeff(k)}${uv}`,
      },
      crossStep(vec(u), vec(v), [U, V], ['u', 'v']),
      { labelKey: 'h_scale', latex: `${coeff(k)}${uv} = ${scaleChain(R(k), n)}`, value: correct },
    ];
  },
});

/** u = ai + mj + bk and v = ci + dj + nk: u × v = (mn − bd, bc − an, ad − mc). */
const crossMN = (a: number, b: number, c: number, d: number, m: number, n: number): Vec =>
  cross(vec([a, m, b]), vec([c, d, n]));

export const crossUnknowns = hard({
  skill: 'v_cross',
  sample: (rng) => ({
    a: rng.pick(SIGNED),
    b: rng.int(-3, 3),
    c: rng.pick(SIGNED),
    d: rng.int(-3, 3),
    m: rng.pick(SIGNED),
    n: rng.pick(SIGNED),
  }),
  check({ a, b, c, d, m, n }) {
    const w = crossMN(a, b, c, d, m, n);
    if (!fits(w, 9) || w.some((part) => part.isZero())) return 'a small cross product';
    return b * c === 0 || a * d === 0 ? 'both equations have a number' : null;
  },
  solve: ({ m, n }) => asVector(vec([m, n])),
  exact({ a, b, c, d, m, n }, correct) {
    if (correct.kind !== 'vector') return 'm and n';
    const [x, y] = correct.value.map((part) => part.toRational());
    const got = cross([R(a), x, R(b)], [R(c), R(d), y]);
    const want = crossMN(a, b, c, d, m, n);
    return got.every((part, i) => part.equals(want[i])) ? null : 'u × v is wrong';
  },
  numbers: ({ a, b, c, d, m, n }) => [...vec([a, b, c, d]), ...crossMN(a, b, c, d, m, n)],
  products: ({ a, b, c, d }) => [S(b * d), S(b * c), S(a * d)],
  latex: ({ a, b, c, d, m, n }) => ({
    u: ijkWith(vec([a, 0, b]), 1, 'm'),
    v: ijkWith(vec([c, d, 0]), 2, 'n'),
    w: ijk(crossMN(a, b, c, d, m, n)),
  }),
  steps({ a, b, c, d, m, n }, correct): Step[] {
    const w = crossMN(a, b, c, d, m, n);
    const iPart = `mn ${plus(-b * d)}`;
    const jPart = `${b * c} ${plus(-a, 'n')}`;
    const kPart = `${a * d} ${plus(-c, 'm')}`;
    const grid = `\\begin{vmatrix} \\mathbf{i} & \\mathbf{j} & \\mathbf{k} \\\\ ${a} & m & ${b} \\\\ ${c} & ${d} & n \\end{vmatrix}`;
    return [
      {
        labelKey: 'h_cross_symbols',
        latex: `${U} \\times ${V} = ${grid} = \\left(${iPart}, ${jPart}, ${kPart}\\right)`,
      },
      {
        labelKey: 'h_compare_cross',
        latex: `${jPart} = ${num(w[1])} \\;\\Rightarrow\\; ${coeff(-a)}n = ${num(w[1].sub(R(b * c)))} \\;\\Rightarrow\\; n = ${n},\\; ${kPart} = ${num(w[2])} \\;\\Rightarrow\\; ${coeff(-c)}m = ${num(w[2].sub(R(a * d)))} \\;\\Rightarrow\\; m = ${m}`,
      },
      {
        labelKey: 'h_check_first',
        latex: `mn ${plus(-b * d)} = (${m})(${n}) ${plus(-b * d)} = ${num(w[0])}`,
      },
      { labelKey: 'h_answer', latex: `m = ${m},\\; n = ${n}`, value: correct },
    ];
  },
});

export const crossDouble = hard({
  skill: 'v_cross',
  sample: (rng) => ({
    u: three(() => rng.int(-3, 3)),
    v: three(() => rng.int(-3, 3)),
    w: three(() => rng.int(-3, 3)),
  }),
  check({ u, v, w }) {
    const n = cross(vec(v), vec(w));
    if (isZeroVec(n) || !fits(n, 9)) return 'a small v × w';
    const answer = cross(vec(u), n);
    return isZeroVec(answer) || !fits(answer, 60) ? 'a small answer' : null;
  },
  solve: ({ u, v, w }) => asVector(cross(vec(u), cross(vec(v), vec(w)))),
  exact({ u, v, w }, correct) {
    if (correct.kind !== 'vector') return 'a vector';
    // u × (v × w) = (u · w)v − (u · v)w.
    const [uw, uv] = [dot(vec(u), vec(w)), dot(vec(u), vec(v))];
    const want = vec(v).map((part, i) => part.mul(uw).sub(R(w[i]).mul(uv)));
    return correct.value.every((part, i) => part.equals(S(want[i]))) ? null : 'the answer is wrong';
  },
  numbers: ({ u, v, w }) => [...vec(u), ...vec(v), ...vec(w)],
  products: ({ v, w }) => v.flatMap((x) => w.map((y) => S(x * y))),
  latex: ({ u, v, w }) => ({ u: ijk(vec(u)), v: ijk(vec(v)), w: ijk(vec(w)) }),
  steps({ u, v, w }, correct): Step[] {
    const n = cross(vec(v), vec(w));
    const inner = `(${V} \\times ${W})`;
    const last = crossStep(vec(u), n, [U, inner], ['u', '(v × w)']);
    return [
      { labelKey: 'h_cross_order', latex: `${U} \\times ${inner}` },
      crossStep(vec(v), vec(w), [V, W], ['v', 'w']),
      { ...last, value: correct },
    ];
  },
});

// ── Row 18: what a cross product measures ──────────────────────────────────────────────────────

const triangleData = (rng: { int: (min: number, max: number) => number }) => ({
  A: three(() => rng.int(-3, 3)),
  ab: three(() => rng.int(-3, 3)),
  ac: three(() => rng.int(-3, 3)),
});
const sides = (A: readonly number[], ab: readonly number[], ac: readonly number[]) => ({
  B: shifted(A, ab),
  C: shifted(A, ac),
  n: cross(vec(ab), vec(ac)),
});
function sidesStep(A: readonly number[], B: Vec, C: Vec): Step {
  return {
    labelKey: 'h_two_sides',
    latex: `${arrow('A', 'B')} = ${subChain(B, vec(A))},\\; ${arrow('A', 'C')} = ${subChain(C, vec(A))}`,
  };
}
const [AB, AC] = [arrow('A', 'B'), arrow('A', 'C')];

/** n/|n| turned so its k part is positive. */
const upUnit = (n: Vec): Surd[] => {
  const size = sizeOf(n);
  const sign = n[2].sign();
  return n.map((part) => Surd.rational(part.mul(R(sign))).div(size));
};

export const planeNormalUnit = hard({
  skill: 'v_cross_use',
  sample: triangleData,
  check({ A, ab, ac }) {
    const { B, C, n } = sides(A, ab, ac);
    if (!fits(B, 9) || !fits(C, 9)) return 'B and C stay near';
    if (n[2].isZero() || n.filter((part) => !part.isZero()).length < 2) return 'a slanted plane';
    return upUnit(n).every(tidy) ? null : 'a tidy unit vector';
  },
  solve: ({ A, ab, ac }) => asSurdVector(upUnit(sides(A, ab, ac).n)),
  exact({ ab, ac }, correct) {
    if (correct.kind !== 'vector') return 'a vector';
    const w = correct.value;
    const length = w.reduce((sum, part) => sum.add(part.square()), Rational.ZERO);
    if (!length.equals(R(1)) || w[2].sign() <= 0) return 'not an upward unit vector';
    // Perpendicular to both sides: w · AB and w · AC are sums of like surds that must vanish.
    const flat = (side: readonly number[]) =>
      w.reduce<Surd | null>(
        (sum, part, i) => (sum ? sum.addSame(part.mul(side[i])) : null),
        Surd.ZERO,
      );
    const [x, y] = [flat(ab), flat(ac)];
    return x && y && x.isZero() && y.isZero() ? null : 'not perpendicular to the plane';
  },
  numbers: ({ A, ab, ac }) => {
    const { B, C } = sides(A, ab, ac);
    return [...vec(A), ...B, ...C];
  },
  products: ({ ab, ac }) => ab.flatMap((x) => ac.map((y) => S(x * y))),
  latex: ({ A, ab, ac }) => {
    const { B, C } = sides(A, ab, ac);
    return { a: point('A', vec(A)), b: point('B', B), c: point('C', C) };
  },
  steps({ A, ab, ac }, correct): Step[] {
    const { B, C, n } = sides(A, ab, ac);
    const sign = n[2].sign();
    return [
      sidesStep(A, B, C),
      crossStep(vec(ab), vec(ac), [AB, AC], ['AB', 'AC']),
      { labelKey: 'h_norm', params: { a: 'AB × AC' }, latex: normChain(`${AB} \\times ${AC}`, n) },
      {
        labelKey: 'h_unit_up',
        latex: `${bold('n')} = ${sign < 0 ? '-' : ''}\\frac{${AB} \\times ${AC}}{|${AB} \\times ${AC}|} = ${tupleOf(upUnit(n))}`,
        value: correct,
      },
    ];
  },
});

const sinOf = (ab: readonly number[], ac: readonly number[]): Surd =>
  sizeOf(cross(vec(ab), vec(ac))).div(sizeOf(vec(ab)).mul(sizeOf(vec(ac))));

export const sinAngle = hard({
  skill: 'v_cross_use',
  sample: triangleData,
  check({ A, ab, ac }) {
    const { B, C, n } = sides(A, ab, ac);
    if (!fits(B, 9) || !fits(C, 9)) return 'B and C stay near';
    if (isZeroVec(n) || dot(vec(ab), vec(ac)).isZero()) return 'neither 0° nor 90°';
    return tidy(sinOf(ab, ac)) ? null : 'a tidy sine';
  },
  solve: ({ ab, ac }) => asSurd(sinOf(ab, ac)),
  exact({ ab, ac }, correct) {
    if (correct.kind !== 'surd') return 'a sine';
    // sin² = 1 − cos², with cos from the dot product.
    const d = dot(vec(ab), vec(ac));
    const cos2 = d.mul(d).div(normSq(vec(ab)).mul(normSq(vec(ac))));
    return correct.value.sign() > 0 && correct.value.square().equals(R(1).sub(cos2))
      ? null
      : 'the sine is wrong';
  },
  numbers: ({ A, ab, ac }) => {
    const { B, C } = sides(A, ab, ac);
    return [...vec(A), ...B, ...C];
  },
  products: ({ ab, ac }) => ab.flatMap((x) => ac.map((y) => S(x * y))),
  latex: ({ A, ab, ac }) => {
    const { B, C } = sides(A, ab, ac);
    return { a: point('A', vec(A)), b: point('B', B), c: point('C', C) };
  },
  affix: () => ({ before: thVectorHard.answer.sin }),
  steps({ A, ab, ac }, correct): Step[] {
    const { B, C, n } = sides(A, ab, ac);
    return [
      sidesStep(A, B, C),
      crossStep(vec(ab), vec(ac), [AB, AC], ['AB', 'AC']),
      { labelKey: 'h_norm', params: { a: 'AB × AC' }, latex: normChain(`${AB} \\times ${AC}`, n) },
      {
        labelKey: 'h_norm',
        params: { a: 'AB' },
        latex: normChain(AB, vec(ab)),
        visual: { kind: 'norm', v: vec(ab), name: 'AB' },
      },
      {
        labelKey: 'h_norm',
        params: { a: 'AC' },
        latex: normChain(AC, vec(ac)),
        visual: { kind: 'norm', v: vec(ac), name: 'AC' },
      },
      {
        labelKey: 'h_sin_cross',
        latex: `\\sin\\theta = \\frac{|${AB} \\times ${AC}|}{|${AB}||${AC}|} = ${ratioChain(sizeOf(n), sizeOf(vec(ab)).mul(sizeOf(vec(ac))))}`,
        value: correct,
      },
    ];
  },
});

const heightOf = (u: readonly number[], v: readonly number[]): Surd =>
  sizeOf(cross(vec(u), vec(v))).div(sizeOf(vec(u)));

export const parallelogramHeight = hard({
  skill: 'v_cross_use',
  sample: (rng) => ({ u: three(() => rng.int(-3, 3)), v: three(() => rng.int(-3, 3)) }),
  check({ u, v }) {
    const n = cross(vec(u), vec(v));
    if (isZeroVec(n) || dot(vec(u), vec(v)).isZero()) return 'a slanted parallelogram';
    if (u.filter((part) => part !== 0).length < 2) return 'AB is off the axes';
    return tidy(heightOf(u, v)) ? null : 'a tidy height';
  },
  solve: ({ u, v }) => asSurd(heightOf(u, v)),
  exact({ u, v }, correct) {
    if (correct.kind !== 'surd') return 'a length';
    // The height is the part of AD across AB: |AD|² − (AD · AB)²/|AB|².
    const d = dot(vec(u), vec(v));
    const across = normSq(vec(v)).sub(d.mul(d).div(normSq(vec(u))));
    return correct.value.square().equals(across) ? null : 'the height is wrong';
  },
  numbers: ({ u, v }) => [...vec(u), ...vec(v)],
  products: ({ u, v }) => u.flatMap((x) => v.map((y) => S(x * y))),
  latex: ({ u, v }) => ({
    ab: `${arrow('A', 'B')} = ${ijk(vec(u))}`,
    ad: `${arrow('A', 'D')} = ${ijk(vec(v))}`,
  }),
  steps({ u, v }, correct): Step[] {
    const AD = arrow('A', 'D');
    const n = cross(vec(u), vec(v));
    return [
      crossStep(vec(u), vec(v), [AB, AD], ['AB', 'AD']),
      { labelKey: 'h_area_parallelogram', latex: normChain(`${AB} \\times ${AD}`, n) },
      {
        labelKey: 'h_norm',
        params: { a: 'AB' },
        latex: normChain(AB, vec(u)),
        visual: { kind: 'norm', v: vec(u), name: 'AB' },
      },
      {
        labelKey: 'h_height_area',
        latex: `h = \\frac{|${AB} \\times ${AD}|}{|${AB}|} = ${ratioChain(sizeOf(n), sizeOf(vec(u)))}`,
        value: correct,
      },
    ];
  },
});

// ── Row 19: areas ──────────────────────────────────────────────────────────────────────────────

const withM = (C: readonly number[], at: number, m: number): number[] =>
  C.map((x, i) => (i === at ? m : x));

/** AB × AC = K + mL when C holds m at slot `at`. */
function areaParts(A: readonly number[], B: readonly number[], C: readonly number[], at: number) {
  const ab = sub(vec(B), vec(A));
  const base = vec(C).map((part, i) => (i === at ? R(0) : part.sub(R(A[i]))));
  base[at] = R(-A[at]);
  const unit = [0, 1, 2].map((i) => R(i === at ? 1 : 0));
  return { ab, base, K: cross(ab, base), L: cross(ab, unit) };
}
/** The quadratic |K + mL|² = 4·area², and its roots. */
function areaQuadratic(
  A: readonly number[],
  B: readonly number[],
  C: readonly number[],
  at: number,
) {
  const { K, L } = areaParts(A, B, C, at);
  const target = normSq(cross(sub(vec(B), vec(A)), sub(vec(C), vec(A))));
  const [a, b, c] = [normSq(L), dot(K, L).mul(R(2)), normSq(K).sub(target)];
  return { a, b, c, target, roots: rationalRoots(a, b, c) };
}

export const areaUnknown = hard({
  skill: 'v_area',
  sample: (rng) => ({
    A: three(() => rng.int(-3, 3)),
    B: three(() => rng.int(-3, 3)),
    C: three(() => rng.int(-3, 3)),
    at: rng.int(0, 2),
    m: rng.int(1, 4),
  }),
  check({ A, B, C, at, m }) {
    const { a, target, roots } = areaQuadratic(A, B, withM(C, at, m), at);
    if (a.isZero() || target.isZero()) return 'm moves the area';
    if (!tidy(Surd.sqrt(target).div(2)) || target.compare(R(150)) > 0) return 'a tidy area';
    if (!roots || roots.length !== 2) return 'two roots';
    return roots.filter((x) => x.sign() > 0).length === 1 ? null : 'one positive root';
  },
  solve: ({ m }) => asScalar(R(m)),
  exact({ A, B, C, at, m }, correct) {
    if (correct.kind !== 'scalar') return 'm is a number';
    if (correct.value.sign() <= 0) return 'm is positive';
    const got = vec(C).map((x, i) => (i === at ? correct.value : x));
    const area2 = (P: Vec) => normSq(cross(sub(vec(B), vec(A)), sub(P, vec(A))));
    return area2(got).equals(area2(vec(withM(C, at, m)))) ? null : 'the area is wrong';
  },
  numbers: ({ A, B, C, at }) => [...vec(A), ...vec(B), ...vec(C).filter((_, i) => i !== at)],
  products: ({ A, B, C, at, m }) => {
    const { K, L } = areaParts(A, B, withM(C, at, m), at);
    return [...K, ...L].map((part) => S(part));
  },
  latex: ({ A, B, C, at, m }) => ({
    a: point('A', vec(A)),
    b: point('B', vec(B)),
    c: `C${tupleWith(vec(C), at, 'm')}`,
    s: surd(Surd.sqrt(areaQuadratic(A, B, withM(C, at, m), at).target).div(2)),
  }),
  affix: () => ({ before: unknown('m') }),
  steps({ A, B, C, at, m }, correct): Step[] {
    const C0 = withM(C, at, m);
    const { ab, base, K, L } = areaParts(A, B, C0, at);
    const { a, b, c, target, roots } = areaQuadratic(A, B, C0, at);
    const acParts = base.map((part, i) => (i === at ? linM(part, R(1)) : num(part)));
    const crossParts = K.map((k, i) => linM(k, L[i]));
    const squares = crossParts.map((part) => `\\left(${part}\\right)^2`).join(' + ');
    // (lm + k)² = l²m² + 2klm + k², one bracket at a time.
    const opened = K.map((k, i) =>
      L[i].isZero()
        ? num(k.mul(k))
        : `\\left(${quadraticLatex(L[i].mul(L[i]), k.mul(L[i]).mul(R(2)), k.mul(k), 'm')}\\right)`,
    ).join(' + ');
    const area = Surd.sqrt(target).div(2);
    return [
      {
        labelKey: 'h_two_sides',
        latex: `${AB} = ${subChain(vec(B), vec(A))},\\; ${AC} = \\left(${acParts.join(', ')}\\right)`,
      },
      {
        labelKey: 'h_cross_m',
        latex: `${AB} \\times ${AC} = \\begin{vmatrix} \\mathbf{i} & \\mathbf{j} & \\mathbf{k} \\\\ ${ab.map(num).join(' & ')} \\\\ ${acParts.join(' & ')} \\end{vmatrix} = \\left(${crossParts.join(', ')}\\right)`,
      },
      {
        labelKey: 'h_area_equation',
        latex: `\\frac{1}{2}|${AB} \\times ${AC}| = ${surd(area)} \\;\\Rightarrow\\; ${squares} = ${num(target)} \\;\\Rightarrow\\; ${opened} = ${num(target)} \\;\\Rightarrow\\; ${quadraticLatex(a, b, c, 'm')} = 0`,
      },
      {
        labelKey: 'h_quadratic',
        latex: `${factoredLatex(a, roots ?? [], 'm')} \\;\\Rightarrow\\; m = ${(roots ?? []).map(num).join(',\\; ')}`,
      },
      { labelKey: 'h_pick_positive', params: { x: 'm' }, latex: `m = ${m}`, value: correct },
    ];
  },
});

/** Trapezoid ABCD with C = B + k₁g and D = A + k₂g, so AD ∥ BC. */
const KS = [
  [1, 2],
  [2, 1],
  [1, 3],
  [3, 1],
  [2, 3],
  [3, 2],
] as const;
function trapezoid(
  A: readonly number[],
  B: readonly number[],
  g: readonly number[],
  which: number,
) {
  const [k1, k2] = KS[which];
  const C = shifted(B, g, k1);
  const D = shifted(A, g, k2);
  const [ab, ac, ad] = [sub(vec(B), vec(A)), sub(C, vec(A)), sub(D, vec(A))];
  const [n1, n2] = [cross(ab, ac), cross(ac, ad)];
  const [s1, s2] = [sizeOf(n1).div(2), sizeOf(n2).div(2)];
  return { C, D, ab, ac, ad, n1, n2, s1, s2, total: s1.addSame(s2) };
}

export const areaTrapezoid = hard({
  skill: 'v_area',
  sample: (rng) => ({
    A: three(() => rng.int(-3, 3)),
    B: three(() => rng.int(-3, 3)),
    g: three(() => rng.int(-2, 2)),
    which: rng.int(0, KS.length - 1),
  }),
  check({ A, B, g, which }) {
    const { C, D, n1, total } = trapezoid(A, B, g, which);
    if (isZeroVec(n1)) return 'a real quadrilateral';
    if (!fits(C, 9) || !fits(D, 9)) return 'C and D stay near';
    if (!fits(n1, 12)) return 'small cross products';
    return total && tidy(total) ? null : 'a tidy area';
  },
  solve: ({ A, B, g, which }) => asSurd(trapezoid(A, B, g, which).total ?? Surd.ZERO),
  exact({ A, B, g, which }, correct) {
    if (correct.kind !== 'surd') return 'an area';
    // Any flat quadrilateral: half the cross product of its diagonals.
    const { C, D } = trapezoid(A, B, g, which);
    const diagonals = cross(sub(C, vec(A)), sub(D, vec(B)));
    return correct.value.square().equals(normSq(diagonals).div(R(4))) ? null : 'the area is wrong';
  },
  numbers: ({ A, B, g, which }) => {
    const { C, D } = trapezoid(A, B, g, which);
    return [...vec(A), ...vec(B), ...C, ...D];
  },
  products: ({ A, B, g, which }) => {
    const { ab, ac } = trapezoid(A, B, g, which);
    return ab.flatMap((x) => ac.map((y) => S(x.mul(y))));
  },
  latex: ({ A, B, g, which }) => {
    const { C, D } = trapezoid(A, B, g, which);
    return { a: point('A', vec(A)), b: point('B', vec(B)), c: point('C', C), d: point('D', D) };
  },
  steps({ A, B, g, which }, correct): Step[] {
    const { C, D, ab, ac, ad, n1, n2, s1, s2, total } = trapezoid(A, B, g, which);
    const AD = arrow('A', 'D');
    return [
      {
        labelKey: 'h_split_quad',
        latex: `${AB} = ${subChain(vec(B), vec(A))},\\; ${AC} = ${subChain(C, vec(A))},\\; ${AD} = ${subChain(D, vec(A))}`,
      },
      crossStep(ab, ac, [AB, AC], ['AB', 'AC']),
      { labelKey: 'h_norm', params: { a: 'AB × AC' }, latex: normChain(`${AB} \\times ${AC}`, n1) },
      crossStep(ac, ad, [AC, AD], ['AC', 'AD']),
      { labelKey: 'h_norm', params: { a: 'AC × AD' }, latex: normChain(`${AC} \\times ${AD}`, n2) },
      {
        labelKey: 'h_add_halves',
        latex: `\\frac{1}{2}|${AB} \\times ${AC}| + \\frac{1}{2}|${AC} \\times ${AD}| = ${surd(s1)} + ${surd(s2)} = ${surd(total ?? Surd.ZERO)}`,
        value: correct,
      },
    ];
  },
});

/** ½|u||v| sin θ = ½√(|u|²|v|² − (u · v)²). */
const areaFrom = (a: number, b: number, d: number): Surd =>
  Surd.sqrt(R(a * a * b * b - d * d)).div(2);

export const areaFromNorms = hard({
  skill: 'v_area',
  sample: (rng) => ({ a: rng.int(2, 6), b: rng.int(2, 6), d: rng.int(-9, 9) }),
  check({ a, b, d }) {
    if (d === 0 || d * d >= a * a * b * b) return 'a slanted triangle';
    const sin = Surd.sqrt(R(a * a * b * b - d * d, a * a * b * b));
    return tidy(areaFrom(a, b, d)) && tidy(sin) ? null : 'a tidy area';
  },
  solve: ({ a, b, d }) => asSurd(areaFrom(a, b, d)),
  exact({ a, b, d }, correct) {
    if (correct.kind !== 'surd') return 'an area';
    // Put u = (a, 0) and v = (d/a, y) in a plane: the area is ½|a·y|.
    const y2 = R(b * b).sub(R(d * d, a * a));
    return correct.value.square().equals(y2.mul(R(a * a, 4))) ? null : 'the area is wrong';
  },
  numbers: ({ a, b, d }) => [R(a), R(b), R(d)],
  products: ({ a, b, d }) => [S(a * b), S(d * d)],
  params: ({ a, b, d }) => ({ a: String(a), b: String(b), d: String(d) }),
  steps({ a, b, d }, correct): Step[] {
    const cos = R(d, a * b);
    const sin2 = R(1).sub(cos.mul(cos));
    const sin = Surd.sqrt(sin2);
    return [
      {
        labelKey: 'h_cos_from_dot',
        latex: `\\cos\\theta = \\frac{${U} \\cdot ${V}}{|${U}||${V}|} = \\frac{${d}}{(${a})(${b})} = ${num(cos)}`,
      },
      {
        labelKey: 'h_sin_from_cos',
        latex: `\\sin\\theta = \\sqrt{1 - \\left(${num(cos)}\\right)^2} = \\sqrt{${num(sin2)}} = ${surd(sin)}`,
      },
      {
        labelKey: 'h_tri_area',
        latex: `\\frac{1}{2}|${U}||${V}|\\sin\\theta = \\frac{1}{2}(${a})(${b})\\left(${surd(sin)}\\right) = ${surd(areaFrom(a, b, d))}`,
        value: correct,
      },
    ];
  },
});

// ── Row 20: volumes ────────────────────────────────────────────────────────────────────────────

/** w · (u × v) = c + km when w holds m at slot `at`. */
function volumeParts(u: readonly number[], v: readonly number[], w: readonly number[], at: number) {
  const n = cross(vec(u), vec(v));
  const c = vec(w).reduce((sum, part, i) => (i === at ? sum : sum.add(part.mul(n[i]))), R(0));
  return { n, c, k: n[at] };
}
/** The volume, and the two m with |c + km| = volume, larger first. */
function volumeRoots(
  u: readonly number[],
  v: readonly number[],
  w: readonly number[],
  at: number,
  m: number,
) {
  const { c, k } = volumeParts(u, v, w, at);
  const volume = c.add(k.mul(R(m))).abs();
  const roots = [volume.sub(c).div(k), volume.neg().sub(c).div(k)].sort((x, y) => y.compare(x));
  return { volume, roots };
}

export const volumeUnknown = hard({
  skill: 'v_volume',
  sample: (rng) => ({
    u: three(() => rng.int(-3, 3)),
    v: three(() => rng.int(-3, 3)),
    w: three(() => rng.int(-3, 3)),
    at: rng.int(0, 2),
    m: rng.int(1, 4),
  }),
  check({ u, v, w, at, m }) {
    const { n, c, k } = volumeParts(u, v, w, at);
    if (k.isZero() || !fits(n, 9)) return 'm moves the volume';
    if (c.isZero()) return 'a number beside m, so the two cases differ';
    const { volume, roots } = volumeRoots(u, v, w, at, m);
    if (volume.compare(R(4)) < 0 || volume.compare(R(60)) > 0) return 'a real volume';
    return roots[1].sign() <= 0 ? null : 'one positive m';
  },
  solve: ({ m }) => asScalar(R(m)),
  exact({ u, v, w, at, m }, correct) {
    if (correct.kind !== 'scalar') return 'm is a number';
    if (correct.value.sign() <= 0) return 'm is positive';
    const box = (x: Rational) =>
      dot(
        cross(vec(u), vec(v)),
        vec(w).map((part, i) => (i === at ? x : part)),
      ).abs();
    return box(correct.value).equals(box(R(m))) ? null : 'the volume is wrong';
  },
  numbers: ({ u, v, w, at }) => [...vec(u), ...vec(v), ...vec(w).filter((_, i) => i !== at)],
  products: ({ u, v }) => u.flatMap((x) => v.map((y) => S(x * y))),
  params: ({ u, v, w, at, m }) => ({ V: num(volumeRoots(u, v, w, at, m).volume) }),
  latex: ({ u, v, w, at }) => ({ u: ijk(vec(u)), v: ijk(vec(v)), w: ijkWith(vec(w), at, 'm') }),
  affix: () => ({ before: unknown('m') }),
  steps({ u, v, w, at, m }, correct): Step[] {
    const { n, c, k } = volumeParts(u, v, w, at);
    const { volume, roots } = volumeRoots(u, v, w, at, m);
    const written = n
      .map((part, i) => `${i === 0 ? '' : '+ '}(${num(part)})(${i === at ? 'm' : w[i]})`)
      .join(' ');
    const E = linM(c, k);
    return [
      crossStep(vec(u), vec(v), [U, V], ['u', 'v']),
      { labelKey: 'h_triple_m', latex: `${W} \\cdot (${U} \\times ${V}) = ${written} = ${E}` },
      {
        labelKey: 'h_abs_two',
        latex: `\\left|${E}\\right| = ${num(volume)} \\;\\Rightarrow\\; ${E} = ${num(volume)},\\; ${E} = ${num(volume.neg())} \\;\\Rightarrow\\; m = ${roots.map(num).join(',\\; ')}`,
      },
      { labelKey: 'h_pick_positive', params: { x: 'm' }, latex: `m = ${m}`, value: correct },
    ];
  },
});

const tetraData = (rng: { int: (min: number, max: number) => number }) => ({
  A: three(() => rng.int(-3, 3)),
  ab: three(() => rng.int(-3, 3)),
  ac: three(() => rng.int(-3, 3)),
  ad: three(() => rng.int(-3, 3)),
});
const tetraTriple = (ab: readonly number[], ac: readonly number[], ad: readonly number[]) =>
  dot(vec(ab), cross(vec(ac), vec(ad)));

export const tetraVolume = hard({
  skill: 'v_volume',
  sample: tetraData,
  check({ A, ab, ac, ad }) {
    if (![ab, ac, ad].every((d) => fits(shifted(A, d), 9))) return 'the corners stay near';
    if (!fits(cross(vec(ac), vec(ad)), 9)) return 'a small AC × AD';
    const triple = tetraTriple(ab, ac, ad);
    return triple.isZero() || triple.abs().compare(R(60)) > 0 ? 'a real volume' : null;
  },
  solve: ({ ab, ac, ad }) => asScalar(tetraTriple(ab, ac, ad).abs().div(R(6))),
  exact({ ab, ac, ad }, correct) {
    if (correct.kind !== 'scalar') return 'a volume';
    // The same triple product in another order: (AB × AC) · AD.
    const triple = dot(cross(vec(ab), vec(ac)), vec(ad)).abs();
    return correct.value.mul(R(6)).equals(triple) ? null : 'the volume is wrong';
  },
  numbers: ({ A, ab, ac, ad }) => [
    ...vec(A),
    ...shifted(A, ab),
    ...shifted(A, ac),
    ...shifted(A, ad),
  ],
  products: ({ ac, ad }) => ac.flatMap((x) => ad.map((y) => S(x * y))),
  latex: ({ A, ab, ac, ad }) => ({
    a: point('A', vec(A)),
    b: point('B', shifted(A, ab)),
    c: point('C', shifted(A, ac)),
    d: point('D', shifted(A, ad)),
  }),
  steps({ A, ab, ac, ad }, correct): Step[] {
    const AD = arrow('A', 'D');
    const n = cross(vec(ac), vec(ad));
    const triple = tetraTriple(ab, ac, ad);
    return [
      {
        labelKey: 'h_three_edges',
        latex: `${AB} = ${subChain(shifted(A, ab), vec(A))},\\; ${AC} = ${subChain(shifted(A, ac), vec(A))},\\; ${AD} = ${subChain(shifted(A, ad), vec(A))}`,
      },
      crossStep(vec(ac), vec(ad), [AC, AD], ['AC', 'AD']),
      {
        labelKey: 'h_dot',
        params: { a: 'AB', b: '(AC × AD)' },
        latex: `${AB} \\cdot (${AC} \\times ${AD}) = ${dotChain(vec(ab), n)}`,
      },
      {
        labelKey: 'h_tetra_sixth',
        latex: `\\frac{1}{6}\\left|${num(triple)}\\right| = ${num(triple.abs().div(R(6)))}`,
        value: correct,
      },
    ];
  },
});

const boxHeightOf = (u: readonly number[], v: readonly number[], w: readonly number[]): Surd => {
  const n = cross(vec(u), vec(v));
  return Surd.rational(dot(vec(w), n).abs()).div(sizeOf(n));
};

export const boxHeight = hard({
  skill: 'v_volume',
  sample: (rng) => ({
    u: three(() => rng.int(-3, 3)),
    v: three(() => rng.int(-3, 3)),
    w: three(() => rng.int(-3, 3)),
  }),
  check({ u, v, w }) {
    const n = cross(vec(u), vec(v));
    if (isZeroVec(n) || !fits(n, 9)) return 'a small base';
    if (n.filter((part) => !part.isZero()).length < 2) return 'a slanted base';
    const triple = dot(vec(w), n);
    if (triple.isZero() || triple.abs().compare(R(60)) > 0) return 'a real volume';
    if (isZeroVec(cross(vec(w), n))) return 'w leans';
    return tidy(boxHeightOf(u, v, w)) ? null : 'a tidy height';
  },
  solve: ({ u, v, w }) => asSurd(boxHeightOf(u, v, w)),
  exact({ u, v, w }, correct) {
    if (correct.kind !== 'surd') return 'a height';
    // The height is the part of w along the base's normal: (w · n)²/|n|².
    const n = cross(vec(u), vec(v));
    const d = dot(vec(w), n);
    return correct.value.square().equals(d.mul(d).div(normSq(n))) ? null : 'the height is wrong';
  },
  numbers: ({ u, v, w }) => [...vec(u), ...vec(v), ...vec(w)],
  products: ({ u, v }) => u.flatMap((x) => v.map((y) => S(x * y))),
  latex: ({ u, v, w }) => ({ u: ijk(vec(u)), v: ijk(vec(v)), w: ijk(vec(w)) }),
  steps({ u, v, w }, correct): Step[] {
    const n = cross(vec(u), vec(v));
    const triple = dot(vec(w), n);
    return [
      crossStep(vec(u), vec(v), [U, V], ['u', 'v']),
      { labelKey: 'h_base_area', latex: normChain(`${U} \\times ${V}`, n) },
      {
        labelKey: 'h_box_volume',
        latex: `${W} \\cdot (${U} \\times ${V}) = ${dotChain(vec(w), n)} \\;\\Rightarrow\\; V = ${num(triple.abs())}`,
      },
      {
        labelKey: 'h_height_volume',
        latex: `h = \\frac{V}{|${U} \\times ${V}|} = ${ratioChain(S(triple.abs()), sizeOf(n))}`,
        value: correct,
      },
    ];
  },
});
