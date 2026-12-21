import { thVector } from '@/lib/content/th.vector';
import { Rational } from '@/lib/core/rational';
import { Surd } from '@/lib/core/surd';
import { fillTokens } from '@/lib/core/tokens';
import { factor, num, surd } from '../latex';
import { cosOf, cross, dot, normSq } from '../ops';
import { asScalar, asSurd, asSurdVector, asVector } from '../school/form';
import type { Vec } from '../types';
import type { Step } from '../worked';
import {
  addChain,
  chain,
  coeff,
  dotChain,
  factoredLatex,
  ijk,
  ijkWith,
  normChain,
  plus,
  quadraticLatex,
  R,
  rationalRoots,
  rootChain,
  S,
  scaleChain,
  signedSum,
  squaresChain,
  tupleOf,
} from './kit';
import { hard } from './spec';

// Rows 9 and 10 of sets 2–4: lengths found without components, the shortest u + tv, an unknown from a
// length, and vectors pinned down by a direction plus one more condition.

const vec = (parts: readonly number[]): Vec => parts.map((part) => R(part));
const three = (draw: () => number): number[] => [draw(), draw(), draw()];
const isZeroVec = (v: Vec): boolean => v.every((part) => part.isZero());
const unknown = (name: string) => fillTokens(thVector.answer.unknown, { x: name });
const bold = (name: string) => `\\mathbf{${name}}`;
/** pu + qv written with its coefficients. */
const comboLatex = (p: number, q: number): string =>
  `${coeff(p)}${bold('u')} ${plus(q, bold('v'))}`;

const ANGLES = [60, 120] as const;

/** |pu + qv|² from the lengths and the angle. */
const comboSq = (a: number, b: number, theta: number, p: number, q: number): Rational => {
  const uv = cosOf(theta as 60)
    .toRational()
    .mul(R(a * b));
  return R(p * p * a * a + q * q * b * b).add(uv.mul(R(2 * p * q)));
};

export const magnitudeFromAngle = hard({
  skill: 'v_magnitude',
  sample: (rng) => ({
    a: rng.int(2, 5),
    b: rng.int(2, 5),
    theta: rng.pick(ANGLES),
    p: rng.int(1, 3),
    q: rng.pick([-3, -2, -1, 1, 2, 3]),
  }),
  check({ a, b, theta, p, q }) {
    if (p === Math.abs(q) && a === b) return 'not a rhombus diagonal';
    return comboSq(a, b, theta, p, q).sign() <= 0 ? 'a real length' : null;
  },
  solve: ({ a, b, theta, p, q }) => asSurd(Surd.sqrt(comboSq(a, b, theta, p, q))),
  exact({ a, b, theta, p, q }, correct) {
    if (correct.kind !== 'surd') return 'a length';
    // Build u and v in a plane and measure: u = (a, 0), v = b(cos θ, sin θ).
    const cos = cosOf(theta as 60);
    const sin = Surd.sqrt(R(1).sub(cos.square()));
    const x = Surd.rational(R(p * a)).addSame(cos.mul(R(q * b)));
    if (!x) return 'x is exact';
    const y = sin.mul(R(q * b));
    return correct.value.square().equals(x.square().add(y.square())) ? null : 'the length is wrong';
  },
  numbers: ({ a, b, p, q }) => [R(a), R(b), R(p), R(q)],
  products: ({ a, b, p, q }) => [S(p * p * a * a), S(q * q * b * b), S(a * b)],
  params: ({ a, b, theta }) => ({ a: String(a), b: String(b), theta: String(theta) }),
  latex: ({ p, q }) => ({ expr: `\\left|${comboLatex(p, q)}\\right|` }),
  steps({ a, b, theta, p, q }, correct): Step[] {
    const cos = cosOf(theta as 60).toRational();
    const uv = cos.mul(R(a * b));
    const sq = comboSq(a, b, theta, p, q);
    const terms = [R(p * p * a * a), uv.mul(R(2 * p * q)), R(q * q * b * b)];
    const u = bold('u');
    const v = bold('v');
    return [
      {
        labelKey: 'h_mag_expand',
        latex: `\\left|${comboLatex(p, q)}\\right|^2 = (${comboLatex(p, q)}) \\cdot (${comboLatex(p, q)}) = ${p * p === 1 ? '' : p * p}|${u}|^2 ${plus(2 * p * q)}(${u} \\cdot ${v}) + ${q * q}|${v}|^2`,
      },
      {
        labelKey: 'h_dot_from_angle',
        latex: `${u} \\cdot ${v} = |${u}||${v}|\\cos ${theta}^\\circ = (${a})(${b})\\left(${num(cos)}\\right) = ${num(uv)}`,
      },
      {
        labelKey: 'h_substitute',
        latex: chain(
          `${p * p === 1 ? '' : p * p}(${a})^2 ${plus(2 * p * q)}\\left(${num(uv)}\\right) + ${q * q}(${b})^2`,
          signedSum(terms),
          num(sq),
        ),
      },
      {
        labelKey: 'h_root',
        latex: `\\left|${comboLatex(p, q)}\\right| = ${rootChain(sq)}`,
        value: correct,
      },
    ];
  },
});

