import { thVector } from '@/lib/content/th.vector';
import { thVectorHard } from '@/lib/content/th.vector.hard';
import { Rational } from '@/lib/core/rational';
import { Surd } from '@/lib/core/surd';
import { fillTokens } from '@/lib/core/tokens';
import { arrow, factor, num, surd } from '../latex';
import { angleOfCos, cross, dot, normSq, sub } from '../ops';
import { asScalar, asSurd, asSurdVector, asVector } from '../school/form';
import type { Vec } from '../types';
import type { Step } from '../worked';
import {
  addChain,
  AXES,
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
  S,
  scaleChain,
  solveTwo,
  squaresChain,
  subChain,
  tupleOf,
} from './kit';
import { hard } from './spec';

// Rows 14 to 16 of sets 2–4: direction cosines, perpendicular vectors with unknowns, and the foot of a
// perpendicular used for a distance or a reflection.

const vec = (parts: readonly number[]): Vec => parts.map((part) => R(part));
const three = (draw: () => number): number[] => [draw(), draw(), draw()];
const isZeroVec = (v: Vec): boolean => v.every((part) => part.isZero());
const fits = (v: Vec, max: number): boolean => v.every((part) => part.abs().compare(R(max)) <= 0);
const unknown = (name: string) => fillTokens(thVector.answer.unknown, { x: name });
const bold = (name: string) => `\\mathbf{${name}}`;
const [U, V] = [bold('u'), bold('v')];
const point = (name: string, v: Vec): string => `${name}${tupleOf(v)}`;
const AXIS_NAMES = ['X', 'Y', 'Z'] as const;
const ANGLE_NAMES = ['\\alpha', '\\beta', '\\gamma'] as const;
/** ± k(x) as a later term. */
const then = (k: number, x: number | string): string => plus(k, `(${x})`);

/** ai + bj + ck where a part may be a name or an expression such as m + 2. */
function ijkTerms(parts: readonly (number | string)[]): string {
  const out: string[] = [];
  parts.forEach((part, i) => {
    if (typeof part === 'number') {
      if (part === 0) return;
      out.push(out.length ? plus(part, AXES[i]) : `${coeff(part)}${AXES[i]}`);
      return;
    }
    const body = part.includes(' ') ? `(${part})` : part;
    out.push(out.length ? `+ ${body}${AXES[i]}` : `${body}${AXES[i]}`);
  });
  return out.join(' ');
}

// ── Row 14: direction cosines ──────────────────────────────────────────────────────────────────

/** cos² of the angles with the X, Y and Z axes, in quarters: each row adds up to one. */
const SQUARES = [
  [1, 1, 2],
  [1, 2, 1],
  [2, 1, 1],
  [3, 1, 0],
  [3, 0, 1],
  [1, 3, 0],
  [0, 3, 1],
  [1, 0, 3],
  [0, 1, 3],
  [2, 2, 0],
  [2, 0, 2],
  [0, 2, 2],
] as const;
const SIGNS = [-1, 1] as const;

const cosinesOf = (which: number, signs: readonly number[]): Surd[] =>
  SQUARES[which].map((q, i) => Surd.sqrt(R(q, 4)).mul(signs[i]));
const degreesOf = (cos: Surd): number => angleOfCos(cos) ?? 90;

