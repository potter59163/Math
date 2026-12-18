import { Rational } from '@/lib/core/rational';
import { arrow } from '../latex';
import { add, det2, equals, scale, sub, triple, vec } from '../ops';
import type { CornerLabel, CornerPair, DataOf, Vec, VectorAnswer } from '../types';
import type { Step } from '../worked';
import { bracketed } from './express';
import { allCells, asVector, linearLatex, type FormSpec } from './form';

// v_express on the two fixed figures of the school's sheets (docs/VECTORS.md §10.2): a regular hexagon,
// where u and v are two sides one after the other, and a box, where u, v and w are the three edges
// from one corner. Both figures sit on whole coordinates measured in steps of their own sides, so the
// answer is exact; the worked steps reach it from what the figure shows.

type Hexagon = DataOf<'express_hexagon'>;
type Box = DataOf<'express_box'>;

/** The hexagon's corners in drawing order, anticlockwise. */
export const HEXAGON_RING: readonly CornerLabel[] = ['A', 'B', 'C', 'D', 'E', 'F'];

/**
 * The regular hexagon in steps of AB and BC, which turn 60° from each other. Every corner and the
 * centre O is a whole number of steps from A: AO = BC, and the long diagonal AD is twice BC.
 */
export const HEXAGON: Partial<Record<CornerLabel, readonly [number, number]>> = {
  A: [0, 0],
  B: [1, 0],
  C: [1, 1],
  D: [0, 2],
  E: [-1, 2],
  F: [-1, 1],
  O: [0, 1],
};

/** The box in steps of its edges AB, AD and AE: ABCD at the bottom, EFGH above it. */
export const BOX: Partial<Record<CornerLabel, readonly [number, number, number]>> = {
  A: [0, 0, 0],
  B: [1, 0, 0],
  C: [1, 1, 0],
  D: [0, 1, 0],
  E: [0, 0, 1],
  F: [1, 0, 1],
  G: [1, 1, 1],
  H: [0, 1, 1],
};

function place<T extends readonly number[]>(
  figure: Partial<Record<CornerLabel, T>>,
  label: CornerLabel,
): Vec {
  const at = figure[label];
  if (!at) throw new Error(`express: the figure has no point ${label}`);
  return vec(...at);
}

const hexagonVector = ([from, to]: CornerPair): Vec =>
  sub(place(HEXAGON, to), place(HEXAGON, from));
const boxVector = ([from, to]: CornerPair): Vec => sub(place(BOX, to), place(BOX, from));

const onFigure = (figure: object, pairs: readonly CornerPair[]): boolean =>
  pairs.every((pair) => pair.every((label) => label in figure) && pair[0] !== pair[1]);

const samePair = (a: CornerPair, b: CornerPair): boolean => a[0] === b[0] && a[1] === b[1];

/** `of` as (x, y) with of = xu + yv. */
export function hexagonAnswer({ u, v, of }: Pick<Hexagon, 'u' | 'v' | 'of'>): Vec {
  const [a, b, p] = [u, v, of].map(hexagonVector);
  const d = det2(a, b);
  if (d.isZero()) throw new Error('express_hexagon: u and v are parallel');
  return [det2(p, b).div(d), det2(a, p).div(d)];
}

/** `of` as (x, y, z) with of = xu + yv + zw, by Cramer's rule. */
export function boxAnswer({ u, v, w, of }: Pick<Box, 'u' | 'v' | 'w' | 'of'>): Vec {
  const [a, b, c, p] = [u, v, w, of].map(boxVector);
  const d = triple(a, b, c);
  if (d.isZero()) throw new Error('express_box: u, v and w lie in one plane');
  return [triple(p, b, c).div(d), triple(a, p, c).div(d), triple(a, b, p).div(d)];
}