/** t at the lowest point of |u + tv|², and that lowest |u + tv|². */
const lowest = (u: Vec, v: Vec) => {
  const uv = dot(u, v);
  return { t: uv.neg().div(normSq(v)), sq: normSq(u).sub(uv.mul(uv).div(normSq(v))) };
};

export const minLength = hard({
  skill: 'v_magnitude',
  sample: (rng) => ({ u: three(() => rng.int(-4, 4)), v: three(() => rng.int(-3, 3)) }),
  check({ u, v }) {
    if (isZeroVec(vec(v)) || isZeroVec(cross(vec(u), vec(v)))) return 'u ∦ v';
    if (dot(vec(u), vec(v)).isZero()) return 'the lowest point is not at t = 0';
    const { t, sq } = lowest(vec(u), vec(v));
    if (!t.isInteger() && t.d > 3) return 't is a simple number';
    const root = Surd.sqrt(sq);
    return root.coeff.d > 6 || root.radicand > 200 ? 'a tidy length' : null;
  },
  solve: ({ u, v }) => asSurd(Surd.sqrt(lowest(vec(u), vec(v)).sq)),
  exact({ u, v }, correct) {
    if (correct.kind !== 'surd') return 'a length';
    // The shortest u + tv is the part of u perpendicular to v, of length |u × v| / |v|.
    const n = cross(vec(u), vec(v));
    return correct.value.square().equals(normSq(n).div(normSq(vec(v)))) ? null : 'not the least';
  },
  numbers: ({ u, v }) => [...vec(u), ...vec(v)],
  products: ({ u, v }) => [...u, ...v].map((part) => S(part * part)),
  between: ({ u, v }) => [S(normSq(vec(u))), S(normSq(vec(v))), S(dot(vec(u), vec(v)))],
  latex: ({ u, v }) => ({ u: ijk(vec(u)), v: ijk(vec(v)) }),
  steps({ u, v }, correct): Step[] {
    const [U, W] = [vec(u), vec(v)];
    const [uu, uv, vv] = [normSq(U), dot(U, W), normSq(W)];
    const { t, sq } = lowest(U, W);
    const values = [vv.mul(t).mul(t), uv.mul(R(2)).mul(t), uu];
    const [bu, bv] = [bold('u'), bold('v')];
    return [
      {
        labelKey: 'h_min_expand',
        latex: `|${bu} + t${bv}|^2 = |${bu}|^2 + 2t(${bu} \\cdot ${bv}) + t^2|${bv}|^2`,
      },
      {
        labelKey: 'h_three_values',
        latex: `|${bu}|^2 = ${squaresChain(U)},\\; ${bu} \\cdot ${bv} = ${dotChain(U, W)},\\; |${bv}|^2 = ${squaresChain(W)}`,
      },
      {
        labelKey: 'h_min_quadratic',
        latex: `|${bu} + t${bv}|^2 = ${quadraticLatex(vv, uv.mul(R(2)), uu, 't')}`,
      },
      {
        labelKey: 'h_vertex',
        latex: `t = -\\frac{${num(uv.mul(R(2)))}}{2(${num(vv)})} = ${num(t)}`,
      },
      {
        labelKey: 'h_substitute',
        latex: chain(
          `${num(vv)}\\left(${num(t)}\\right)^2 + ${factor(uv.mul(R(2)))}\\left(${num(t)}\\right) + ${num(uu)}`,
          signedSum(values),
          num(sq),
        ),
      },
      {
        labelKey: 'h_root',
        latex: `|${bu} + t${bv}| = ${rootChain(sq)}`,
        value: correct,
      },
    ];
  },
});

