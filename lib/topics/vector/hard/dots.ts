import { thVector } from '@/lib/content/th.vector';
import { thVectorHard } from '@/lib/content/th.vector.hard';
import { Rational } from '@/lib/core/rational';
import { Surd } from '@/lib/core/surd';
import { fillTokens } from '@/lib/core/tokens';
import { arrow, num, surd } from '../latex';
import { angleOfCos, cosOf, cross, dot, isStandardAngle, normSq, sub } from '../ops';
import { asScalar, asSurd } from '../school/form';
import type { Vec } from '../types';
import type { Step } from '../worked';
import {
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
  ratioChain,
  rationalRoots,
  S,
  signedSum,
  subChain,
  tupleOf,
} from './kit';
import { hard } from './spec';

// Rows 11 to 13 of sets 2–4: dot products found from lengths alone, angles found from a perpendicular
// pair or from points, and an unknown found from an angle.

const vec = (parts: readonly number[]): Vec => parts.map((part) => R(part));
const three = (draw: () => number): number[] => [draw(), draw(), draw()];
const isZeroVec = (v: Vec): boolean => v.every((part) => part.isZero());
const unknown = (name: string) => fillTokens(thVector.answer.unknown, { x: name });
const angleAffix = () => ({ before: thVector.answer.angle, after: thVector.answer.degrees });
const bold = (name: string) => `\\mathbf{${name}}`;
const [U, V] = [bold('u'), bold('v')];
/** pu + qv. */
const combo = (p: number, q: number): string => `${coeff(p)}${U} ${plus(q, V)}`;
const fits = (v: Vec, max: number): boolean => v.every((part) => part.abs().compare(R(max)) <= 0);
const point = (name: string, v: Vec): string => `${name}${tupleOf(v)}`;
const cosAt = (theta: number): Rational => cosOf(theta as 60).toRational();

/** (pu + qv) · (ru + sv) from |u|² = A, u · v = D, |v|² = B. */
const comboDot = (
  p: number,
  q: number,
  r: number,
  s: number,
  A: Rational,
  D: Rational,
  B: Rational,
): Rational =>
  A.mul(R(p * r))
    .add(D.mul(R(p * s + q * r)))
    .add(B.mul(R(q * s)));

/** The expansion pr|u|² + (ps + qr)(u · v) + qs|v|². */
function expandLatex(p: number, q: number, r: number, s: number): string {
  const mid = p * s + q * r;
  const parts = [
    p * r === 0 ? '' : `${coeff(p * r)}|${U}|^2`,
    mid === 0 ? '' : plus(mid, `(${U} \\cdot ${V})`),
    q * s === 0 ? '' : plus(q * s, `|${V}|^2`),
  ].filter(Boolean);
  return parts.join(' ').replace(/^\+ /, '');
}

/** k(x) as a first term, with a factor of 1 left out. */
const lead = (k: number, x: number | string): string => (k === 1 ? `${x}` : `${k}(${x})`);
/** ± k(x) as a later term. */
const then = (k: number, x: number | string): string => plus(k, `(${x})`);

const SIGNED = [-3, -2, -1, 1, 2, 3] as const;