export const dircosVector = hard({
  skill: 'v_dircos',
  sample: (rng) => ({
    L: rng.int(2, 9),
    which: rng.int(0, SQUARES.length - 1),
    signs: three(() => rng.pick(SIGNS)),
    missing: rng.int(0, 2),
  }),
  check: ({ which, missing }) =>
    SQUARES[which][missing] === 0 ? 'the third angle is not a right angle' : null,
  solve: ({ L, which, signs }) => asSurdVector(cosinesOf(which, signs).map((c) => c.mul(L))),
  exact({ L, which, signs, missing }, correct) {
    if (correct.kind !== 'vector') return 'a vector';
    const w = correct.value;
    const length = w.reduce((sum, part) => sum.add(part.square()), Rational.ZERO);
    if (!length.equals(R(L * L))) return 'the length is wrong';
    const cos = cosinesOf(which, signs);
    for (let i = 0; i < 3; i += 1) {
      if (i === missing) continue;
      if (!w[i].div(L).equals(cos[i])) return 'a given angle is wrong';
    }
    return w[missing].sign() === signs[missing] ? null : 'the third angle has the wrong kind';
  },
  numbers: ({ L }) => [R(L)],
  products: ({ L }) => [S(L * L)],
  params({ L, which, signs, missing }) {
    const cos = cosinesOf(which, signs);
    const [i, j] = [0, 1, 2].filter((k) => k !== missing);
    const words = thVectorHard.words;
    return {
      L: String(L),
      first: String(degreesOf(cos[i])),
      fa: AXIS_NAMES[i],
      second: String(degreesOf(cos[j])),
      sa: AXIS_NAMES[j],
      ma: AXIS_NAMES[missing],
      kind: signs[missing] < 0 ? words.obtuse : words.acute,
    };
  },
  steps({ L, which, signs, missing }, correct): Step[] {
    const cos = cosinesOf(which, signs);
    const known = [0, 1, 2].filter((k) => k !== missing);
    const sumKnown = R(SQUARES[which][known[0]] + SQUARES[which][known[1]], 4);
    const third = R(SQUARES[which][missing], 4);
    const general = ANGLE_NAMES.map((a) => `\\cos^2${a}`).join(' + ');
    const values = [0, 1, 2]
      .map((k) => (k === missing ? `\\cos^2${ANGLE_NAMES[k]}` : `\\left(${surd(cos[k])}\\right)^2`))
      .join(' + ');
    const gamma = ANGLE_NAMES[missing];
    return [
      {
        labelKey: 'h_known_cos',
        latex: known
          .map(
            (k) => `\\cos${ANGLE_NAMES[k]} = \\cos ${degreesOf(cos[k])}^\\circ = ${surd(cos[k])}`,
          )
          .join(',\\; '),
      },
      {
        labelKey: 'h_dircos_rule',
        latex: `${general} = 1 \\;\\Rightarrow\\; ${values} = 1 \\;\\Rightarrow\\; \\cos^2${gamma} = 1 - ${num(sumKnown)} = ${num(third)}`,
      },
      {
        labelKey: 'h_pick_sign',
        latex: `\\cos${gamma} = \\pm ${surd(cos[missing].abs())} \\;\\Rightarrow\\; \\cos${gamma} = ${surd(cos[missing])}`,
      },
      {
        labelKey: 'h_scale_dircos',
        latex: `${U} = |${U}|(\\cos\\alpha, \\cos\\beta, \\cos\\gamma) = ${L}${tupleOf(cos)} = ${tupleOf(cos.map((c) => c.mul(L)))}`,
        value: correct,
      },
    ];
  },
});

const midpointOf = (B: readonly number[], h: readonly number[]): Vec =>
  vec(B.map((b, i) => b + h[i]));
const cornerC = (B: readonly number[], h: readonly number[]): Vec =>
  vec(B.map((b, i) => b + 2 * h[i]));
const unitOf = (v: Vec): Surd[] => {
  const size = Surd.sqrt(normSq(v));
  return v.map((part) => Surd.rational(part).div(size));
};

