import type { Rng } from '@/lib/core/prng';
import { expressed } from '../school/express';
import { BOX, HEXAGON, HEXAGON_RING, boxAnswer, hexagonAnswer } from '../school/shapes';
import { solve } from '../solve';
import type {
  CornerLabel,
  CornerPair,
  DataOf,
  Figure,
  FigurePoint,
  ItemBody,
  PointLabel,
  SkillGenerator,
} from '../types';
import { parallelogram, vertex, wrongForm } from './sample';

// A vector of a figure written as xu + yv (docs/VECTORS.md §10.2): the diagonals of a parallelogram
// or of a box (xu + yv + zw), then a triangle with two midpoints or a regular hexagon, then a triangle
// with a point cutting one side in a ratio.

type Express = DataOf<'express'>;
type Hexagon = DataOf<'express_hexagon'>;
type Box = DataOf<'express_box'>;
type Pair = [PointLabel, PointLabel];

/** Every ordered pair of two different points of a figure. */
const pairsOf = (figure: object): CornerPair[] => {
  const labels = Object.keys(figure) as CornerLabel[];
  return labels.flatMap((from) =>
    labels.filter((to) => to !== from).map((to): CornerPair => [from, to]),
  );
};

const same = (a: CornerPair, b: CornerPair): boolean => a[0] === b[0] && a[1] === b[1];

/** L1: u, v and w are the edges from A, and the vector asked for crosses a face or the box. */
function box(rng: Rng): Box {
  const [u, v, w] = rng.shuffle<CornerPair>([
    ['A', 'B'],
    ['A', 'D'],
    ['A', 'E'],
  ]);
  const diagonals = pairsOf(BOX).filter(
    (of) => boxAnswer({ u, v, w, of }).filter((part) => !part.isZero()).length >= 2,
  );
  return { form: 'express_box', u, v, w, of: rng.pick(diagonals) };
}

/** L2: u and v are two sides of the hexagon one after the other, either way round. */
function hexagon(rng: Rng): Hexagon {
  const start = rng.int(0, 5);
  const turn = rng.pick([1, -1]);
  const corner = (k: number): CornerLabel => HEXAGON_RING[(start + turn * k + 12) % 6];
  const u: CornerPair = [corner(0), corner(1)];
  const v: CornerPair = [corner(1), corner(2)];
  const asked = pairsOf(HEXAGON).filter(
    (of) =>
      !same(of, u) && !same(of, v) && hexagonAnswer({ u, v, of }).every((part) => !part.isZero()),
  );
  return { form: 'express_hexagon', u, v, of: rng.pick(asked) };
}

const CORNERS: PointLabel[] = ['A', 'B', 'C'];
const SIDES: Pair[] = [
  ['A', 'B'],
  ['B', 'C'],
  ['A', 'C'],
];

/** L1: u and v are the sides from one corner, and the vector asked for is a diagonal. */
function diagonal(rng: Rng): Express {
  const figure = parallelogram(rng);
  const corner = rng.int(0, 3);
  const origin = vertex(corner);
  const far = vertex(corner, 2);
  const [u, v] = rng.shuffle([vertex(corner, 1), vertex(corner, -1)]);
  const of = rng.pick<Pair>([
    [origin, far],
    [far, origin],
    [u, v],
    [v, u],
  ]);
  return { form: 'express', figure, origin, u, v, of };
}

/** A slanted triangle ABC whose coordinates are all multiples of `grid`. */
function triangle(rng: Rng, grid: number): FigurePoint[] {
  const base = rng.int(3, 5);
  const top: [number, number] = [rng.int(0, base), rng.int(2, 4)];
  const corners: [number, number][] = [[0, 0], [base, 0], top];
  const order = rng.shuffle([0, 1, 2]);
  return CORNERS.map((label, i) => {
    const [x, y] = corners[order[i]];
    return { label, at: [x * grid, y * grid] };
  });
}

const place = (points: FigurePoint[], label: PointLabel): [number, number] =>
  points.find((point) => point.label === label)!.at;

/** Every vector between two named points that needs both u and v, at least one end from `among`. */
function choices(data: Omit<Express, 'of'>, among: readonly PointLabel[]): Pair[] {
  const labels = data.figure.points.map((point) => point.label);
  return labels
    .flatMap((from) => labels.filter((to) => to !== from).map((to): Pair => [from, to]))
    .filter((of) => of.some((label) => among.includes(label)))
    .filter((of) => expressed({ ...data, of }).every((part) => !part.isZero()));
}