export const dotFromNorms = hard({
  skill: 'v_dot',
  sample: (rng) => ({
    a: rng.int(2, 6),
    b: rng.int(2, 6),
    d: rng.int(-9, 9),
    p: rng.int(1, 3),
    q: rng.pick(SIGNED),
    r: rng.int(1, 3),
    s: rng.pick(SIGNED),
  }),
  check({ a, b, d, p, q, r, s }) {
    // |u · v| < |u||v|, so u and v make a real angle.
    if (d === 0 || d * d >= a * a * b * b) return 'u and v make a real angle';
    if (a * a + b * b + 2 * d > 150) return '|u + v| stays small';
    if (p * s - q * r === 0) return 'the two combinations differ';
    const value = comboDot(p, q, r, s, R(a * a), R(d), R(b * b));
    return value.isZero() || value.abs().compare(R(150)) > 0 ? 'a real dot product' : null;
  },
  solve: ({ a, b, d, p, q, r, s }) => asScalar(comboDot(p, q, r, s, R(a * a), R(d), R(b * b))),
  exact({ a, b, d, p, q, r, s }, correct) {
    if (correct.kind !== 'scalar') return 'a number';
    // Build u and v in a plane: u = (a, 0) and v = (d/a, y) with y² = b² − (d/a)², then multiply out.
    const vx = R(d, a);
    const y2 = R(b * b).sub(vx.mul(vx));
    const X = [R(p * a).add(vx.mul(R(q))), R(q)];
    const Y = [R(r * a).add(vx.mul(R(s))), R(s)];
    const value = X[0].mul(Y[0]).add(X[1].mul(Y[1]).mul(y2));
    return correct.value.equals(value) ? null : 'the dot product is wrong';
  },
  numbers: ({ a, b, p, q, r, s }) => [a, b, p, q, r, s].map((n) => R(n)),
  products: ({ a, b, d, p, q, r, s }) => [S(a * a), S(b * b), S(d * (p * s + q * r))],
  params: ({ a, b }) => ({ a: String(a), b: String(b) }),
  latex: ({ a, b, d, p, q, r, s }) => ({
    c: surd(Surd.sqrt(R(a * a + b * b + 2 * d))),
    expr: `(${combo(p, q)}) \\cdot (${combo(r, s)})`,
  }),
  steps({ a, b, d, p, q, r, s }, correct): Step[] {
    const c2 = a * a + b * b + 2 * d;
    const value = comboDot(p, q, r, s, R(a * a), R(d), R(b * b));
    const terms = [R(p * r * a * a), R(d * (p * s + q * r)), R(q * s * b * b)];
    return [
      {
        labelKey: 'h_find_uv',
        latex: `|${U} + ${V}|^2 = |${U}|^2 + 2(${U} \\cdot ${V}) + |${V}|^2 \\;\\Rightarrow\\; ${c2} = ${a * a} + 2(${U} \\cdot ${V}) + ${b * b} \\;\\Rightarrow\\; ${U} \\cdot ${V} = \\frac{${c2 - a * a - b * b}}{2} = ${d}`,
      },
      {
        labelKey: 'h_expand_dot',
        latex: `(${combo(p, q)}) \\cdot (${combo(r, s)}) = ${expandLatex(p, q, r, s)}`,
      },
      {
        labelKey: 'h_substitute',
        latex: chain(
          `${lead(p * r, a * a)} ${then(p * s + q * r, d)} ${then(q * s, b * b)}`,
          signedSum(terms),
          num(value),
        ),
        value: correct,
      },
    ];
  },
});

/** AB · AC from the three sides by the cosine rule, then AB · BC = AB · AC − |AB|². */
const triangleDot = (a: number, b: number, c: number) => {
  const abac = R(b * b + c * c - a * a, 2);
  return { abac, abbc: abac.sub(R(c * c)) };
};

export const dotTriangleSides = hard({
  skill: 'v_dot',
  sample: (rng) => ({ a: rng.int(2, 9), b: rng.int(2, 9), c: rng.int(2, 9) }),
  check({ a, b, c }) {
    if (a + b <= c || b + c <= a || a + c <= b) return 'a real triangle';
    if (a === b && b === c) return 'not equilateral';
    return triangleDot(a, b, c).abbc.isZero() ? 'a real dot product' : null;
  },
  solve: ({ a, b, c }) => asScalar(triangleDot(a, b, c).abbc),
  exact({ a, b, c }, correct) {
    if (correct.kind !== 'scalar') return 'a number';
    // AB · BC = −|AB||BC| cos B, with cos B from the cosine rule at B.
    const cosB = R(a * a + c * c - b * b, 2 * a * c);
    return correct.value.equals(cosB.mul(R(-a * c))) ? null : 'AB · BC is wrong';
  },
  numbers: ({ a, b, c }) => [R(a), R(b), R(c)],
  products: ({ a, b, c }) => [S(a * a), S(b * b), S(c * c)],
  params: ({ a, b, c }) => ({ a: String(a), b: String(b), c: String(c) }),
  latex: () => ({ expr: `${arrow('A', 'B')} \\cdot ${arrow('B', 'C')}` }),
  steps({ a, b, c }, correct): Step[] {
    const { abac, abbc } = triangleDot(a, b, c);
    const [AB, AC, BC] = [arrow('A', 'B'), arrow('A', 'C'), arrow('B', 'C')];
    return [
      {
        labelKey: 'h_tri_side',
        latex: `${BC} = ${AC} - ${AB} \\;\\Rightarrow\\; |${BC}|^2 = |${AC}|^2 - 2(${AB} \\cdot ${AC}) + |${AB}|^2`,
      },
      {
        labelKey: 'h_substitute',
        latex: `${a * a} = ${b * b} - 2(${AB} \\cdot ${AC}) + ${c * c} \\;\\Rightarrow\\; ${AB} \\cdot ${AC} = \\frac{${b * b} + ${c * c} - ${a * a}}{2} = ${num(abac)}`,
      },
      {
        labelKey: 'h_tri_target',
        latex: `${AB} \\cdot ${BC} = ${AB} \\cdot (${AC} - ${AB}) = ${AB} \\cdot ${AC} - |${AB}|^2 = ${num(abac)} - ${c * c} = ${num(abbc)}`,
        value: correct,
      },
    ];
  },
});