export const dircosMidpoint = hard({
  skill: 'v_dircos',
  sample: (rng) => ({
    A: three(() => rng.int(-4, 4)),
    B: three(() => rng.int(-4, 4)),
    h: three(() => rng.int(-3, 3)),
  }),
  check({ A, B, h }) {
    if (h.every((part) => part === 0)) return 'B ≠ C';
    if (!fits(cornerC(B, h), 9)) return 'C stays near';
    const AM = sub(midpointOf(B, h), vec(A));
    if (AM.filter((part) => !part.isZero()).length < 2) return 'AM is off the axes';
    if (normSq(AM).compare(R(150)) > 0) return 'AM stays short';
    const unit = unitOf(AM);
    return unit.some((part) => part.coeff.d > 12 || part.radicand > 200) ? 'tidy cosines' : null;
  },
  solve: ({ A, B, h }) => asSurdVector(unitOf(sub(midpointOf(B, h), vec(A)))),
  exact({ A, B, h }, correct) {
    if (correct.kind !== 'vector') return 'a vector';
    // M again as (B + C)/2, and the answer times |AM| must give AM back.
    const C = cornerC(B, h);
    const M = vec(B).map((b, i) => b.add(C[i]).div(R(2)));
    const AM = sub(M, vec(A));
    const size = Surd.sqrt(normSq(AM));
    return correct.value.every((part, i) => part.mul(size).equals(Surd.rational(AM[i])))
      ? null
      : 'not the direction of AM';
  },
  numbers: ({ A, B, h }) => [...vec(A), ...vec(B), ...cornerC(B, h)],
  products: ({ A, B, h }) => sub(midpointOf(B, h), vec(A)).map((part) => S(part.mul(part))),
  latex: ({ A, B, h }) => ({
    a: point('A', vec(A)),
    b: point('B', vec(B)),
    c: point('C', cornerC(B, h)),
  }),
  steps({ A, B, h }, correct): Step[] {
    const C = cornerC(B, h);
    const M = midpointOf(B, h);
    const AM = sub(M, vec(A));
    const halves = B.map((b, i) => `\\frac{${b} ${plus(C[i].n)}}{2}`);
    const size = Surd.sqrt(normSq(AM));
    return [
      {
        labelKey: 'h_midpoint',
        params: { p: 'M', side: 'BC' },
        latex: `M = \\left(${halves.join(', ')}\\right) = ${tupleOf(M)}`,
      },
      {
        labelKey: 'h_points',
        params: { a: 'AM' },
        latex: `${arrow('A', 'M')} = ${subChain(M, vec(A))}`,
      },
      {
        labelKey: 'h_norm',
        params: { a: 'AM' },
        latex: normChain(arrow('A', 'M'), AM),
        visual: { kind: 'norm', v: AM, name: 'AM' },
      },
      {
        labelKey: 'h_dircos_divide',
        latex: `(\\cos\\alpha, \\cos\\beta, \\cos\\gamma) = \\frac{1}{${surd(size)}}${tupleOf(AM)} = ${tupleOf(unitOf(AM))}`,
        value: correct,
      },
    ];
  },
});

/** Whole vectors with whole lengths, |v| ≤ 9. */
const QUADS = [
  [1, 2, 2, 3],
  [2, 3, 6, 7],
  [1, 4, 8, 9],
  [4, 4, 7, 9],
] as const;
const ORDERS = [
  [0, 1, 2],
  [0, 2, 1],
  [1, 0, 2],
  [1, 2, 0],
  [2, 0, 1],
  [2, 1, 0],
] as const;
const quadVector = (quad: number, order: number, signs: readonly number[]): number[] =>
  ORDERS[order].map((k, i) => QUADS[quad][k] * signs[i]);
const quadCos = (quad: number, order: number, signs: readonly number[], at: number): Rational =>
  R(quadVector(quad, order, signs)[at], QUADS[quad][3]);