/** The corners from where u starts, around the way u turns into v: c0, c1 = c0 + u, c2 = c1 + v, … */
function ringFrom({ u, v }: Pick<Hexagon, 'u' | 'v'>): CornerLabel[] | null {
  const start = HEXAGON_RING.indexOf(u[0]);
  if (start < 0) return null;
  for (const turn of [1, -1]) {
    const corners = Array.from({ length: 6 }, (_, k) => HEXAGON_RING[(start + turn * k + 12) % 6]);
    if (u[1] === corners[1] && v[0] === corners[1] && v[1] === corners[2]) return corners;
  }
  return null;
}

const UV = ['u', 'v'];

/** How the hexagon says where a point is from the start of u, or null for the end of u itself. */
function hexagonRule(corners: CornerLabel[], label: CornerLabel): string | null {
  const [c0, c1, c2, c3, c4, c5] = corners;
  const from = (to: CornerLabel) => arrow(c0, to);
  switch (label) {
    case c2:
      return `${from(c2)} = ${arrow(c0, c1)} + ${arrow(c1, c2)} = u + v`;
    case 'O':
      return `${from('O')} = ${arrow(c1, c2)} = v`;
    case c3:
      return `${from(c3)} = 2${arrow(c1, c2)} = 2v`;
    case c4:
      return `${from(c4)} = ${from(c3)} + ${arrow(c3, c4)} = 2v - u`;
    case c5:
      return `${from(c5)} = ${from('O')} + ${arrow('O', c5)} = v - u`;
    default:
      return null;
  }
}

function hexagonSteps(data: Hexagon, correct: VectorAnswer): Step[] {
  const corners = ringFrom(data);
  if (!corners) throw new Error('express_hexagon: u and v are not one side after the other');
  const origin = corners[0];
  const [from, to] = data.of;
  const target = arrow(from, to);
  const position = (label: CornerLabel): Vec =>
    label === origin
      ? [Rational.ZERO, Rational.ZERO]
      : hexagonAnswer({ ...data, of: [origin, label] });
  const rules = data.of
    .filter((label) => label !== origin)
    .map((label) => hexagonRule(corners, label))
    .filter((line): line is string => line !== null);
  const lines: Step[] = [];
  if (rules.length > 0) lines.push({ labelKey: 'hexagon_position', latex: rules.join(',\\quad ') });
  if (to === origin) {
    lines.push({ labelKey: 'express_back', latex: `${target} = -${arrow(origin, from)}` });
  } else if (from !== origin) {
    lines.push({
      labelKey: 'express_subtract',
      latex: `${target} = ${arrow(origin, to)} - ${arrow(origin, from)}`,
    });
  }
  const [start, end] = [position(from), position(to)];
  const taken = bracketed([start[0], start[1]]);
  const working =
    to === origin ? `-${taken}` : from === origin ? null : `${linearLatex(end, UV)} - ${taken}`;
  const result = linearLatex(hexagonAnswer(data), UV);
  lines.push({
    labelKey: 'express_result',
    latex: [target, ...(working && working !== result ? [working] : []), result].join(' = '),
    value: correct,
  });
  lines[0] = { ...lines[0], cells: allCells(2) };
  return lines;
}

export const expressHexagon: FormSpec<'express_hexagon'> = {
  solve: (data) => asVector(hexagonAnswer(data)),

  shape(data, skill, level) {
    if (skill !== 'v_express' || level !== 2) return 'express_hexagon is v_express L2';
    const { u, v, of } = data;
    if (!onFigure(HEXAGON, [u, v, of])) return 'u, v and the vector asked for join two points';
    if (!ringFrom(data)) return 'u and v are two sides, one after the other';
    if (samePair(of, u) || samePair(of, v)) return 'the vector asked for is not u or v';
    return hexagonAnswer(data).every((part) => !part.isZero()) ? null : 'the answer needs u and v';
  },

  steps: hexagonSteps,

  exact(data) {
    const [x, y] = hexagonAnswer(data);
    const built = add(scale(x, hexagonVector(data.u)), scale(y, hexagonVector(data.v)));
    return equals(built, hexagonVector(data.of)) ? null : 'xu + yv is not the vector asked for';
  },

  promptLatex: ({ u, v, of }) => ({ u: arrow(...u), v: arrow(...v), of: arrow(...of) }),
};