/** Pairs of vectors of a regular hexagon with side s: lengths s√k, and the angle between them. */
const HEX_PAIRS = [
  { from: ['AB', 'AC'], lengths: [1, 3], theta: 30, lengthKey: 'h_hex_ac', angleKey: 'h_hex_bac' },
  { from: ['AB', 'AD'], lengths: [1, 4], theta: 60, lengthKey: 'h_hex_ad', angleKey: 'h_hex_bad' },
  { from: ['AC', 'AE'], lengths: [3, 3], theta: 60, lengthKey: 'h_hex_ac', angleKey: 'h_hex_cae' },
  {
    from: ['AB', 'CD'],
    lengths: [1, 1],
    theta: 120,
    lengthKey: 'h_hex_sides',
    angleKey: 'h_hex_turn',
  },
] as const;

/** |p||q| cos θ for a hexagon pair. */
const hexDot = (pair: number, s: number): Rational => {
  const { lengths, theta } = HEX_PAIRS[pair];
  const size = Surd.sqrt(R(s * s * lengths[0])).mul(Surd.sqrt(R(s * s * lengths[1])));
  return size.mul(cosOf(theta)).toRational();
};

export const dotHexagon = hard({
  skill: 'v_dot',
  sample: (rng) => ({ pair: rng.int(0, HEX_PAIRS.length - 1), s: rng.int(2, 6) }),
  solve: ({ pair, s }) => asScalar(hexDot(pair, s)),
  exact({ pair, s }, correct) {
    if (correct.kind !== 'scalar') return 'a number';
    // Put the hexagon on axes, centre at the origin and corner k at s(cos 60k°, sin 60k°). Each point is
    // kept as (x, y) meaning (x, y√3), so every product stays rational.
    const corner: Record<string, [Rational, Rational]> = {
      A: [R(s), R(0)],
      B: [R(s, 2), R(s, 2)],
      C: [R(-s, 2), R(s, 2)],
      D: [R(-s), R(0)],
      E: [R(-s, 2), R(-s, 2)],
      F: [R(s, 2), R(-s, 2)],
    };
    const vecOf = (name: string): [Rational, Rational] => {
      const [P, Q] = [corner[name[0]], corner[name[1]]];
      return [Q[0].sub(P[0]), Q[1].sub(P[1])];
    };
    const [x, y] = HEX_PAIRS[pair].from.map(vecOf);
    // (x₁, y₁√3) · (x₂, y₂√3) = x₁x₂ + 3y₁y₂.
    const value = x[0].mul(y[0]).add(x[1].mul(y[1]).mul(R(3)));
    return correct.value.equals(value) ? null : 'the dot product is wrong';
  },
  numbers: ({ s }) => [R(s)],
  products: ({ s }) => [S(s * s), S(3 * s * s)],
  params: ({ s }) => ({ s: String(s) }),
  latex: ({ pair }) => {
    const [p, q] = HEX_PAIRS[pair].from;
    return { expr: `${arrow(p[0], p[1])} \\cdot ${arrow(q[0], q[1])}` };
  },
  steps({ pair, s }, correct): Step[] {
    const { from, lengths, theta, lengthKey, angleKey } = HEX_PAIRS[pair];
    const [p, q] = from;
    const [P, Q] = [arrow(p[0], p[1]), arrow(q[0], q[1])];
    const len = (k: number) => surd(Surd.sqrt(R(s * s * k)));
    const AC = arrow('A', 'C');
    const lengthLatex =
      lengthKey === 'h_hex_ac'
        ? `|${AC}|^2 = ${s}^2 + ${s}^2 - 2(${s})(${s})\\cos 120^\\circ = ${2 * s * s} + ${s * s} = ${3 * s * s} \\;\\Rightarrow\\; |${AC}| = ${len(3)}`
        : lengthKey === 'h_hex_ad'
          ? `|${arrow('A', 'D')}| = |${arrow('A', 'O')}| + |${arrow('O', 'D')}| = ${s} + ${s} = ${2 * s}`
          : `|${P}| = |${Q}| = ${s}`;
    return [
      { labelKey: lengthKey, latex: lengthLatex },
      { labelKey: angleKey, latex: `\\theta = ${theta}^\\circ` },
      {
        labelKey: 'h_dot_polar',
        latex: chain(
          `${P} \\cdot ${Q} = |${P}||${Q}|\\cos ${theta}^\\circ`,
          `(${len(lengths[0])})(${len(lengths[1])})\\left(${surd(cosOf(theta))}\\right)`,
          num(hexDot(pair, s)),
        ),
        value: correct,
      },
    ];
  },
});