export const dircosUnknown = hard({
  skill: 'v_dircos',
  sample: (rng) => ({
    quad: rng.int(0, QUADS.length - 1),
    order: rng.int(0, ORDERS.length - 1),
    signs: three(() => rng.pick(SIGNS)),
    at: rng.int(0, 2),
  }),
  solve: ({ quad, order, signs, at }) => asScalar(R(quadVector(quad, order, signs)[at])),
  exact({ quad, order, signs, at }, correct) {
    if (correct.kind !== 'scalar') return 'm is a number';
    const u = quadVector(quad, order, signs);
    const K = u.reduce((sum, x, i) => (i === at ? sum : sum + x * x), 0);
    const m = correct.value;
    const cos = Surd.rational(m).div(Surd.sqrt(m.mul(m).add(R(K))));
    return cos.equals(Surd.rational(quadCos(quad, order, signs, at)))
      ? null
      : 'the cosine is wrong';
  },
  numbers: ({ quad, order, signs, at }) => [
    ...vec(quadVector(quad, order, signs)).filter((_, i) => i !== at),
    quadCos(quad, order, signs, at),
  ],
  products: ({ quad, order, signs, at }) => {
    const cos = quadCos(quad, order, signs, at);
    return [S(cos.n * cos.n), S(cos.d * cos.d)];
  },
  params: ({ at }) => ({ axis: AXIS_NAMES[at] }),
  latex: ({ quad, order, signs, at }) => ({
    u: ijkWith(vec(quadVector(quad, order, signs)), at, 'm'),
    angle: ANGLE_NAMES[at],
    c: `\\cos${ANGLE_NAMES[at]} = ${num(quadCos(quad, order, signs, at))}`,
  }),
  affix: () => ({ before: unknown('m') }),
  steps({ quad, order, signs, at }, correct): Step[] {
    const u = quadVector(quad, order, signs);
    const others = u.filter((_, i) => i !== at);
    const K = others.reduce((sum, x) => sum + x * x, 0);
    const cos = quadCos(quad, order, signs, at);
    const [p, q] = [Math.abs(cos.n), cos.d];
    const m2 = R(p * p * K, q * q - p * p);
    const a = ANGLE_NAMES[at];
    const squares = others.map((x) => `${factor(R(x))}^2`).join(' + ');
    return [
      {
        labelKey: 'h_dircos_def',
        params: { axis: AXIS_NAMES[at] },
        latex: `\\cos${a} = \\frac{m}{|${U}|} = \\frac{m}{\\sqrt{m^2 + ${squares}}} = \\frac{m}{\\sqrt{m^2 + ${K}}}`,
      },
      { labelKey: 'h_dircos_equation', latex: `\\frac{m}{\\sqrt{m^2 + ${K}}} = ${num(cos)}` },
      {
        labelKey: 'h_square_both',
        latex: `\\frac{m^2}{m^2 + ${K}} = \\frac{${p * p}}{${q * q}} \\;\\Rightarrow\\; ${q * q}m^2 = ${p * p}\\left(m^2 + ${K}\\right) \\;\\Rightarrow\\; ${q * q - p * p}m^2 = ${p * p * K} \\;\\Rightarrow\\; m^2 = ${num(m2)} \\;\\Rightarrow\\; m = \\pm ${Math.abs(u[at])}`,
      },
      { labelKey: 'h_dircos_sign', latex: `m = ${u[at]}`, value: correct },
    ];
  },
});

// ── Row 15: perpendicular vectors ──────────────────────────────────────────────────────────────

/** w holds c at slot `at`, and w ⊥ u, w ⊥ v. Null when no such w exists. */
function perpTwoW(u: readonly number[], v: readonly number[], at: number, c: number): Vec | null {
  const n = cross(vec(u), vec(v));
  if (n[at].isZero()) return null;
  return n.map((part) => part.mul(R(c)).div(n[at]));
}
const freeSlots = (at: number): number[] => [0, 1, 2].filter((k) => k !== at);

export const perpTwo = hard({
  skill: 'v_perp',
  sample: (rng) => ({
    u: three(() => rng.int(-3, 3)),
    v: three(() => rng.int(-3, 3)),
    at: rng.int(0, 2),
    c: rng.int(1, 2),
  }),
  check({ u, v, at, c }) {
    const w = perpTwoW(u, v, at, c);
    if (!w) return 'w can hold c';
    if (w.some((part) => !part.isInteger() || part.isZero()) || !fits(w, 9)) return 'whole x and y';
    const [i, j] = freeSlots(at);
    // Both equations need x or y, so neither is read off at once.
    return [u, v].some((a) => a[i] === 0 || a[j] === 0) ? 'two full equations' : null;
  },
  solve({ u, v, at, c }) {
    const w = perpTwoW(u, v, at, c) ?? vec([0, 0, 0]);
    return asVector(w.filter((_, k) => k !== at));
  },
  exact({ u, v, at, c }, correct) {
    if (correct.kind !== 'vector') return 'x and y';
    const [x, y] = correct.value.map((part) => part.toRational());
    const [i] = freeSlots(at);
    const w = [0, 1, 2].map((k) => (k === at ? R(c) : k === i ? x : y));
    return dot(w, vec(u)).isZero() && dot(w, vec(v)).isZero() ? null : 'w is not perpendicular';
  },
  numbers: ({ u, v, c }) => [...vec(u), ...vec(v), R(c)],
  products: ({ u, v, at, c }) => {
    const w = perpTwoW(u, v, at, c) ?? vec([0, 0, 0]);
    return [...u, ...v].map((x, k) => S(w[k % 3].mul(R(x))));
  },
  latex: ({ u, v, at, c }) => {
    const [i] = freeSlots(at);
    const parts = [0, 1, 2].map((k) => (k === at ? c : k === i ? 'x' : 'y'));
    return { u: ijk(vec(u)), v: ijk(vec(v)), w: ijkTerms(parts) };
  },
  steps({ u, v, at, c }, correct): Step[] {
    const [i, j] = freeSlots(at);
    const linear = (a: readonly number[]): string => {
      const constant = a[at] * c;
      const head = `${coeff(a[i])}x ${plus(a[j], 'y')}`;
      return constant === 0 ? head : `${head} ${plus(constant)}`;
    };
    const solved = solveTwo([u[i], u[j], -c * u[at]], [v[i], v[j], -c * v[at]]);
    return [
      {
        labelKey: 'h_perp_two_eqs',
        latex: `\\mathbf{w} \\cdot ${U} = ${linear(u)} = 0,\\; \\mathbf{w} \\cdot ${V} = ${linear(v)} = 0`,
      },
      { labelKey: 'h_solve_xy', latex: `${solved.system} \\;\\Rightarrow\\; ${solved.eliminate}` },
      { labelKey: 'h_eq_back', latex: solved.back },
      {
        labelKey: 'h_answer',
        latex: `x = ${num(solved.x)},\\; y = ${num(solved.y)}`,
        value: correct,
      },
    ];
  },
});