/** |u + mv|² as am² + bm + c. */
const lengthQuadratic = (u: Vec, v: Vec): [Rational, Rational, Rational] => [
  normSq(v),
  dot(u, v).mul(R(2)),
  normSq(u),
];
const comboAt = (u: readonly number[], v: readonly number[], m: number): Vec =>
  vec(u.map((part, i) => part + m * v[i]));

export const magnitudeUnknown = hard({
  skill: 'v_magnitude',
  sample: (rng) => ({
    u: three(() => rng.int(-4, 4)),
    v: three(() => rng.int(-3, 3)),
    m: rng.int(1, 4),
  }),
  check({ u, v, m }) {
    if (isZeroVec(vec(v)) || isZeroVec(cross(vec(u), vec(v)))) return 'u ∦ v';
    const L2 = normSq(comboAt(u, v, m));
    if (L2.compare(R(200)) > 0) return 'L stays small';
    // The other root must be negative, so "m > 0" picks one.
    if (normSq(vec(u)).compare(L2) >= 0) return 'the roots have opposite signs';
    const [a, b, c] = lengthQuadratic(vec(u), vec(v));
    const roots = rationalRoots(a, b, c.sub(L2));
    return !roots || roots.some((r) => !r.isInteger()) ? 'whole roots' : null;
  },
  solve: ({ m }) => asScalar(R(m)),
  exact({ u, v, m }, correct) {
    if (correct.kind !== 'scalar') return 'm is a number';
    if (correct.value.sign() <= 0) return 'm is positive';
    const L2 = normSq(comboAt(u, v, m));
    const w = vec(u).map((part, i) => part.add(correct.value.mul(R(v[i]))));
    return normSq(w).equals(L2) ? null : 'the length is wrong';
  },
  numbers: ({ u, v }) => [...vec(u), ...vec(v)],
  products: ({ u, v }) => [...u, ...v].map((part) => S(part * part)),
  between: ({ u, v, m }) => [S(normSq(comboAt(u, v, m)))],
  latex: ({ u, v, m }) => ({
    u: ijk(vec(u)),
    v: ijk(vec(v)),
    L: surd(Surd.sqrt(normSq(comboAt(u, v, m)))),
  }),
  affix: () => ({ before: unknown('m') }),
  steps({ u, v, m }, correct): Step[] {
    const [U, W] = [vec(u), vec(v)];
    const L2 = normSq(comboAt(u, v, m));
    const [a, b, c] = lengthQuadratic(U, W);
    const roots = rationalRoots(a, b, c.sub(L2)) ?? [];
    const parts = u.map((part, i) =>
      v[i] === 0 ? String(part) : part === 0 ? `${coeff(v[i])}m` : `${part} ${plus(v[i], 'm')}`,
    );
    const squares = parts.map((part, i) =>
      v[i] === 0 ? `${factor(R(u[i]))}^2` : `\\left(${part}\\right)^2`,
    );
    // (a + bm)² = b²m² + 2abm + a², one bracket at a time.
    const opened = u.map((a, i) => {
      const b = v[i];
      if (b === 0) return String(a * a);
      return `\\left(${quadraticLatex(R(b * b), R(2 * a * b), R(a * a), 'm')}\\right)`;
    });
    return [
      {
        labelKey: 'h_combo_m',
        latex: `${bold('u')} + m${bold('v')} = \\left(${parts.join(', ')}\\right)`,
      },
      {
        labelKey: 'h_length_sq_m',
        latex: chain(
          `|${bold('u')} + m${bold('v')}|^2`,
          squares.join(' + '),
          opened.join(' + '),
          quadraticLatex(a, b, c, 'm'),
        ),
      },
      {
        labelKey: 'h_set_length',
        latex: `${quadraticLatex(a, b, c, 'm')} = ${num(L2)} \\;\\Rightarrow\\; ${quadraticLatex(a, b, c.sub(L2), 'm')} = 0`,
      },
      {
        labelKey: 'h_quadratic',
        latex: `${factoredLatex(a, roots, 'm')} \\;\\Rightarrow\\; m = ${roots.map(num).join(',\\; ')}`,
      },
      { labelKey: 'h_pick_positive', params: { x: 'm' }, latex: `m = ${m}`, value: correct },
    ];
  },
});