const ANGLES = [60, 120] as const;

/** s that makes (pu + qv) ⊥ (ru + sv), or null. */
const perpS = (a: number, b: number, theta: number, p: number, q: number, r: number) => {
  const d = cosAt(theta).mul(R(a * b));
  const bottom = d.mul(R(p)).add(R(q * b * b));
  if (bottom.isZero()) return null;
  return R(p * a * a)
    .add(d.mul(R(q)))
    .mul(R(-r))
    .div(bottom);
};
const perpSOf = (a: number, b: number, theta: number, p: number, q: number, r: number) =>
  perpS(a, b, theta, p, q, r)?.n ?? 1;

export const perpComboAngle = hard({
  skill: 'v_dot_props',
  sample: (rng) => ({
    a: rng.int(1, 6),
    b: rng.int(1, 6),
    theta: rng.pick(ANGLES),
    p: rng.int(1, 3),
    q: rng.pick(SIGNED),
    r: rng.int(1, 3),
  }),
  check({ a, b, theta, p, q, r }) {
    const s = perpS(a, b, theta, p, q, r);
    if (!s || !s.isInteger() || s.isZero() || Math.abs(s.n) > 4) return 's is a small whole number';
    if (p * s.n + q * r === 0) return 'u · v is in the equation';
    return p * s.n - q * r === 0 ? 'the two combinations differ' : null;
  },
  solve: ({ theta }) => asScalar(R(theta)),
  exact({ a, b, theta, p, q, r }, correct) {
    if (correct.kind !== 'scalar') return 'an angle';
    if (!isStandardAngle(correct.value.n)) return 'a standard angle';
    // At the key's angle the two combinations are perpendicular.
    const s = perpSOf(a, b, theta, p, q, r);
    const d = cosAt(correct.value.n).mul(R(a * b));
    return comboDot(p, q, r, s, R(a * a), d, R(b * b)).isZero() ? null : 'not perpendicular';
  },
  numbers: ({ a, b, p, q, r }) => [a, b, p, q, r].map((n) => R(n)),
  products: ({ a, b }) => [S(a * a), S(b * b), S(a * b)],
  degrees: true,
  params: ({ a, b }) => ({ a: String(a), b: String(b) }),
  latex: ({ a, b, theta, p, q, r }) => ({
    x: combo(p, q),
    y: combo(r, perpSOf(a, b, theta, p, q, r)),
  }),
  affix: angleAffix,
  steps({ a, b, theta, p, q, r }, correct): Step[] {
    const s = perpSOf(a, b, theta, p, q, r);
    const mid = p * s + q * r;
    const known = R(p * r * a * a + q * s * b * b);
    const d = known.neg().div(R(mid));
    const cos = d.div(R(a * b));
    return [
      {
        labelKey: 'h_perp_zero',
        latex: `(${combo(p, q)}) \\cdot (${combo(r, s)}) = ${expandLatex(p, q, r, s)} = 0`,
      },
      {
        labelKey: 'h_substitute',
        latex: `${lead(p * r, a * a)} ${plus(mid, `(${U} \\cdot ${V})`)} ${then(q * s, b * b)} = 0 \\;\\Rightarrow\\; ${coeff(mid)}(${U} \\cdot ${V}) = ${num(known.neg())} \\;\\Rightarrow\\; ${U} \\cdot ${V} = ${num(d)}`,
      },
      {
        labelKey: 'h_cos_from_dot',
        latex: `\\cos\\theta = \\frac{${U} \\cdot ${V}}{|${U}||${V}|} = \\frac{${num(d)}}{(${a})(${b})} = ${num(cos)}`,
      },
      { labelKey: 'h_cos_angle', latex: `\\theta = ${theta}^\\circ`, value: correct },
    ];
  },
});