const COMBO_R = [-2, -1, 1, 2] as const;

/** t with (u + tv) ⊥ (u + rv), or null. */
function comboT(u: readonly number[], v: readonly number[], r: number): Rational | null {
  const [A, D, B] = [normSq(vec(u)), dot(vec(u), vec(v)), normSq(vec(v))];
  const bottom = D.add(B.mul(R(r)));
  if (bottom.isZero()) return null;
  return A.add(D.mul(R(r)))
    .neg()
    .div(bottom);
}

export const perpComboT = hard({
  skill: 'v_perp',
  sample: (rng) => ({
    u: three(() => rng.int(-3, 3)),
    v: three(() => rng.int(-3, 3)),
    r: rng.pick(COMBO_R),
  }),
  check({ u, v, r }) {
    if (isZeroVec(cross(vec(u), vec(v)))) return 'u ∦ v';
    if (dot(vec(u), vec(v)).isZero()) return 'u · v is in the working';
    const t = comboT(u, v, r);
    return !t || t.isZero() || t.d > 6 ? 'a tidy t' : null;
  },
  solve: ({ u, v, r }) => asScalar(comboT(u, v, r) ?? R(0)),
  exact({ u, v, r }, correct) {
    if (correct.kind !== 'scalar') return 't is a number';
    const t = correct.value;
    const x = vec(u).map((part, i) => part.add(t.mul(R(v[i]))));
    const y = vec(u).map((part, i) => part.add(R(r * v[i])));
    return dot(x, y).isZero() ? null : 'not perpendicular';
  },
  numbers: ({ u, v, r }) => [...vec(u), ...vec(v), R(r)],
  products: ({ u, v }) => [...u.map((x, i) => S(x * v[i])), ...u.map((x) => S(x * x))],
  latex: ({ u, v, r }) => ({ u: ijk(vec(u)), v: ijk(vec(v)), y: `${U} ${plus(r, V)}` }),
  affix: () => ({ before: unknown('t') }),
  steps({ u, v, r }, correct): Step[] {
    const [A, D, B] = [normSq(vec(u)), dot(vec(u), vec(v)), normSq(vec(v))];
    const uv = `(${U} \\cdot ${V})`;
    const bottom = D.add(B.mul(R(r)));
    const top = A.add(D.mul(R(r))).neg();
    return [
      {
        labelKey: 'h_three_values',
        latex: `|${U}|^2 = ${squaresChain(vec(u))},\\; ${U} \\cdot ${V} = ${dotChain(vec(u), vec(v))},\\; |${V}|^2 = ${squaresChain(vec(v))}`,
      },
      {
        labelKey: 'h_perp_zero',
        latex: `(${U} + t${V}) \\cdot (${U} ${plus(r, V)}) = |${U}|^2 ${plus(r, uv)} + t${uv} ${plus(r, `t|${V}|^2`)} = 0`,
      },
      {
        labelKey: 'h_substitute',
        latex: `${num(A)} ${then(r, num(D))} + t\\left(${num(D)} ${then(r, num(B))}\\right) = 0 \\;\\Rightarrow\\; ${num(bottom)}t = ${num(top)} \\;\\Rightarrow\\; t = ${num(top.div(bottom))}`,
        value: correct,
      },
    ];
  },
});

