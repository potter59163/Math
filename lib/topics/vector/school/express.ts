import { Rational } from '@/lib/core/rational';
import { arrow } from '../latex';
import { add, det2, equals, isParallel, scale, sub, vec } from '../ops';
import type { DataOf, Figure, PointLabel, Vec, VectorAnswer } from '../types';
import type { Step } from '../worked';
import { allCells, asVector, linearLatex, type FormSpec } from './form';

// v_express (docs/VECTORS.md §10.2): a vector of a figure written as xu + yv, where u and v are two
// sides that leave one corner. The figure's hidden coordinates decide the answer; the worked steps
// reach it from the figure's own facts (a diagonal, a midpoint, a point that cuts a side).

type Express = DataOf<'express'>;
type Pair = [Rational, Rational];

const HALF = Rational.of(1, 2);

function at(figure: Figure, label: PointLabel): Vec {
  const found = figure.points.find((point) => point.label === label);
  if (!found) throw new Error(`express: the figure has no point ${label}`);
  return vec(...found.at);
}

const sideU = ({ figure, origin, u }: Express): Vec => sub(at(figure, u), at(figure, origin));
const sideV = ({ figure, origin, v }: Express): Vec => sub(at(figure, v), at(figure, origin));

/** Where a point is from the origin, as (x, y) with origin→point = xu + yv. */
export function positionOf(data: Express, label: PointLabel): Pair {
  const [u, v] = [sideU(data), sideV(data)];
  const p = sub(at(data.figure, label), at(data.figure, data.origin));
  const d = det2(u, v);
  if (d.isZero()) throw new Error('express: u and v are parallel');
  return [det2(p, v).div(d), det2(u, p).div(d)];
}

export function expressed(data: Express): Pair {
  const [from, to] = data.of.map((label) => positionOf(data, label));
  return [to[0].sub(from[0]), to[1].sub(from[1])];
}

/** A point that cuts its side m : n, as that side's ends weighted n and m. */
const isCut = ({ figure, cut }: Express): boolean => {
  if (!cut) return true;
  const [start, end] = cut.side.map((label) => at(figure, label));
  const total = Rational.of(cut.m + cut.n);
  const weighted = add(scale(Rational.of(cut.n), start), scale(Rational.of(cut.m), end));
  return equals(scale(total, at(figure, cut.point)), weighted);
};

const isMidpoint = (figure: Figure, label: PointLabel, of: [PointLabel, PointLabel]): boolean =>
  equals(scale(Rational.of(2), at(figure, label)), add(at(figure, of[0]), at(figure, of[1])));

function shape(data: Express, level: 1 | 2 | 3): string | null {
  const { figure, origin, u, v, of, cut } = data;
  const labels = figure.points.map((point) => point.label);
  if (new Set(labels).size !== labels.length) return 'a figure names each point once';
  if (![origin, u, v, ...of].every((label) => labels.includes(label))) return 'unknown point';
  if (new Set([origin, u, v]).size !== 3 || of[0] === of[1]) return 'points repeat';
  if (![origin, u, v].every((label) => figure.outline.includes(label))) {
    return 'u and v are sides from a corner';
  }
  if (isParallel(sideU(data), sideV(data))) return 'u and v are parallel';
  if (expressed(data).some((part) => part.isZero())) return 'the answer needs both u and v';
  if (!figure.midpoints.every((mid) => isMidpoint(figure, mid.label, mid.of))) {
    return 'a midpoint is off its side';
  }
  if (!isCut(data)) return 'the cut point is off its ratio';
  if (level === 1) {
    if (figure.shape !== 'parallelogram' || figure.points.length !== 4 || cut) {
      return 'v_express L1 is a bare parallelogram';
    }
    const fourth = figure.outline.find((label) => ![origin, u, v].includes(label));
    const [x, y] = fourth ? positionOf(data, fourth) : [Rational.ZERO, Rational.ZERO];
    return x.equals(Rational.ONE) && y.equals(Rational.ONE)
      ? null
      : 'u and v are adjacent sides of the parallelogram';
  }
  if (figure.shape !== 'triangle' || figure.outline.length !== 3) return 'L2–L3 use a triangle';
  if (level === 2) {
    if (cut || figure.midpoints.length !== 2) return 'v_express L2 has two midpoints';
    const mids = figure.midpoints.map((mid) => mid.label);
    return of.some((label) => mids.includes(label)) ? null : 'L2 asks about a midpoint';
  }
  if (!cut || figure.midpoints.length > 0) return 'v_express L3 has a point cutting a side';
  if (cut.m === cut.n || ![cut.m, cut.n].every((part) => Number.isInteger(part) && part >= 1)) {
    return 'the ratio is of two different whole numbers';
  }
  return of.includes(cut.point) ? null : 'L3 asks about the cut point';
}

