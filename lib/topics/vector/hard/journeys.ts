import { thVector } from '@/lib/content/th.vector';
import { thVectorHard } from '@/lib/content/th.vector.hard';
import { Rational } from '@/lib/core/rational';
import { Surd } from '@/lib/core/surd';
import { bearingText, insideOf, turnOf, walkBearing } from '../bearing';
import { num, surd } from '../latex';
import { angleOfCos, cosOf } from '../ops';
import { asScalar } from '../school/form';
import { R, S } from './kit';
import { hard } from './spec';

// Row 1 of sets 2–4: forces at an angle, a boat across a current, and the way back from a walk.

const THETAS = [60, 120] as const;

/** |F₁ + F₂|² = p² + q² + 2pq cos θ. */
const resultantSq = (p: number, q: number, theta: number): Rational =>
  R(p * p + q * q).add(
    cosOf(theta as 60)
      .toRational()
      .mul(R(2 * p * q)),
  );

export const forceAngle = hard({
  skill: 'v_bearing',
  sample: (rng) => {
    const p = rng.int(2, 7);
    return { p, q: rng.pick([2, 3, 4, 5, 6, 7].filter((q) => q !== p)), theta: rng.pick(THETAS) };
  },
  solve: ({ theta }) => asScalar(R(theta)),
  exact({ p, q, theta }) {
    const cos = resultantSq(p, q, theta)
      .sub(R(p * p + q * q))
      .div(R(2 * p * q));
    return angleOfCos(Surd.rational(cos)) === theta ? null : 'cos θ does not give θ back';
  },
  numbers: ({ p, q }) => [R(p), R(q)],
  products: ({ p, q }) => [S(p * p), S(q * q), S(p * q)],
  between: ({ p, q, theta }) => {
    const sq = resultantSq(p, q, theta);
    return [S(sq), S(sq.sub(R(p * p + q * q)))];
  },
  degrees: true,
  params: ({ p, q }) => ({ p: String(p), q: String(q) }),
  latex: ({ p, q, theta }) => ({ r: surd(Surd.sqrt(resultantSq(p, q, theta))) }),
  steps({ p, q, theta }, correct) {
    const sq = resultantSq(p, q, theta);
    const both = R(p * p + q * q);
    const diff = sq.sub(both);
    return [
      {
        labelKey: 'h_force_rule',
        latex:
          '|F_1 + F_2|^2 = |F_1|^2 + 2F_1 \\cdot F_2 + |F_2|^2 = |F_1|^2 + |F_2|^2 + 2|F_1||F_2|\\cos\\theta',
      },
      {
        labelKey: 'h_force_put',
        latex: `\\left(${surd(Surd.sqrt(sq))}\\right)^2 = ${p}^2 + ${q}^2 + 2(${p})(${q})\\cos\\theta \\;\\Rightarrow\\; ${num(sq)} = ${p * p} + ${q * q} + ${2 * p * q}\\cos\\theta`,
      },
      {
        labelKey: 'h_force_cos',
        latex: `${2 * p * q}\\cos\\theta = ${num(sq)} - ${num(both)} = ${num(diff)},\\; \\cos\\theta = \\frac{${num(diff)}}{${2 * p * q}} = ${num(diff.div(R(2 * p * q)))}`,
      },
      { labelKey: 'h_cos_angle', latex: `\\theta = ${theta}^\\circ`, value: correct },
    ];
  },
  affix: () => ({ before: thVector.answer.angle, after: thVector.answer.degrees }),
});

/** Speeds in still water, of the current and across, that make a right triangle. */
const BOATS = [
  [5, 3, 4],
  [5, 4, 3],
  [10, 6, 8],
  [10, 8, 6],
  [13, 5, 12],
  [13, 12, 5],
  [15, 9, 12],
  [15, 12, 9],
] as const;

const minutes = (w: number, s: number): Rational => R(60 * w, s);