/** u = mi + aj + bk and v = (m + e)i + cj + (m + d)k: u · v = m² + (e + b)m + (ac + bd). */
const perpQuadRoots = (a: number, b: number, c: number, d: number, e: number) =>
  rationalRoots(R(1), R(e + b), R(a * c + b * d));
const shifted = (e: number): string => (e === 0 ? 'm' : `m ${plus(e)}`);
const positiveRoot = (roots: readonly Rational[] | null): Rational =>
  (roots ?? []).find((x) => x.sign() > 0) ?? R(0);

export const perpQuadratic = hard({
  skill: 'v_perp',
  sample: (rng) => ({
    a: rng.int(-4, 4),
    b: rng.int(-4, 4),
    c: rng.int(-4, 4),
    d: rng.int(-4, 4),
    e: rng.int(-4, 4),
  }),
  check({ a, b, c, d, e }) {
    if (a === 0 || b === 0 || c === 0) return 'every part is there';
    const roots = perpQuadRoots(a, b, c, d, e);
    if (!roots || roots.length !== 2 || roots.some((x) => !x.isInteger() || x.isZero())) {
      return 'two whole roots';
    }
    return roots.filter((x) => x.sign() > 0).length === 1 ? null : 'one positive root';
  },
  solve: ({ a, b, c, d, e }) => asScalar(positiveRoot(perpQuadRoots(a, b, c, d, e))),
  exact({ a, b, c, d, e }, correct) {
    if (correct.kind !== 'scalar') return 'm is a number';
    const m = correct.value;
    if (m.sign() <= 0) return 'm is positive';
    const u = [m, R(a), R(b)];
    const v = [m.add(R(e)), R(c), m.add(R(d))];
    return dot(u, v).isZero() ? null : 'not perpendicular';
  },
  numbers: ({ a, b, c, d, e }) => [a, b, c, d, e].map((n) => R(n)),
  products: ({ a, b, c, d }) => [S(a * c), S(b * d)],
  latex: ({ a, b, c, d, e }) => ({
    u: ijkTerms(['m', a, b]),
    v: ijkTerms([shifted(e), c, shifted(d)]),
  }),
  affix: () => ({ before: unknown('m') }),
  steps({ a, b, c, d, e }, correct): Step[] {
    const roots = perpQuadRoots(a, b, c, d, e) ?? [];
    const raw = [
      'm^2',
      e === 0 ? '' : plus(e, 'm'),
      plus(a * c),
      plus(b, 'm'),
      d === 0 ? '' : plus(b * d),
    ]
      .filter(Boolean)
      .join(' ');
    return [
      {
        labelKey: 'h_perp_zero',
        latex: `${U} \\cdot ${V} = m\\left(${shifted(e)}\\right) ${then(a, c)} ${plus(b, `\\left(${shifted(d)}\\right)`)} = 0`,
      },
      {
        labelKey: 'h_expand_quad',
        latex: `${raw} = 0 \\;\\Rightarrow\\; ${quadraticLatex(R(1), R(e + b), R(a * c + b * d), 'm')} = 0`,
      },
      {
        labelKey: 'h_quadratic',
        latex: `${factoredLatex(R(1), roots, 'm')} \\;\\Rightarrow\\; m = ${roots.map(num).join(',\\; ')}`,
      },
      {
        labelKey: 'h_pick_positive',
        params: { x: 'm' },
        latex: `m = ${num(positiveRoot(roots))}`,
        value: correct,
      },
    ];
  },
});

// ── Row 16: projections and the foot of a perpendicular ────────────────────────────────────────

/** v = ku + b with b ⊥ u. */
function resolve(u: readonly number[], v: readonly number[]) {
  const k = dot(vec(u), vec(v)).div(normSq(vec(u)));
  const along = vec(u).map((part) => part.mul(k));
  return { k, along, across: vec(v).map((part, i) => part.sub(along[i])) };
}