export const threeVectorsZero = hard({
  skill: 'v_dot_props',
  sample: (rng) => ({ a: rng.int(2, 9), b: rng.int(2, 9), c: rng.int(2, 9) }),
  check: ({ a, b, c }) =>
    a + b <= c || b + c <= a || a + c <= b ? 'the three close into a triangle' : null,
  solve: ({ a, b, c }) => asScalar(R(-(a * a + b * b + c * c), 2)),
  exact({ a, b, c }, correct) {
    if (correct.kind !== 'scalar') return 'a number';
    // Each product alone from w = −(u + v) and its turns: u · v = (c² − a² − b²)/2, and so on.
    const uv = R(c * c - a * a - b * b, 2);
    const vw = R(a * a - b * b - c * c, 2);
    const wu = R(b * b - c * c - a * a, 2);
    return correct.value.equals(uv.add(vw).add(wu)) ? null : 'the sum is wrong';
  },
  numbers: ({ a, b, c }) => [R(a), R(b), R(c)],
  products: ({ a, b, c }) => [S(a * a), S(b * b), S(c * c)],
  params: ({ a, b, c }) => ({ a: String(a), b: String(b), c: String(c) }),
  steps({ a, b, c }, correct): Step[] {
    const W = bold('w');
    const sum = a * a + b * b + c * c;
    const cyclic = `${U} \\cdot ${V} + ${V} \\cdot ${W} + ${W} \\cdot ${U}`;
    return [
      {
        labelKey: 'h_square_zero',
        latex: `${U} + ${V} + ${W} = \\mathbf{0} \\;\\Rightarrow\\; (${U} + ${V} + ${W}) \\cdot (${U} + ${V} + ${W}) = 0`,
      },
      {
        labelKey: 'h_expand_three',
        latex: `|${U}|^2 + |${V}|^2 + |${W}|^2 + 2(${cyclic}) = 0`,
      },
      {
        labelKey: 'h_substitute',
        latex: `${a * a} + ${b * b} + ${c * c} + 2(${cyclic}) = 0 \\;\\Rightarrow\\; ${cyclic} = ${chain(`-\\frac{${sum}}{2}`, num(R(-sum, 2)))}`,
        value: correct,
      },
    ];
  },
});

/** cos of the angle between pu + v and u − qv when u ⊥ v. */
const sumDiffCos = (a: number, b: number, p: number, q: number): Surd => {
  const top = R(p * a * a - q * b * b);
  return Surd.rational(top).div(
    Surd.sqrt(R(p * p * a * a + b * b)).mul(Surd.sqrt(R(a * a + q * q * b * b))),
  );
};

export const cosSumDiff = hard({
  skill: 'v_dot_props',
  sample: (rng) => ({ a: rng.int(1, 6), b: rng.int(1, 6), p: rng.int(1, 3), q: rng.int(1, 3) }),
  check({ a, b, p, q }) {
    const cos = sumDiffCos(a, b, p, q);
    if (cos.isZero()) return 'not perpendicular';
    if (p * p * a * a + b * b > 200 || a * a + q * q * b * b > 200) return 'lengths stay small';
    return cos.coeff.d > 12 || cos.radicand > 200 ? 'a tidy cosine' : null;
  },
  solve: ({ a, b, p, q }) => asSurd(sumDiffCos(a, b, p, q)),
  exact({ a, b, p, q }, correct) {
    if (correct.kind !== 'surd') return 'a cosine';
    // u = (a, 0) and v = (0, b): pu + v = (pa, b) and u − qv = (a, −qb).
    const X = vec([p * a, b]);
    const Y = vec([a, -q * b]);
    const xy = dot(X, Y);
    const cos2 = xy.mul(xy).div(normSq(X).mul(normSq(Y)));
    const sameSign = correct.value.sign() === xy.sign();
    return correct.value.square().equals(cos2) && sameSign ? null : 'the cosine is wrong';
  },
  numbers: ({ a, b, p, q }) => [a, b, p, q].map((n) => R(n)),
  products: ({ a, b, p, q }) => [S(p * a * a), S(q * b * b), S(p * p * a * a), S(q * q * b * b)],
  between: ({ a, b, p, q }) => [S(p * p * a * a + b * b), S(a * a + q * q * b * b)],
  params: ({ a, b }) => ({ a: String(a), b: String(b) }),
  latex: ({ p, q }) => ({ x: `${coeff(p)}${U} + ${V}`, y: `${U} - ${coeff(q)}${V}` }),
  affix: () => ({ before: thVectorHard.answer.cos }),
  steps({ a, b, p, q }, correct): Step[] {
    const [X, Y] = [`${coeff(p)}${U} + ${V}`, `${U} - ${coeff(q)}${V}`];
    const top = R(p * a * a - q * b * b);
    const [x2, y2] = [p * p * a * a + b * b, a * a + q * q * b * b];
    const bottom = Surd.sqrt(R(x2)).mul(Surd.sqrt(R(y2)));
    const mid = 1 - p * q;
    const middle = mid === 0 ? '' : ` ${plus(mid, `(${U} \\cdot ${V})`)}`;
    return [
      {
        labelKey: 'h_perp_given',
        latex: `(${X}) \\cdot (${Y}) = ${coeff(p)}|${U}|^2${middle} ${plus(-q, `|${V}|^2`)} = ${lead(p, a * a)} ${then(-q, b * b)} = ${num(top)}`,
      },
      {
        labelKey: 'h_norm_combo',
        latex: `|${X}|^2 = ${lead(p * p, a * a)} + ${b * b} = ${x2},\\; |${Y}|^2 = ${a * a} ${then(q * q, b * b)} = ${y2}`,
      },
      {
        labelKey: 'h_cos_from_dot',
        latex: `\\cos\\theta = \\frac{${num(top)}}{\\sqrt{${x2}}\\sqrt{${y2}}} = ${ratioChain(S(top), bottom)}`,
        value: correct,
      },
    ];
  },
});

