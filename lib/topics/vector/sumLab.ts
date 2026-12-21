import { createRng, exampleSeed } from '@/lib/core/prng';
import { vec, add, sub, type Vec } from './ops';
export type Point = [number, number];
export type Arrows = { u: Point; v: Point };
const point = (v: Vec): Point => [v[0].n, v[1].n];
export function startSum(seed: number): Arrows {
  const rng = createRng(exampleSeed(seed + ':sum', 0));
  // Different quadrants keep both directions visible in the opening view.
  return { u: [rng.int(2, 3), rng.int(-2, -1)], v: [rng.int(1, 2), rng.int(1, 2)] };
}
export const sumOf = ({ u, v }: Arrows) => point(add(vec(...u), vec(...v)));
export function moveTip(arrows: Arrows, name: keyof Arrows, tip: Point): Arrows {
  const [x, y] = name === 'u' ? tip : point(sub(vec(...tip), vec(...arrows.u)));
  const value: Point = [Math.max(-3, Math.min(x, 3)), Math.max(-2, Math.min(y, 2))];
  // A zero-length arrow would hide its handle behind the other endpoint.
  return x === 0 && y === 0 ? arrows : { ...arrows, [name]: value };
}