export const resolvePerp = hard({
  skill: 'v_projection',
  sample: (rng) => ({ u: three(() => rng.int(-3, 3)), v: three(() => rng.int(-4, 4)) }),
  check({ u, v }) {
    if (isZeroVec(vec(u)) || isZeroVec(cross(vec(u), vec(v)))) return 'v ∦ u';
    if (dot(vec(u), vec(v)).isZero()) return 'v has a part along u';
    const { k, across } = resolve(u, v);
    return k.d > 12 || !fits(across, 9) ? 'a tidy answer' : null;
  },
  solve: ({ u, v }) => asVector(resolve(u, v).across),
  exact({ u, v }, correct) {
    if (correct.kind !== 'vector') return 'b is a vector';
    const b = correct.value.map((part) => part.toRational());
    if (!dot(b, vec(u)).isZero()) return 'b is not perpendicular to u';
    return isZeroVec(cross(sub(vec(v), b), vec(u))) ? null : 'v − b is not along u';
  },
  numbers: ({ u, v }) => [...vec(u), ...vec(v)],
  products: ({ u, v }) => [...u.map((x, i) => S(x * v[i])), ...u.map((x) => S(x * x))],
  latex: ({ u, v }) => ({ u: ijk(vec(u)), v: ijk(vec(v)) }),
  steps({ u, v }, correct): Step[] {
    const { k, along, across } = resolve(u, v);
    const [a, b] = [bold('a'), bold('b')];
    return [
      {
        labelKey: 'h_resolve_setup',
        latex: `${a} = k${U},\\; ${b} = ${V} - k${U},\\; (${V} - k${U}) \\cdot ${U} = 0 \\;\\Rightarrow\\; k = \\frac{${U} \\cdot ${V}}{|${U}|^2}`,
      },
      {
        labelKey: 'h_dot',
        params: { a: 'u', b: 'v' },
        latex: `${U} \\cdot ${V} = ${dotChain(vec(u), vec(v))}`,
        visual: { kind: 'dot', a: vec(u), b: vec(v), names: ['u', 'v'] },
      },
      {
        labelKey: 'h_norm_sq',
        params: { a: 'u' },
        latex: `|${U}|^2 = ${squaresChain(vec(u))}`,
        visual: { kind: 'norm', v: vec(u), name: 'u' },
      },
      {
        labelKey: 'h_proj_vector',
        latex: `k = \\frac{${num(dot(vec(u), vec(v)))}}{${num(normSq(vec(u)))}} = ${num(k)},\\; ${a} = ${scaleChain(k, vec(u))}`,
      },
      {
        labelKey: 'h_perp_part',
        latex: `${b} = ${V} - ${a} = ${subChain(vec(v), along)} = ${ijk(across)}`,
        value: correct,
      },
    ];
  },
});

/** The foot F of the perpendicular from P to the line A + tv. */
function footOf(A: readonly number[], d: readonly number[], P: readonly number[]) {
  const AP = sub(vec(P), vec(A));
  const apd = dot(AP, vec(d));
  const dd = normSq(vec(d));
  const t = apd.div(dd);
  const td = vec(d).map((part) => part.mul(t));
  const F = vec(A).map((part, i) => part.add(td[i]));
  return { AP, apd, dd, t, td, F, PF: sub(F, vec(P)) };
}

/** The steps that find the foot F, shared by the distance and the reflection. */
function footSteps(A: readonly number[], d: readonly number[], P: readonly number[]): Step[] {
  const { AP, apd, dd, t, td } = footOf(A, d, P);
  const AParrow = arrow('A', 'P');
  return [
    {
      labelKey: 'h_foot_setup',
      latex: `F = A + t${V},\\; ${AParrow} = ${subChain(vec(P), vec(A))}`,
    },
    {
      labelKey: 'h_foot_t',
      latex: `${AParrow} \\cdot ${V} = ${dotChain(AP, vec(d))},\\; |${V}|^2 = ${squaresChain(vec(d))},\\; t = \\frac{${num(apd)}}{${num(dd)}} = ${num(t)}`,
    },
    {
      labelKey: 'h_foot_point',
      latex: `t${V} = ${scaleChain(t, vec(d))},\\; F = ${addChain(vec(A), td)}`,
    },
  ];
}

const lineData = (rng: { int: (min: number, max: number) => number }) => ({
  A: three(() => rng.int(-3, 3)),
  d: three(() => rng.int(-2, 2)),
  P: three(() => rng.int(-4, 4)),
});