/** Whole vectors with whole lengths, for unit vectors without roots. */
const QUADRUPLES: readonly (readonly [readonly [number, number, number], number])[] = [
  [[1, 2, 2], 3],
  [[0, 3, 4], 5],
  [[2, 3, 6], 7],
  [[1, 4, 8], 9],
  [[4, 4, 7], 9],
];
const ORDERS = [
  [0, 1, 2],
  [1, 2, 0],
  [2, 0, 1],
  [0, 2, 1],
  [2, 1, 0],
  [1, 0, 2],
] as const;

const bisectorSum = (u: Vec, Lu: number, v: Vec, Lv: number): Vec =>
  u.map((part, i) => part.div(R(Lu)).add(v[i].div(R(Lv))));
/** 1 ÷ (c√r) written out and rationalized: 5/(3√2) = 5√2/6. */
function inverseLatex(size: Surd): string {
  const { coeff: c, radicand: r } = size;
  if (r === 1) return chain(`\\frac{${c.d}}{${c.n}}`, num(R(c.d, c.n)));
  const lead = c.n === 1 ? '' : String(c.n);
  return chain(`\\frac{${c.d}}{${lead}\\sqrt{${r}}}`, surd(size.inv()));
}
const unitOf = (s: Vec): Surd[] => {
  const size = Surd.sqrt(normSq(s));
  return s.map((part) => Surd.rational(part).div(size));
};