/** L2: M and N are the midpoints of two sides of triangle ABC. */
function midpoints(rng: Rng): Express {
  const points = triangle(rng, 2);
  const [first, second] = rng.shuffle(SIDES);
  const mid = (label: PointLabel, [p, q]: Pair): FigurePoint => {
    const [a, b] = [place(points, p), place(points, q)];
    return { label, at: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] };
  };
  const figure: Figure = {
    shape: 'triangle',
    outline: CORNERS,
    points: [...points, mid('M', first), mid('N', second)],
    midpoints: [
      { label: 'M', of: first },
      { label: 'N', of: second },
    ],
  };
  const [origin, u, v] = rng.shuffle(CORNERS);
  const base = { form: 'express', figure, origin, u, v } as const;
  return { ...base, of: rng.pick(choices(base, ['M', 'N'])) };
}

const RATIOS: [number, number][] = [
  [1, 2],
  [2, 1],
  [1, 3],
  [3, 1],
  [2, 3],
  [3, 2],
];

/** L3: D cuts the side opposite the corner that u and v leave. */
function cutSide(rng: Rng): Express {
  const [m, n] = rng.pick(RATIOS);
  const points = triangle(rng, m + n);
  const [origin, start, end] = rng.shuffle(CORNERS);
  const [a, b] = [place(points, start), place(points, end)];
  const D: FigurePoint = {
    label: 'D',
    at: [(n * a[0] + m * b[0]) / (m + n), (n * a[1] + m * b[1]) / (m + n)],
  };
  const [u, v] = rng.shuffle([start, end]);
  return {
    form: 'express',
    figure: { shape: 'triangle', outline: CORNERS, points: [...points, D], midpoints: [] },
    origin,
    u,
    v,
    of: rng.pick<Pair>([
      [origin, 'D'],
      ['D', origin],
    ]),
    cut: { point: 'D', side: [start, end], m, n },
  };
}

const name = ([from, to]: Pair | CornerPair): string => `${from}${to}`;

function shapeBody(data: Hexagon | Box): ItemBody {
  const prompt: ItemBody['prompt'] =
    data.form === 'express_box'
      ? {
          key: 'express_box',
          params: { u: name(data.u), v: name(data.v), w: name(data.w), of: name(data.of) },
        }
      : { key: 'express_hexagon', params: { u: name(data.u), v: name(data.v), of: name(data.of) } };
  const rows = data.form === 'express_box' ? 3 : 2;
  return { kind: 'vector', prompt, data, grid: { rows, cols: 1 }, correct: solve(data) };
}

export const express: SkillGenerator = {
  sample(rng, level) {
    // One item in three is on the hexagon or the box, as often as the sheets use them.
    if (level === 1) return rng.int(0, 2) === 0 ? box(rng) : diagonal(rng);
    if (level === 2) return rng.int(0, 2) === 0 ? hexagon(rng) : midpoints(rng);
    return cutSide(rng);
  },

  body(data): ItemBody {
    if (data.form === 'express_hexagon' || data.form === 'express_box') return shapeBody(data);
    if (data.form !== 'express') throw wrongForm('v_express', data.form);
    const { figure, origin, u, v, of, cut } = data;
    const sides = { u: name([origin, u]), v: name([origin, v]), of: name(of) };
    const prompt: ItemBody['prompt'] = cut
      ? {
          key: 'express_cut',
          params: {
            ...sides,
            side: name(cut.side),
            near: name([cut.side[0], cut.point]),
            far: name([cut.point, cut.side[1]]),
            m: String(cut.m),
            n: String(cut.n),
          },
        }
      : figure.midpoints.length > 0
        ? {
            key: 'express_midpoints',
            params: {
              ...sides,
              mSide: name(figure.midpoints[0].of),
              nSide: name(figure.midpoints[1]?.of ?? figure.midpoints[0].of),
            },
          }
        : { key: 'express_parallelogram', params: sides };
    return { kind: 'vector', prompt, data, grid: { rows: 2, cols: 1 }, correct: solve(data) };
  },
};