const STANDARD = [30, 45, 60, 120, 135, 150] as const;
const standardAngle = (u: Vec, v: Vec): number | null => {
  if (isZeroVec(u) || isZeroVec(v)) return null;
  const cos = Surd.rational(dot(u, v)).div(Surd.sqrt(normSq(u).mul(normSq(v))));
  const angle = angleOfCos(cos);
  return angle !== null && (STANDARD as readonly number[]).includes(angle) ? angle : null;
};

/**
 * The worked lines for the angle between two named vectors, the last one ending on θ. Names come as
 * LaTeX for the formulas and as plain text for the Thai labels.
 */
function angleSteps(
  x: Vec,
  y: Vec,
  [xn, yn]: [string, string],
  [xt, yt]: [string, string],
  theta: number,
): Step[] {
  const bottom = Surd.sqrt(normSq(x)).mul(Surd.sqrt(normSq(y)));
  // A clip animates these only for short plain names (x, BA).
  const plain = [xt, yt].every((name) => /^[A-Za-z]{1,2}$/.test(name));
  return [
    {
      labelKey: 'h_dot',
      params: { a: xt, b: yt },
      latex: `${xn} \\cdot ${yn} = ${dotChain(x, y)}`,
      ...(plain && {
        visual: { kind: 'dot' as const, a: x, b: y, names: [xt, yt] as [string, string] },
      }),
    },
    {
      labelKey: 'h_norm',
      params: { a: xt },
      latex: normChain(xn, x),
      ...(plain && { visual: { kind: 'norm' as const, v: x, name: xt } }),
    },
    {
      labelKey: 'h_norm',
      params: { a: yt },
      latex: normChain(yn, y),
      ...(plain && { visual: { kind: 'norm' as const, v: y, name: yt } }),
    },
    { labelKey: 'h_cos_from_dot', latex: `\\cos\\theta = ${ratioChain(S(dot(x, y)), bottom)}` },
    { labelKey: 'h_cos_angle', latex: `\\theta = ${theta}^\\circ` },
  ];
}

const shifted = (B: readonly number[], d: readonly number[]): Vec => vec(B.map((b, i) => b + d[i]));

export const angleAtVertex = hard({
  skill: 'v_angle',
  sample: (rng) => ({
    B: three(() => rng.int(-3, 3)),
    BA: three(() => rng.int(-3, 3)),
    BC: three(() => rng.int(-3, 3)),
  }),
  check({ B, BA, BC }) {
    if (standardAngle(vec(BA), vec(BC)) === null) return 'a standard angle';
    return fits(shifted(B, BA), 9) && fits(shifted(B, BC), 9) ? null : 'A and C stay near';
  },
  solve: ({ BA, BC }) => asScalar(R(standardAngle(vec(BA), vec(BC)) ?? 0)),
  exact({ B, BA, BC }, correct) {
    if (correct.kind !== 'scalar') return 'an angle';
    if (!isStandardAngle(correct.value.n)) return 'a standard angle';
    // The cosine rule on the triangle's three sides must give the same cos B.
    const [A, C] = [shifted(B, BA), shifted(B, BC)];
    const [a2, c2, b2] = [normSq(sub(C, vec(B))), normSq(sub(A, vec(B))), normSq(sub(C, A))];
    const cos = Surd.rational(a2.add(c2).sub(b2).div(R(2))).div(Surd.sqrt(a2.mul(c2)));
    return cos.equals(cosOf(correct.value.n)) ? null : 'cos B disagrees';
  },
  numbers: ({ B, BA, BC }) => [...vec(B), ...shifted(B, BA), ...shifted(B, BC)],
  products: ({ BA, BC }) => BA.map((x, i) => S(x * BC[i])),
  degrees: true,
  latex: ({ B, BA, BC }) => ({
    a: point('A', shifted(B, BA)),
    b: point('B', vec(B)),
    c: point('C', shifted(B, BC)),
  }),
  affix: angleAffix,
  steps({ B, BA, BC }, correct): Step[] {
    const [A, C] = [shifted(B, BA), shifted(B, BC)];
    const theta = standardAngle(vec(BA), vec(BC)) ?? 0;
    const steps = angleSteps(
      vec(BA),
      vec(BC),
      [arrow('B', 'A'), arrow('B', 'C')],
      ['BA', 'BC'],
      theta,
    );
    return [
      {
        labelKey: 'h_vertex_vectors',
        latex: `${arrow('B', 'A')} = ${subChain(A, vec(B))},\\; ${arrow('B', 'C')} = ${subChain(C, vec(B))}`,
      },
      ...steps.slice(0, -1),
      { ...steps[steps.length - 1], value: correct },
    ];
  },
});