/** How the figure says where a point is from the origin, in named vectors. Null when it is u or v. */
function rule(data: Express, label: PointLabel): string | null {
  const { figure, origin, u, v, cut } = data;
  if (label === u || label === v) return null;
  const from = (to: PointLabel) => arrow(origin, to);
  const mid = figure.midpoints.find((candidate) => candidate.label === label);
  if (mid) {
    const ends = mid.of.filter((end) => end !== origin).map(from);
    const inside = ends.length === 2 ? `\\left(${ends.join(' + ')}\\right)` : ends[0];
    return `${from(label)} = \\tfrac{1}{2}${inside}`;
  }
  if (cut?.point === label) {
    const [start, end] = cut.side;
    const top = linearLatex([Rational.of(cut.n), Rational.of(cut.m)], [from(start), from(end)]);
    return `${from(label)} = \\frac{${top}}{${cut.m + cut.n}}`;
  }
  return `${from(label)} = ${from(u)} + ${from(v)}`;
}

const NAMES = ['u', 'v'];

/** A combination that is taken away: in brackets unless it is one term with no sign. */
export function bracketed(pair: Pair): string {
  const text = linearLatex(pair, NAMES);
  const terms = pair.filter((part) => !part.isZero());
  return terms.length > 1 || terms.some((part) => part.sign() < 0)
    ? `\\left(${text}\\right)`
    : text;
}

function steps(data: Express, correct: VectorAnswer): Step[] {
  const { origin, of } = data;
  const [from, to] = of;
  const target = arrow(from, to);
  const rules = of
    .filter((label) => label !== origin)
    .map((label) => rule(data, label))
    .filter((line): line is string => line !== null);
  const lines: Step[] = [];
  if (rules.length > 0) lines.push({ labelKey: 'express_position', latex: rules.join(',\\quad ') });
  if (to === origin) {
    lines.push({ labelKey: 'express_back', latex: `${target} = -${arrow(origin, from)}` });
  } else if (from !== origin) {
    lines.push({
      labelKey: 'express_subtract',
      latex: `${target} = ${arrow(origin, to)} - ${arrow(origin, from)}`,
    });
  }
  const [start, end] = of.map((label) => positionOf(data, label));
  const taken = bracketed(start);
  const working =
    to === origin ? `-${taken}` : from === origin ? null : `${linearLatex(end, NAMES)} - ${taken}`;
  const result = linearLatex(expressed(data), NAMES);
  lines.push({
    labelKey: 'express_result',
    latex: [target, ...(working && working !== result ? [working] : []), result].join(' = '),
    value: correct,
  });
  lines[0] = { ...lines[0], cells: allCells(2) };
  return lines;
}

export const express: FormSpec<'express'> = {
  solve: (data) => asVector(expressed(data)),

  shape: (data, skill, level) =>
    skill === 'v_express' ? shape(data, level) : 'express is v_express',

  exact(data) {
    const [x, y] = expressed(data);
    const { figure, of } = data;
    const built = add(scale(x, sideU(data)), scale(y, sideV(data)));
    return equals(built, sub(at(figure, of[1]), at(figure, of[0])))
      ? null
      : 'xu + yv is not the vector asked for';
  },

  steps,

  promptLatex: ({ origin, u, v, of }) => ({
    u: arrow(origin, u),
    v: arrow(origin, v),
    of: arrow(of[0], of[1]),
  }),
};

/** The answer with the whole side where half of it belongs: both coefficients doubled. */
export function withoutHalves(data: Express): Pair | null {
  const answer = expressed(data);
  if (data.figure.midpoints.length === 0 || !answer.every((part) => part.d === 2)) return null;
  return [answer[0].div(HALF), answer[1].div(HALF)];
}

/** The answer with the ratio read from the other end of the side. */
export function withRatioSwapped(data: Express): Pair | null {
  const { cut } = data;
  if (!cut) return null;
  const [start, end] = cut.side.map((label) => positionOf(data, label));
  const total = Rational.of(cut.m + cut.n);
  const weigh = (i: 0 | 1): Rational =>
    start[i]
      .mul(Rational.of(cut.m))
      .add(end[i].mul(Rational.of(cut.n)))
      .div(total);
  const moved: Pair = [weigh(0), weigh(1)];
  const where = (label: PointLabel): Pair =>
    label === cut.point ? moved : positionOf(data, label);
  const [from, to] = data.of.map(where);
  return [to[0].sub(from[0]), to[1].sub(from[1])];
}