const UVW = ['u', 'v', 'w'];

/** The corner at these box coordinates. */
function boxCorner(at: Vec): CornerLabel {
  const found = (Object.keys(BOX) as CornerLabel[]).find((label) => equals(place(BOX, label), at));
  if (!found) throw new Error('express_box: the walk left the box');
  return found;
}

/** From the start of `of` to its end along the edges: first the u edge, then v, then w. */
function boxWalk(data: Box): CornerPair[] {
  const edges = [data.u, data.v, data.w].map(boxVector);
  const stops: CornerLabel[] = [data.of[0]];
  let here = place(BOX, data.of[0]);
  boxAnswer(data).forEach((k, i) => {
    if (k.isZero()) return;
    here = add(here, scale(k, edges[i]));
    stops.push(boxCorner(here));
  });
  return stops.slice(1).map((to, i): CornerPair => [stops[i], to]);
}

/** One edge of the walk as ±u, ±v or ±w. */
function edgeName(data: Box, leg: CornerPair): string {
  const along = boxVector(leg);
  const named = [data.u, data.v, data.w].map(boxVector);
  const i = named.findIndex(
    (edge) => equals(edge, along) || equals(scale(Rational.of(-1), edge), along),
  );
  if (i < 0) throw new Error('express_box: a leg of the walk is not an edge');
  return equals(named[i], along) ? UVW[i] : `-${UVW[i]}`;
}

export const expressBox: FormSpec<'express_box'> = {
  solve: (data) => asVector(boxAnswer(data)),

  shape(data, skill, level) {
    if (skill !== 'v_express' || level !== 1) return 'express_box is v_express L1';
    const { u, v, w, of } = data;
    if (!onFigure(BOX, [u, v, w, of])) return 'u, v, w and the vector asked for join two corners';
    if (u[0] !== v[0] || u[0] !== w[0]) return 'u, v and w leave one corner';
    const edges = [u, v, w].map(boxVector);
    const isEdge = (edge: Vec) => edge.filter((part) => !part.isZero()).length === 1;
    if (!edges.every(isEdge)) return 'u, v and w are edges of the box';
    if (triple(edges[0], edges[1], edges[2]).isZero())
      return 'u, v and w are three different edges';
    const used = boxAnswer(data).filter((part) => !part.isZero()).length;
    return used >= 2 ? null : 'the vector asked for is a diagonal, not an edge';
  },

  steps(data, correct) {
    const walk = boxWalk(data);
    const target = arrow(...data.of);
    return [
      {
        labelKey: 'box_walk',
        latex: `${target} = ${walk.map((leg) => arrow(...leg)).join(' + ')}`,
        cells: allCells(3),
      },
      {
        labelKey: 'box_edges',
        latex: walk.map((leg) => `${arrow(...leg)} = ${edgeName(data, leg)}`).join(',\\quad '),
      },
      {
        labelKey: 'box_result',
        latex: `${target} = ${linearLatex(boxAnswer(data), UVW)}`,
        value: correct,
      },
    ];
  },

  exact(data) {
    const [x, y, z] = boxAnswer(data);
    const [a, b, c] = [data.u, data.v, data.w].map(boxVector);
    const built = add(add(scale(x, a), scale(y, b)), scale(z, c));
    return equals(built, boxVector(data.of)) ? null : 'xu + yv + zw is not the vector asked for';
  },

  promptLatex: ({ u, v, w, of }) => ({
    u: arrow(...u),
    v: arrow(...v),
    w: arrow(...w),
    of: arrow(...of),
  }),
};