const COMBOS = [
  [1, 1, 1, -1],
  [1, 2, 1, -1],
  [2, 1, 1, -2],
  [1, -2, 2, 1],
  [1, 1, 2, -1],
] as const;
const comboVec = (u: readonly number[], v: readonly number[], p: number, q: number): Vec =>
  vec(u.map((x, i) => p * x + q * v[i]));

export const angleCombo = hard({
  skill: 'v_angle',
  sample: (rng) => ({
    u: three(() => rng.int(-3, 3)),
    v: three(() => rng.int(-3, 3)),
    which: rng.int(0, COMBOS.length - 1),
  }),
  check({ u, v, which }) {
    if (isZeroVec(cross(vec(u), vec(v)))) return 'u ∦ v';
    const [p, q, r, s] = COMBOS[which];
    const [X, Y] = [comboVec(u, v, p, q), comboVec(u, v, r, s)];
    if (!fits(X, 9) || !fits(Y, 9)) return 'the combinations stay small';
    return standardAngle(X, Y) === null ? 'a standard angle' : null;
  },
  solve: ({ u, v, which }) => {
    const [p, q, r, s] = COMBOS[which];
    return asScalar(R(standardAngle(comboVec(u, v, p, q), comboVec(u, v, r, s)) ?? 0));
  },
  exact({ u, v, which }, correct) {
    if (correct.kind !== 'scalar') return 'an angle';
    if (!isStandardAngle(correct.value.n)) return 'a standard angle';
    // cos θ again from |u|², u · v and |v|², without building the combinations.
    const [p, q, r, s] = COMBOS[which];
    const [A, D, B] = [normSq(vec(u)), dot(vec(u), vec(v)), normSq(vec(v))];
    const xy = comboDot(p, q, r, s, A, D, B);
    const xx = comboDot(p, q, p, q, A, D, B);
    const yy = comboDot(r, s, r, s, A, D, B);
    const cos = Surd.rational(xy).div(Surd.sqrt(xx.mul(yy)));
    return cos.equals(cosOf(correct.value.n)) ? null : 'cos θ disagrees';
  },
  numbers: ({ u, v }) => [...vec(u), ...vec(v)],
  products: ({ u, v, which }) => {
    const [p, q, r, s] = COMBOS[which];
    const [X, Y] = [comboVec(u, v, p, q), comboVec(u, v, r, s)];
    return X.map((x, i) => S(x.mul(Y[i])));
  },
  degrees: true,
  latex: ({ u, v, which }) => {
    const [p, q, r, s] = COMBOS[which];
    return { u: ijk(vec(u)), v: ijk(vec(v)), x: combo(p, q), y: combo(r, s) };
  },
  affix: angleAffix,
  steps({ u, v, which }, correct): Step[] {
    const [p, q, r, s] = COMBOS[which];
    const [X, Y] = [comboVec(u, v, p, q), comboVec(u, v, r, s)];
    const theta = standardAngle(X, Y) ?? 0;
    const times = (k: number, x: number) => (k === 1 ? `(${x})` : `${k}(${x})`);
    const written = (a: number, b: number) =>
      u.map((x, i) => `${times(a, x)} ${b < 0 ? '-' : '+'} ${times(Math.abs(b), v[i])}`);
    const steps = angleSteps(X, Y, [bold('x'), bold('y')], ['x', 'y'], theta);
    return [
      {
        labelKey: 'h_build_combo',
        latex: `${bold('x')} = ${combo(p, q)} = \\left(${written(p, q).join(', ')}\\right) = ${tupleOf(X)},\\; ${bold('y')} = ${combo(r, s)} = \\left(${written(r, s).join(', ')}\\right) = ${tupleOf(Y)}`,
      },
      ...steps.slice(0, -1),
      { ...steps[steps.length - 1], value: correct },
    ];
  },
});

/** The quadratic from squaring u · v = |u||v| cos θ, with m at slot `at` of u. */
function angleQuadratic(u: readonly number[], v: readonly number[], at: number, theta: number) {
  const alpha = v[at];
  const beta = u.reduce((s, x, i) => (i === at ? s : s + x * v[i]), 0);
  const gamma = u.reduce((s, x, i) => (i === at ? s : s + x * x), 0);
  const K = normSq(vec(v)).mul(cosOf(theta as 60).square());
  const a = R(alpha * alpha).sub(K);
  const b = R(2 * alpha * beta);
  const c = R(beta * beta).sub(K.mul(R(gamma)));
  return { alpha, beta, gamma, K, a, b, c };
}