// Speeds and widths of a river have their own sizes, as a journey's legs do (school/journey.ts), so
// they are bounded here and not counted against the component limit.
export const riverCross = hard({
  skill: 'v_bearing',
  sample: (rng) => {
    const [b, c, s] = rng.pick(BOATS);
    return { b, c, s, w: rng.int(1, 3) };
  },
  check: ({ w, s }) => (minutes(w, s).isInteger() ? null : 'the time is a whole number of minutes'),
  solve: ({ w, s }) => asScalar(minutes(w, s)),
  exact({ b, c, s, w }, correct) {
    if (c * c + s * s !== b * b) return 'the boat is not as fast as it says';
    if (correct.kind !== 'scalar') return 'the time is a number';
    // Across at s for t hours covers the width.
    return correct.value.div(R(60)).mul(R(s)).equals(R(w)) ? null : 'the boat does not get across';
  },
  numbers: ({ w }) => [R(w)],
  params: ({ b, c, w }) => ({ b: String(b), c: String(c), w: String(w) }),
  steps({ b, c, s, w }, correct) {
    return [
      { labelKey: 'h_river_axes', latex: `v = v_b + v_w,\\; v_w = ${c}\\mathbf{i}` },
      {
        labelKey: 'h_river_aim',
        latex: `v_b = -${c}\\mathbf{i} + s\\mathbf{j} \\;\\Rightarrow\\; v = \\left(-${c}\\mathbf{i} + s\\mathbf{j}\\right) + ${c}\\mathbf{i} = s\\mathbf{j}`,
      },
      {
        labelKey: 'h_river_speed',
        params: { b: String(b) },
        latex: `|v_b|^2 = (-${c})^2 + s^2 = ${b}^2,\\; s^2 = ${b * b} - ${c * c} = ${s * s},\\; s = ${s}`,
      },
      {
        labelKey: 'h_river_time',
        latex: `t = \\frac{${w}}{${s}} \\times 60 = ${num(minutes(w, s))}`,
        value: correct,
      },
    ];
  },
  affix: () => ({ after: thVectorHard.answer.minutes }),
});

const TURNS = [60, 90, 120] as const;

/** The way back: 180° from the way there. */
const back = (out: number): number => (out < 180 ? out + 180 : out - 180);

const walkOf = ({ a, b1, b2 }: { a: number; b1: number; b2: number }) => ({ a, b: a, b1, b2 });

export const returnBearing = hard({
  skill: 'v_bearing',
  sample: (rng) => {
    const b1 = 15 * rng.int(0, 23);
    const turn = rng.pick(TURNS);
    return { a: rng.int(2, 9), b1, b2: b1 + (rng.chance(1, 2) ? turn : -turn) };
  },
  check: ({ b1, b2 }) =>
    b2 >= 0 && b2 <= 359 && b1 !== 0 ? null : 'the headings do not cross north',
  solve(g) {
    const out = walkBearing(walkOf(g));
    if (out === null) throw new Error('return_bearing: no standard bearing');
    return asScalar(R(back(out)));
  },
  exact(g, correct) {
    // Isosceles: the angle at A is half of what the turn leaves; the law of cosines must agree.
    const alpha = (180 - insideOf(g)) / 2;
    const out = g.b1 + Math.sign(g.b2 - g.b1) * alpha;
    if (walkBearing(walkOf(g)) !== out) return 'the isosceles triangle disagrees with the cosines';
    return correct.kind === 'scalar' && correct.value.equals(R(back(out)))
      ? null
      : 'wrong way back';
  },
  numbers: ({ a }) => [R(a)],
  degrees: true,
  params: ({ a, b1, b2 }) => ({ a: String(a), b1: bearingText(b1), b2: bearingText(b2) }),
  steps(g, correct) {
    const { b1, b2 } = g;
    const turn = turnOf(g);
    const inside = insideOf(g);
    const alpha = (180 - inside) / 2;
    const out = b1 + Math.sign(b2 - b1) * alpha;
    const [high, low] = b2 > b1 ? [b2, b1] : [b1, b2];
    return [
      { labelKey: 'bearing_turn', latex: `${high}^\\circ - ${low}^\\circ = ${turn}^\\circ` },
      { labelKey: 'bearing_inside', latex: `C = 180^\\circ - ${turn}^\\circ = ${inside}^\\circ` },
      {
        labelKey: 'h_bearing_isosceles',
        latex: `\\alpha = \\frac{180^\\circ - ${inside}^\\circ}{2} = ${alpha}^\\circ`,
      },
      {
        labelKey: 'h_bearing_out',
        latex: `${bearingText(b1)}^\\circ ${b2 > b1 ? '+' : '-'} ${alpha}^\\circ = ${bearingText(out)}^\\circ`,
      },
      {
        labelKey: 'h_bearing_back',
        latex: `${bearingText(out)}^\\circ ${out < 180 ? '+' : '-'} 180^\\circ = ${bearingText(back(out))}^\\circ`,
        value: correct,
      },
    ];
  },
  affix: () => ({ before: thVector.answer.bearing, after: thVector.answer.degrees }),
});
