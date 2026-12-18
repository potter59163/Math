import { Rational } from '@/lib/core/rational';
import { Surd } from '@/lib/core/surd';
import { angleOfCos, cosOf, isStandardAngle } from './ops';
import type { Angle, Compass, DataOf } from './types';

// Journeys by compass and by three-figure bearing (docs/VECTORS.md §10.1). A bearing is measured
// clockwise from north, so the angle between two headings is the difference of their bearings, and the
// triangle of the two legs and the resultant has the angle 180° − that difference where the path turns.

type Walk = DataOf<'bearing_walk'>;

/** The angles between two headings an item uses: the ones whose cosine is rational. */
export const TURNS = [60, 90, 120] as const;

const AXIS: Record<Compass, 'ns' | 'ew'> = { N: 'ns', S: 'ns', E: 'ew', W: 'ew' };

export const perpendicular = (first: Compass, second: Compass): boolean =>
  AXIS[first] !== AXIS[second];

/** a² + b², the square of the resultant of two legs at right angles. */
export function perpSq({ first, second }: DataOf<'resultant_perp'>): Rational {
  return Rational.of(first.size * first.size + second.size * second.size);
}

/** The angle between the two headings. Items never cross north, so it is the plain difference. */
export function turnOf({ b1, b2 }: Pick<Walk, 'b1' | 'b2'>): number {
  return Math.abs(b2 - b1);
}

/** The angle of the triangle where the path turns. */
export function insideOf(walk: Pick<Walk, 'b1' | 'b2'>): number {
  return 180 - turnOf(walk);
}

/** cos of an angle whose cosine is rational (60°, 90°, 120°). */
export function rationalCos(angle: number): Rational {
  if (!isStandardAngle(angle)) throw new Error(`bearing: ${angle}° is not a standard angle`);
  const cos = cosOf(angle);
  if (!cos.isRational()) throw new Error(`bearing: cos ${angle}° is not rational`);
  return cos.toRational();
}

/** d² by the law of cosines on the inside angle: a² + b² − 2ab·cos(180° − turn). */
export function walkSq(walk: Pick<Walk, 'a' | 'b' | 'b1' | 'b2'>): Rational {
  const { a, b } = walk;
  return Rational.of(a * a + b * b).sub(Rational.of(2 * a * b).mul(rationalCos(insideOf(walk))));
}

export function walkDistance(walk: Pick<Walk, 'a' | 'b' | 'b1' | 'b2'>): Surd {
  return Surd.sqrt(walkSq(walk));
}

/** cos of the angle at the start, between the first leg and the resultant: (a² + d² − b²) / 2ad. */
export function offsetCos(walk: Pick<Walk, 'a' | 'b' | 'b1' | 'b2'>): Surd {
  const { a, b } = walk;
  const top = Rational.of(a * a - b * b).add(walkSq(walk));
  return Surd.rational(top).div(walkDistance(walk).mul(2 * a));
}

/** That angle, when it is a standard one. Compares exact Surds, never an arccos. */
export function walkOffset(walk: Pick<Walk, 'a' | 'b' | 'b1' | 'b2'>): Angle | null {
  return angleOfCos(offsetCos(walk));
}

/** The bearing of the end from the start: the first bearing, turned by the offset towards the second. */
export function walkBearing(walk: Pick<Walk, 'a' | 'b' | 'b1' | 'b2'>): number | null {
  const offset = walkOffset(walk);
  return offset === null ? null : walk.b1 + Math.sign(walk.b2 - walk.b1) * offset;
}

/** 030, as a three-figure bearing is written. */
export function bearingText(bearing: number): string {
  return String(bearing).padStart(3, '0');
}