export const bisectorUnit = hard({
  skill: 'v_scaled',
  sample: (rng) => {
    const draw = () => {
      const [base, L] = rng.pick(QUADRUPLES);
      return { q: rng.pick(ORDERS).map((i) => base[i] * rng.pick([1, -1])), L };
    };
    const [first, second] = [draw(), draw()];
    return { u: first.q, Lu: first.L, v: second.q, Lv: second.L };
  },
  check({ u, Lu, v, Lv }) {
    if (isZeroVec(cross(vec(u), vec(v)))) return 'u ∦ v';
    const parts = unitOf(bisectorSum(vec(u), Lu, vec(v), Lv));
    if (parts.filter((part) => !part.isZero()).length < 2) return 'the bisector is off the axes';
    return parts.some((part) => part.coeff.d > 12 || part.radicand > 200) ? 'a tidy answer' : null;
  },
  solve: ({ u, Lu, v, Lv }) => asSurdVector(unitOf(bisectorSum(vec(u), Lu, vec(v), Lv))),
  exact({ u, v }, correct) {
    if (correct.kind !== 'vector') return 'a vector';
    const w = correct.value;
    const length = w.reduce((sum, part) => sum.add(part.square()), Rational.ZERO);
    if (!length.equals(R(1))) return 'not a unit vector';
    const dotWith = (a: Vec) =>
      w.reduce<Surd | null>(
        (sum, part, i) => (sum ? sum.addSame(part.mul(a[i])) : null),
        Surd.ZERO,
      );
    const [wu, wv] = [dotWith(vec(u)), dotWith(vec(v))];
    if (!wu || !wv) return 'one radicand';
    // Equal angles with u and with v, on the side between them: (w · u)/|u| = (w · v)/|v| > 0.
    const cu = wu.div(Surd.sqrt(normSq(vec(u))));
    const cv = wv.div(Surd.sqrt(normSq(vec(v))));
    return cu.equals(cv) && cu.sign() > 0 ? null : 'not the bisector';
  },
  numbers: ({ u, v }) => [...vec(u), ...vec(v)],
  products: ({ u, v }) => [...u, ...v].map((part) => S(part * part)),
  latex: ({ u, v }) => ({ u: ijk(vec(u)), v: ijk(vec(v)) }),
  steps({ u, Lu, v, Lv }, correct): Step[] {
    const [U, W] = [vec(u), vec(v)];
    const [hu, hv] = [U.map((p) => p.div(R(Lu))), W.map((p) => p.div(R(Lv)))];
    const s = bisectorSum(U, Lu, W, Lv);
    const size = Surd.sqrt(normSq(s));
    return [
      {
        labelKey: 'h_norm',
        params: { a: 'u' },
        latex: normChain(bold('u'), U),
        visual: { kind: 'norm', v: U, name: 'u' },
      },
      {
        labelKey: 'h_norm',
        params: { a: 'v' },
        latex: normChain(bold('v'), W),
        visual: { kind: 'norm', v: W, name: 'v' },
      },
      {
        labelKey: 'h_unit_sum',
        latex: `${bold('s')} = \\frac{${bold('u')}}{${Lu}} + \\frac{${bold('v')}}{${Lv}} = ${tupleOf(hu)} + ${tupleOf(hv)} = ${addChain(hu, hv)}`,
      },
      {
        labelKey: 'h_norm',
        params: { a: 's' },
        latex: normChain(bold('s'), s),
        visual: { kind: 'norm', v: s, name: 's' },
      },
      {
        labelKey: 'h_divide_len',
        latex: `\\frac{1}{|${bold('s')}|} = ${inverseLatex(size)},\\; \\frac{${bold('s')}}{|${bold('s')}|} = ${surd(size.inv())}${tupleOf(s)} = ${tupleOf(unitOf(s))}`,
        value: correct,
      },
    ];
  },
});

const scaleOf = (t: number, half: number): Rational => (half ? R(t, 2) : R(t));

export const scaledDotTarget = hard({
  skill: 'v_scaled',
  sample: (rng) => ({
    u: three(() => rng.int(-3, 3)),
    v: three(() => rng.int(-3, 3)),
    t: rng.pick([-3, -2, 2, 3]),
    half: rng.int(0, 1),
  }),
  check({ u, v, t, half }) {
    if (u.filter((part) => part !== 0).length < 2) return 'u has two parts';
    const uv = dot(vec(u), vec(v));
    if (uv.isZero()) return 'w · v can be set';
    if (half && (t % 2 === 0 || u.some((part) => part % 2 !== 0))) return 'w is whole';
    return uv.mul(scaleOf(t, half)).abs().compare(R(60)) > 0 ? 'c stays small' : null;
  },
  solve: ({ u, t, half }) => asVector(vec(u).map((part) => part.mul(scaleOf(t, half)))),
  exact({ u, v, t, half }, correct) {
    if (correct.kind !== 'vector') return 'w is a vector';
    const w = correct.value.map((part) => part.toRational());
    if (!isZeroVec(cross(w, vec(u)))) return 'w ∦ u';
    const c = dot(vec(u), vec(v)).mul(scaleOf(t, half));
    return dot(w, vec(v)).equals(c) ? null : 'w · v is wrong';
  },
  numbers: ({ u, v }) => [...vec(u), ...vec(v)],
  products: ({ u, v }) => u.map((part, i) => S(part * v[i])),
  between: ({ u, v, t, half }) => [S(dot(vec(u), vec(v)).mul(scaleOf(t, half)))],
  latex: ({ u, v, t, half }) => ({
    u: ijk(vec(u)),
    v: ijk(vec(v)),
    c: num(dot(vec(u), vec(v)).mul(scaleOf(t, half))),
  }),
  steps({ u, v, t, half }, correct): Step[] {
    const [U, W] = [vec(u), vec(v)];
    const uv = dot(U, W);
    const k = scaleOf(t, half);
    return [
      {
        labelKey: 'h_parallel_set',
        latex: `${bold('w')} = s${bold('u')} = \\left(${u.map((p) => (p === 0 ? '0' : `${coeff(p)}s`)).join(', ')}\\right)`,
      },
      {
        labelKey: 'h_dot',
        params: { a: 'u', b: 'v' },
        latex: `${bold('u')} \\cdot ${bold('v')} = ${dotChain(U, W)}`,
        visual: { kind: 'dot', a: U, b: W, names: ['u', 'v'] },
      },
      {
        labelKey: 'h_solve_s',
        latex: `${bold('w')} \\cdot ${bold('v')} = s(${bold('u')} \\cdot ${bold('v')}) = ${coeff(uv.n)}s = ${num(uv.mul(k))} \\;\\Rightarrow\\; s = ${num(k)}`,
      },
      {
        labelKey: 'h_scale',
        latex: `${bold('w')} = ${scaleChain(k, U)} = ${ijk(U.map((p) => p.mul(k)))}`,
        value: correct,
      },
    ];
  },
});