/** Shared rules for a line and a point off it. */
function lineCheck(A: readonly number[], d: readonly number[], P: readonly number[], den: number) {
  if (d.filter((part) => part !== 0).length < 2) return 'the line is not along an axis';
  const { t, F, PF } = footOf(A, d, P);
  if (isZeroVec(PF)) return 'P is off the line';
  if (t.isZero() || t.d > den) return 'a tidy t';
  return fits(F, 9) ? null : 'F stays near';
}

export const distanceToLine = hard({
  skill: 'v_projection',
  sample: lineData,
  check({ A, d, P }) {
    const shape = lineCheck(A, d, P, 3);
    if (shape) return shape;
    const size = Surd.sqrt(normSq(footOf(A, d, P).PF));
    return size.coeff.d > 12 || size.radicand > 200 ? 'a tidy distance' : null;
  },
  solve: ({ A, d, P }) => asSurd(Surd.sqrt(normSq(footOf(A, d, P).PF))),
  exact({ A, d, P }, correct) {
    if (correct.kind !== 'surd') return 'a length';
    // |AP × v|² ÷ |v|² is the distance squared, with no foot at all.
    const AP = sub(vec(P), vec(A));
    const area = normSq(cross(AP, vec(d)));
    return correct.value.square().equals(area.div(normSq(vec(d)))) ? null : 'the distance is wrong';
  },
  numbers: ({ A, d, P }) => [...vec(A), ...vec(d), ...vec(P)],
  products: ({ A, d, P }) => sub(vec(P), vec(A)).map((part, i) => S(part.mul(R(d[i])))),
  latex: ({ A, d, P }) => ({ a: point('A', vec(A)), v: ijk(vec(d)), p: point('P', vec(P)) }),
  steps({ A, d, P }, correct): Step[] {
    const { F, PF } = footOf(A, d, P);
    const PFarrow = arrow('P', 'F');
    return [
      ...footSteps(A, d, P),
      { labelKey: 'h_points', params: { a: 'PF' }, latex: `${PFarrow} = ${subChain(F, vec(P))}` },
      {
        labelKey: 'h_norm',
        params: { a: 'PF' },
        latex: normChain(PFarrow, PF),
        value: correct,
        visual: { kind: 'norm', v: PF, name: 'PF' },
      },
    ];
  },
});

const reflected = (A: readonly number[], d: readonly number[], P: readonly number[]): Vec =>
  footOf(A, d, P).F.map((part, i) => part.mul(R(2)).sub(R(P[i])));

export const reflectInLine = hard({
  skill: 'v_projection',
  sample: lineData,
  check({ A, d, P }) {
    const shape = lineCheck(A, d, P, 2);
    if (shape) return shape;
    const Q = reflected(A, d, P);
    return Q.every((part) => part.isInteger()) && fits(Q, 12) ? null : 'a whole image';
  },
  solve: ({ A, d, P }) => asVector(reflected(A, d, P)),
  exact({ A, d, P }, correct) {
    if (correct.kind !== 'vector') return 'a point';
    const Q = correct.value.map((part) => part.toRational());
    // PQ ⊥ the line, and the midpoint of PQ is on the line.
    if (!dot(sub(Q, vec(P)), vec(d)).isZero()) return 'PQ is not perpendicular';
    const M = Q.map((part, i) => part.add(R(P[i])).div(R(2)));
    return isZeroVec(cross(sub(M, vec(A)), vec(d))) ? null : 'the midpoint is off the line';
  },
  numbers: ({ A, d, P }) => [...vec(A), ...vec(d), ...vec(P)],
  products: ({ A, d, P }) => sub(vec(P), vec(A)).map((part, i) => S(part.mul(R(d[i])))),
  latex: ({ A, d, P }) => ({ a: point('A', vec(A)), v: ijk(vec(d)), p: point('P', vec(P)) }),
  steps({ A, d, P }, correct): Step[] {
    const { F } = footOf(A, d, P);
    const Q = reflected(A, d, P);
    const written = F.map((part, i) => `2\\left(${num(part)}\\right) - ${factor(R(P[i]))}`);
    return [
      ...footSteps(A, d, P),
      {
        labelKey: 'h_reflect',
        latex: `P' = 2F - P = \\left(${written.join(', ')}\\right) = ${tupleOf(Q)}`,
        value: correct,
      },
    ];
  },
});
