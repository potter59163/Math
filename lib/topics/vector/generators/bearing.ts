import { thVector } from '@/lib/content/th.vector';
import type { Rng } from '@/lib/core/prng';
import { bearingText, perpendicular, TURNS } from '../bearing';
import { solve } from '../solve';
import type { Compass, DataOf, ItemBody, SkillGenerator, VectorData } from '../types';
import { range, wrongForm } from './sample';

// Journeys (docs/VECTORS.md §10.1): two legs at right angles along the compass, then two legs on
// three-figure bearings. Every answer is exact because the headings are 60°, 90° or 120° apart.

const COMPASS: readonly Compass[] = ['N', 'E', 'S', 'W'];

/** Kilometres a short journey takes per leg. */
const SHORT = range(2, 7);
/** Round kilometres, as a sheet writes a longer journey. */
const TENS = range(1, 6).map((n) => n * 10);
const FIVES = range(1, 6).map((n) => n * 5);

/** The bearings a journey may start on. */
const BEARINGS = [...range(1, 35).map((n) => n * 10), 45, 135, 225, 315];

type Walk = DataOf<'bearing_walk'>;

function rightAngle(rng: Rng): VectorData {
  const first = rng.pick(COMPASS);
  const second = rng.pick(COMPASS.filter((dir) => perpendicular(first, dir)));
  return {
    form: 'resultant_perp',
    context: rng.pick(['walk', 'boat'] as const),
    first: { dir: first, size: rng.int(1, 7) },
    second: { dir: second, size: rng.int(1, 7) },
  };
}

/** Two headings this far apart, to either side, that stay within 000°–359°. */
function headings(rng: Rng, turn: number): Pick<Walk, 'b1' | 'b2'> {
  const pairs = BEARINGS.flatMap((b1) =>
    [b1 + turn, b1 - turn].filter((b2) => b2 >= 0 && b2 < 360).map((b2) => ({ b1, b2 })),
  );
  return rng.pick(pairs);
}

function distance(rng: Rng, legs: readonly number[], turns: readonly number[]): Walk {
  return {
    form: 'bearing_walk',
    a: rng.pick(legs),
    b: rng.pick(legs),
    ...headings(rng, rng.pick(turns)),
    ask: 'distance',
  };
}

/**
 * The triangles whose angle at the start is a standard one, so the bearing of the end is a whole
 * number: equal legs, or one leg twice the other with 120° between the headings.
 */
const DIRECTION_FAMILIES: { turn: number; legs: (n: number) => [number, number] }[] = [
  { turn: 90, legs: (n) => [n, n] },
  { turn: 120, legs: (n) => [n, n] },
  { turn: 120, legs: (n) => [2 * n, n] },
  { turn: 120, legs: (n) => [n, 2 * n] },
  { turn: 60, legs: (n) => [n, n] },
];

function direction(rng: Rng): Walk {
  const { turn, legs } = rng.pick(DIRECTION_FAMILIES);
  const [a, b] = legs(rng.pick(FIVES));
  return { form: 'bearing_walk', a, b, ...headings(rng, turn), ask: 'bearing' };
}

/** V28 reads the angle between the headings as the one inside the triangle, which 90° hides. */
const SLANTED = TURNS.filter((turn) => turn !== 90);

export const bearing: SkillGenerator = {
  sample(rng, level, { target }) {
    if (level === 1) return rightAngle(rng);
    const turns = target === 'V28_BEARING_TURN_AS_INSIDE' ? SLANTED : TURNS;
    if (level === 2) return distance(rng, SHORT, turns);
    // The bearing of the end, which takes the distance on the way, as a school test asks for both
    // (Potter, 18 Dec 2026). A probe for a mistake in the distance asks for the distance alone.
    if (target === undefined || target === 'V29_BEARING_OFFSET_ONLY') return direction(rng);
    return distance(rng, TENS, turns);
  },

  body(data): ItemBody {
    switch (data.form) {
      case 'resultant_perp': {
        const { compass } = thVector;
        return {
          kind: 'surd',
          prompt: {
            key: data.context === 'walk' ? 'resultant_walk' : 'resultant_boat',
            params: {
              first: compass[data.first.dir],
              a: String(data.first.size),
              second: compass[data.second.dir],
              b: String(data.second.size),
            },
          },
          data,
          correct: solve(data),
        };
      }
      case 'bearing_walk': {
        const params = {
          a: String(data.a),
          b: String(data.b),
          b1: bearingText(data.b1),
          b2: bearingText(data.b2),
        };
        return data.ask === 'distance'
          ? {
              kind: 'surd',
              prompt: { key: 'bearing_distance', params },
              data,
              correct: solve(data),
            }
          : {
              kind: 'scalar',
              prompt: { key: 'bearing_direction', params },
              data,
              correct: solve(data),
            };
      }
      default:
        throw wrongForm('v_bearing', data.form);
    }
  },
};