/** The roots of the squared equation, and the positive ones that really give the angle. */
function angleRoots(u: readonly number[], v: readonly number[], at: number, theta: number) {
  const { alpha, beta, a, b, c } = angleQuadratic(u, v, at, theta);
  const roots = rationalRoots(a, b, c) ?? [];
  const sign = cosOf(theta as 60).sign();
  return {
    roots,
    good: roots.filter((m) => m.sign() > 0 && m.mul(R(alpha)).add(R(beta)).sign() === sign),
  };
}

const ANGLE_THETAS = [45, 60, 120, 135] as const;

export const angleUnknown = hard({
  skill: 'v_angle',
  sample: (rng) => ({
    u: three(() => rng.int(-3, 3)),
    v: three(() => rng.int(-3, 3)),
    at: rng.int(0, 2),
  }),
  check({ u, v, at }) {
    if (u[at] <= 0) return 'm is positive';
    if (v[at] === 0) return 'm reaches u · v';
    const theta = standardAngle(vec(u), vec(v));
    if (theta === null || !(ANGLE_THETAS as readonly number[]).includes(theta)) {
      return 'a standard angle';
    }
    if (angleQuadratic(u, v, at, theta).a.isZero()) return 'a real quadratic';
    const { roots, good } = angleRoots(u, v, at, theta);
    if (roots.length !== 2 || roots.some((r) => !r.isInteger())) return 'two whole roots';
    return good.length === 1 && good[0].equals(R(u[at])) ? null : 'one root fits';
  },
  solve: ({ u, at }) => asScalar(R(u[at])),
  exact({ u, v, at }, correct) {
    if (correct.kind !== 'scalar') return 'm is a number';
    const theta = standardAngle(vec(u), vec(v));
    const w = vec(u).map((x, i) => (i === at ? correct.value : x));
    return theta !== null && standardAngle(w, vec(v)) === theta ? null : 'the angle is wrong';
  },
  numbers: ({ u, v, at }) => [...vec(u).filter((_, i) => i !== at), ...vec(v)],
  products: ({ u, v }) => u.map((x, i) => S(x * v[i])),
  params: ({ u, v }) => ({ theta: String(standardAngle(vec(u), vec(v)) ?? 0) }),
  latex: ({ u, v, at }) => ({ u: ijkWith(vec(u), at, 'm'), v: ijk(vec(v)) }),
  affix: () => ({ before: unknown('m') }),
  steps({ u, v, at }, correct): Step[] {
    const theta = standardAngle(vec(u), vec(v)) ?? 60;
    const { alpha, beta, gamma, K, a, b, c } = angleQuadratic(u, v, at, theta);
    const { roots, good } = angleRoots(u, v, at, theta);
    const size = surd(Surd.sqrt(normSq(vec(v))));
    const left = beta === 0 ? `${coeff(alpha)}m` : `${coeff(alpha)}m ${plus(beta)}`;
    const bad = roots.find((r) => !good.some((g) => g.equals(r)));
    const m = good[0] ?? R(0);
    return [
      {
        labelKey: 'h_angle_setup',
        latex: `${U} \\cdot ${V} = ${left},\\; |${U}| = \\sqrt{m^2 + ${gamma}},\\; |${V}| = ${size}`,
      },
      {
        labelKey: 'h_angle_equation',
        latex: `${left} = \\sqrt{m^2 + ${gamma}}\\left(${size}\\right)\\left(${surd(cosOf(theta as 60))}\\right)`,
      },
      {
        labelKey: 'h_square_both',
        latex: `\\left(${left}\\right)^2 = ${num(K)}\\left(m^2 + ${gamma}\\right) \\;\\Rightarrow\\; ${quadraticLatex(a, b, c, 'm')} = 0`,
      },
      {
        labelKey: 'h_quadratic',
        latex: `${factoredLatex(a, roots, 'm')} \\;\\Rightarrow\\; m = ${roots.map(num).join(',\\; ')}`,
      },
      {
        labelKey: 'h_check_root',
        params: { theta: String(theta) },
        latex: bad
          ? `m = ${num(bad)}: ${left.replace(/m/g, `(${num(bad)})`)} = ${num(bad.mul(R(alpha)).add(R(beta)))} \\;\\Rightarrow\\; m = ${num(m)}`
          : `m = ${num(m)}`,
        value: correct,
      },
    ];
  },
});