/** u with m positive at its slot. */
const unitBase = (q: readonly number[], at: number): Vec =>
  vec(q.map((part, i) => (i === at ? Math.abs(part) : part)));

export const unitUnknown = hard({
  skill: 'v_scaled',
  sample: (rng) => {
    const [base, L] = rng.pick(QUADRUPLES);
    const q = rng.pick(ORDERS).map((i) => base[i] * rng.pick([1, -1]));
    return { q, L, at: rng.int(0, 2), K: rng.int(2, 9) };
  },
  check: ({ q, L, at, K }) => (q[at] === 0 ? 'm is not zero' : K === L ? 'a new length' : null),
  solve: ({ q, L, at, K }) => asVector(unitBase(q, at).map((part) => part.mul(R(-K, L)))),
  exact({ q, L, at, K }, correct) {
    if (correct.kind !== 'vector') return 'a vector';
    const w = correct.value.map((part) => part.toRational());
    // Length K, and against u: w · u = −|w||u|.
    if (!normSq(w).equals(R(K * K))) return 'w has the wrong length';
    return dot(w, unitBase(q, at)).equals(R(-K * L)) ? null : 'w does not point against u';
  },
  numbers: ({ q, at, K }) => [...vec(q).filter((_, i) => i !== at), R(K)],
  products: ({ q, L }) => [...q.map((part) => S(part * part)), S(L * L)],
  params: ({ L, K }) => ({ L: String(L), K: String(K) }),
  latex: ({ q, at }) => ({ u: ijkWith(vec(q), at, 'm') }),
  steps({ q, L, at, K }, correct): Step[] {
    const m = Math.abs(q[at]);
    const u = unitBase(q, at);
    const written = q.map((part, i) => (i === at ? 'm^2' : `${factor(R(part))}^2`));
    const rest = q.reduce((sum, part, i) => (i === at ? sum : sum + part * part), 0);
    const unit = u.map((part) => part.div(R(L)));
    const w = unit.map((part) => part.mul(R(-K)));
    return [
      {
        labelKey: 'h_norm_unknown',
        params: { L: String(L) },
        latex: `${written.join(' + ')} = ${L}^2 \\;\\Rightarrow\\; m^2 + ${rest} = ${L * L} \\;\\Rightarrow\\; m^2 = ${m * m} \\;\\Rightarrow\\; m = ${m}`,
      },
      {
        labelKey: 'h_unit_vector_u',
        latex: `\\frac{${bold('u')}}{|${bold('u')}|} = \\frac{1}{${L}}${tupleOf(u)} = ${tupleOf(unit)}`,
      },
      {
        labelKey: 'h_opposite_times',
        params: { K: String(K) },
        latex: `${scaleChain(R(-K), unit)} = ${ijk(w)}`,
        value: correct,
      },
    ];
  },
});
