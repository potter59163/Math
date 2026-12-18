import { thVector } from '@/lib/content/th.vector';
import { Rational } from '@/lib/core/rational';
import { Surd } from '@/lib/core/surd';
import {
  bearingText,
  insideOf,
  offsetCos,
  perpendicular,
  perpSq,
  TURNS,
  turnOf,
  walkBearing,
  walkDistance,
  walkOffset,
  walkSq,
} from '../bearing';
import { degrees, num, surd } from '../latex';
import { cosOf, isStandardAngle, sinOf } from '../ops';
import type { Step } from '../worked';
import { isWhole, rootLatex, type FormSpec } from './form';

// v_bearing (docs/VECTORS.md §10.1): two legs at right angles along the compass, then two legs on
// three-figure bearings.

/**
 * Journeys have their own sizes: a short leg is a few kilometres, and a long one is in round kilometres
 * up to 60, as a school sheet writes it. Their squares pass the subproduct limit on purpose, so the
 * legs are bounded here instead.
 */
export const JOURNEY_LIMITS = { short: 7, long: 60, step: 5 } as const;

export const resultantPerp: FormSpec<'resultant_perp'> = {
  solve: (data) => ({ kind: 'surd', value: Surd.sqrt(perpSq(data)) }),

  shape(data, skill, level) {
    if (skill !== 'v_bearing' || level !== 1) return 'resultant_perp is v_bearing L1';
    if (!perpendicular(data.first.dir, data.second.dir)) return 'the legs are at right angles';
    const legs = [data.first.size, data.second.size];
    return legs.every((size) => isWhole(size, 1, JOURNEY_LIMITS.short))
      ? null
      : 'v_bearing L1 legs are 1–7';
  },

  products: ({ first, second }) =>
    [first.size, second.size].map((size) => Surd.rational(size * size)),

  steps(data, correct) {
    const [a, b] = [data.first.size, data.second.size];
    const sum = perpSq(data);
    // A walk ends a distance d away; a boat in a current has a speed v over the ground.
    const name = data.context === 'walk' ? 'd' : 'v';
    return [
      { labelKey: 'journey_right_angle', latex: `${name}^2 = ${a}^2 + ${b}^2 = ${num(sum)}` },
      {
        labelKey: 'journey_root',
        latex: `${name} = ${rootLatex(sum)}`,
        value: correct,
      },
    ];
  },

  affix: ({ context }) => ({
    after: context === 'walk' ? thVector.answer.km : thVector.answer.kmh,
  }),
};

export const bearingWalk: FormSpec<'bearing_walk'> = {
  solve(data) {
    if (data.ask === 'distance') return { kind: 'surd', value: walkDistance(data) };
    const bearing = walkBearing(data);
    if (bearing === null) throw new Error('solve: the bearing is not a whole standard one');
    return { kind: 'scalar', value: Rational.of(bearing) };
  },

  shape(data, skill, level) {
    if (skill !== 'v_bearing' || level === 1) return 'bearing_walk is v_bearing L2–L3';
    if (![data.b1, data.b2].every((b) => isWhole(b, 0, 359))) return 'a bearing is 000–359';
    if (!(TURNS as readonly number[]).includes(turnOf(data))) {
      return 'the headings are 60°, 90° or 120° apart';
    }
    const legs = [data.a, data.b];
    const { short, long, step } = JOURNEY_LIMITS;
    if (level === 2) {
      return data.ask === 'distance' && legs.every((leg) => isWhole(leg, 2, short))
        ? null
        : 'v_bearing L2 asks the distance of legs 2–7';
    }
    if (!legs.every((leg) => isWhole(leg, step, long) && leg % step === 0)) {
      return 'v_bearing L3 legs are round kilometres up to 60';
    }
    return data.ask === 'distance' || walkBearing(data) !== null
      ? null
      : 'the bearing of the end is not a whole standard one';
  },

  degrees: ({ ask }) => ask === 'bearing',

  exact(data) {
    // The triangle's law of cosines against the vectors' own |u + v|² = |u|² + |v|² + 2u·v.
    const { a, b } = data;
    const turn = turnOf(data);
    if (!isStandardAngle(turn)) return 'the turn is not a standard angle';
    const byVectors = Surd.rational(a * a + b * b).addSame(cosOf(turn).mul(2 * a * b));
    if (!byVectors?.equals(Surd.rational(walkSq(data)))) return 'd² is wrong';
    if (data.ask === 'distance') return null;
    // The bearing came from a cosine; the law of sines must agree: b sin C = d sin α.
    const offset = walkOffset(data);
    const inside = insideOf(data);
    if (offset === null || !isStandardAngle(inside)) return 'no standard bearing';
    const fromTurn = sinOf(inside).mul(b);
    const fromStart = walkDistance(data).mul(sinOf(offset));
    return fromTurn.equals(fromStart) ? null : 'the law of sines disagrees with the bearing';
  },

  /** The triangle of the journey: its angle, its third side, then the bearing of the end. */
  steps(data, correct) {
    const { a, b, b1, b2 } = data;
    const [turn, inside] = [turnOf(data), insideOf(data)];
    const [high, low] = b2 > b1 ? [b2, b1] : [b1, b2];
    const toDistance: Step[] = [
      {
        labelKey: 'bearing_turn',
        latex: `${degrees(high)} - ${degrees(low)} = ${degrees(turn)}`,
      },
      {
        labelKey: 'bearing_inside',
        latex: `C = 180^\\circ - ${degrees(turn)} = ${degrees(inside)}`,
      },
      {
        labelKey: 'bearing_cosine',
        latex: `d^2 = ${a}^2 + ${b}^2 - 2(${a})(${b})\\cos ${degrees(inside)} = ${num(walkSq(data))}`,
      },
      {
        labelKey: 'journey_root',
        latex: `d = ${rootLatex(walkSq(data))}`,
        ...(data.ask === 'distance' && { value: correct }),
      },
    ];
    if (data.ask === 'distance') return toDistance;
    const [offset, bearing] = [walkOffset(data), walkBearing(data)];
    if (offset === null || bearing === null) throw new Error('workedSteps: no standard bearing');
    return [
      ...toDistance,
      {
        labelKey: 'bearing_offset',
        latex: `\\cos\\alpha = \\frac{${a}^2 + d^2 - ${b}^2}{2(${a})d} = ${surd(offsetCos(data))},\\; \\alpha = ${degrees(offset)}`,
      },
      {
        labelKey: 'bearing_result',
        latex: `${degrees(b1)} ${b2 > b1 ? '+' : '-'} ${degrees(offset)} = ${bearingText(bearing)}^\\circ`,
        value: correct,
      },
    ];
  },

  affix: ({ ask }) =>
    ask === 'distance'
      ? { after: thVector.answer.km }
      : { before: thVector.answer.bearing, after: thVector.answer.degrees },
};
