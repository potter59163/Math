import { Rational } from '@/lib/core/rational';
import { Surd } from '@/lib/core/surd';
import { factor, num, surd } from '../latex';
import { dot, normSq } from '../ops';
import type { Vec } from '../types';

// Exact arithmetic and the formulas of the hard exam items (docs/VECTORS.md §11.1), written the way a
// student writes them by hand: every product, every sum and every root on its own, never a jump.

export const R = (n: number, d = 1): Rational => Rational.of(n, d);
export const V = (...parts: readonly number[]): Vec => parts.map((part) => Rational.of(part));
export const S = (value: Rational | number): Surd => Surd.rational(value);

export const AXES = ['\\mathbf{i}', '\\mathbf{j}', '\\mathbf{k}'] as const;

interface Piece {
  negative: boolean;
  body: string;
}

const joinPieces = (pieces: readonly Piece[]): string =>
  pieces
    .map(({ negative, body }, i) =>
      i === 0 ? `${negative ? '-' : ''}${body}` : `${negative ? '-' : '+'} ${body}`,
    )
    .join(' ');

/** 2i − j + 3k, leaving out zero components and writing ±1 as a bare sign. */
export function ijk(parts: readonly (Rational | Surd)[]): string {
  const pieces = parts.flatMap((part, index): Piece[] => {
    const value = part instanceof Surd ? part : Surd.rational(part);
    if (value.isZero()) return [];
    const size = value.abs();
    const coeff = size.equals(Surd.ONE) ? '' : surd(size);
    return [{ negative: value.sign() < 0, body: `${coeff}${AXES[index]}` }];
  });
  return pieces.length === 0 ? '\\mathbf{0}' : joinPieces(pieces);
}

/** An ijk vector with one slot an unknown such as m. */
export function ijkWith(v: Vec, at: number, name: string): string {
  const pieces = v.flatMap((part, index): Piece[] => {
    if (index === at) return [{ negative: false, body: `${name}${AXES[index]}` }];
    if (part.isZero()) return [];
    const size = part.abs();
    const coeff = size.equals(Rational.ONE) ? '' : num(size);
    return [{ negative: part.sign() < 0, body: `${coeff}${AXES[index]}` }];
  });
  return joinPieces(pieces);
}

/** (a, b, c) of exact numbers. */
export function tupleOf(parts: readonly (Rational | Surd)[]): string {
  const shown = parts.map((part) => (part instanceof Surd ? surd(part) : num(part)));
  return `\\left(${shown.join(', ')}\\right)`;
}

/** (a, m, c) with one slot an unknown. */
export function tupleWith(v: Vec, at: number, name: string): string {
  return `\\left(${v.map((part, i) => (i === at ? name : num(part))).join(', ')}\\right)`;
}

/** 6 − 4 + 3: a sum as it is read, with the sign of each term in front of it. */
export function signedSum(values: readonly Rational[]): string {
  return values
    .map((value, i) => {
      if (i === 0) return num(value);
      return `${value.sign() < 0 ? '-' : '+'} ${num(value.abs())}`;
    })
    .join(' ');
}

export const total = (values: readonly Rational[]): Rational =>
  values.reduce((sum, value) => sum.add(value), Rational.ZERO);

/** a = b = c, dropping a link that says the same as the one before it. */
export function chain(...links: readonly string[]): string {
  return links.filter((link, i) => i === 0 || link !== links[i - 1]).join(' = ');
}

/** (−1)(3) + (2)(1) + (−3)(2) = −3 + 2 − 6 = −7. */
export function dotChain(u: Vec, v: Vec): string {
  const terms = u.map((part, i) => part.mul(v[i]));
  const written = u.map((part, i) => `${factor(part)}(${num(v[i])})`).join(' + ');
  return chain(written, signedSum(terms), num(dot(u, v)));
}

/** (−4)² + 7² + 3² = 16 + 49 + 9 = 74. */
export function squaresChain(v: Vec): string {
  const written = v.map((part) => `${factor(part)}^2`).join(' + ');
  return chain(written, signedSum(v.map((part) => part.mul(part))), num(normSq(v)));
}

/** The largest f with f² dividing n, for a positive whole n. */
function squareFactor(n: number): number {
  for (let f = Math.floor(Math.sqrt(n)); f > 1; f -= 1) if (n % (f * f) === 0) return f;
  return 1;
}

/** √72 = √(36·2) = 6√2, √49 = 7, or just √61 when nothing comes out. */
export function rootChain(value: Rational): string {
  const simple = surd(Surd.sqrt(value));
  if (!value.isInteger()) {
    const raw = `\\sqrt{${num(value)}}`;
    const split = `\\frac{\\sqrt{${value.n}}}{\\sqrt{${value.d}}}`;
    return chain(raw, split, simple);
  }
  const n = value.n;
  const raw = `\\sqrt{${n}}`;
  const f = squareFactor(n);
  if (f === 1 || f * f === n) return chain(raw, simple);
  return chain(raw, `\\sqrt{${f * f} \\cdot ${n / (f * f)}}`, simple);
}

/** |v| = √((−4)² + 7² + 3²) = √(16 + 49 + 9) = √74, with the root simplified. */
export function normChain(name: string, v: Vec): string {
  const written = v.map((part) => `${factor(part)}^2`).join(' + ');
  const squares = signedSum(v.map((part) => part.mul(part)));
  return chain(`|${name}|`, `\\sqrt{${written}}`, `\\sqrt{${squares}}`, rootChain(normSq(v)));
}

/** B − A component by component: (5 − 2, −1 − 3, 4 − (−2)) = (3, −4, 6). */
export function subChain(B: Vec, A: Vec): string {
  const written = B.map((part, i) => `${num(part)} - ${factor(A[i])}`);
  return chain(`\\left(${written.join(', ')}\\right)`, tupleOf(B.map((part, i) => part.sub(A[i]))));
}

/** A + B component by component. */
export function addChain(A: Vec, B: Vec): string {
  const written = A.map((part, i) => `${num(part)} + ${factor(B[i])}`);
  return chain(`\\left(${written.join(', ')}\\right)`, tupleOf(A.map((part, i) => part.add(B[i]))));
}

/** k(a, b, c) = (ka, kb, kc). */
export function scaleChain(k: Rational, v: Vec): string {
  const head = k.equals(Rational.ONE) ? '' : k.equals(R(-1)) ? '-' : num(k);
  return chain(`${head}${tupleOf(v)}`, tupleOf(v.map((part) => part.mul(k))));
}

/** u × v by the 3×3 determinant, each component with its own products. */
export function crossLines(u: Vec, v: Vec): { grid: string; parts: string[] } {
  const grid = `\\begin{vmatrix} \\mathbf{i} & \\mathbf{j} & \\mathbf{k} \\\\ ${u.map(num).join(' & ')} \\\\ ${v.map(num).join(' & ')} \\end{vmatrix}`;
  const pairs: [number, number][] = [
    [1, 2],
    [0, 2],
    [0, 1],
  ];
  const parts = pairs.map(([a, b], i) => {
    const left = u[a].mul(v[b]);
    const right = u[b].mul(v[a]);
    const inner = `${factor(u[a])}(${num(v[b])}) - ${factor(u[b])}(${num(v[a])})`;
    const value = left.sub(right);
    if (i !== 1)
      return `${AXES[i]}:\\; ${chain(inner, signedSum([left, right.neg()]), num(value))}`;
    return `${AXES[i]}:\\; ${chain(
      `-\\left[${inner}\\right]`,
      `-\\left[${signedSum([left, right.neg()])}\\right]`,
      num(value.neg()),
    )}`;
  });
  return { grid, parts };
}

/**
 * The whole of u × v worked by hand, one line each so it fits a phone: the grid, then i, j and k,
 * then the result as the item writes it.
 */
export function crossLatex(u: Vec, v: Vec, name: string, result: string): string {
  const { grid, parts } = crossLines(u, v);
  const lines = [`${name} = ${grid}`, ...parts, `\\Rightarrow\\; ${name} = ${result}`];
  return `\\begin{gathered} ${lines.join(' \\\\ ')} \\end{gathered}`;
}

/** top/bottom, with the root taken out of the bottom when there is one. */
export function ratioChain(top: Surd, bottom: Surd): string {
  const value = top.div(bottom);
  const raw = `\\frac{${surd(top)}}{${surd(bottom)}}`;
  if (bottom.isRational()) return chain(raw, surd(value));
  const root = Surd.sqrt(bottom.radicand);
  const times = `\\frac{${surd(top)} \\cdot ${surd(root)}}{${surd(bottom)} \\cdot ${surd(root)}}`;
  return chain(raw, times, surd(value));
}

/** The rational roots of am² + bm + c = 0, smaller first, or null when they are not rational. */
export function rationalRoots(a: Rational, b: Rational, c: Rational): Rational[] | null {
  if (a.isZero()) return b.isZero() ? null : [c.neg().div(b)];
  const disc = b.mul(b).sub(a.mul(c).mul(R(4)));
  if (disc.sign() < 0) return null;
  const root = Surd.sqrt(disc);
  if (!root.isRational()) return null;
  const r = root.toRational();
  const two = a.mul(R(2));
  const roots = [b.neg().sub(r).div(two), b.neg().add(r).div(two)];
  roots.sort((x, y) => x.compare(y));
  return roots[0].equals(roots[1]) ? [roots[0]] : roots;
}

/** am² + bm + c with the unknown named, zero terms left out. */
export function quadraticLatex(a: Rational, b: Rational, c: Rational, x: string): string {
  const terms = [
    { k: a, body: `${x}^2` },
    { k: b, body: x },
    { k: c, body: '' },
  ].filter(({ k }) => !k.isZero());
  if (terms.length === 0) return '0';
  return terms
    .map(({ k, body }, i) => {
      const size = k.abs();
      const coeff = body && size.equals(Rational.ONE) ? '' : num(size);
      const text = `${coeff}${body}`;
      if (i === 0) return k.sign() < 0 ? `-${text}` : text;
      return `${k.sign() < 0 ? '-' : '+'} ${text}`;
    })
    .join(' ');
}

/** (m − 3)(m + 2) = 0, written from the roots and the leading coefficient. */
export function factoredLatex(a: Rational, roots: readonly Rational[], x: string): string {
  const bracket = (r: Rational) => {
    if (r.isZero()) return x;
    if (r.isInteger()) return `\\left(${x} ${r.sign() < 0 ? '+' : '-'} ${num(r.abs())}\\right)`;
    // (3m − 2) for the root 2/3.
    const body = `${r.d}${x} ${r.sign() < 0 ? '+' : '-'} ${Math.abs(r.n)}`;
    return `\\left(${body}\\right)`;
  };
  const scale = roots.reduce((k, r) => (r.isInteger() ? k : k.div(R(r.d))), a);
  const lead = scale.equals(Rational.ONE) ? '' : scale.equals(R(-1)) ? '-' : num(scale);
  if (roots.length === 1) return `${lead}${bracket(roots[0])}^2 = 0`;
  return `${lead}${bracket(roots[0])}${bracket(roots[1])} = 0`;
}

/** The coefficients of a quadratic f, found from three values of it. */
export function quadraticOf(f: (x: Rational) => Rational): [Rational, Rational, Rational] {
  const [f0, f1, fm] = [f(R(0)), f(R(1)), f(R(-1))];
  const a = f1
    .add(fm)
    .sub(f0.mul(R(2)))
    .div(R(2));
  const b = f1.sub(fm).div(R(2));
  return [a, b, f0];
}

/** v with one component replaced. */
export function withSlot(v: Vec, at: number, value: Rational): Vec {
  return v.map((part, i) => (i === at ? value : part));
}

/** 3 as a coefficient: nothing for 1, a bare sign for −1. */
export const coeff = (k: number): string => (k === 1 ? '' : k === -1 ? '-' : String(k));

/** "+ 3" or "− 3" after a term, with body after the number: "+ 2t", "− t", "+ 5". */
export const plus = (k: number, body = ''): string =>
  `${k < 0 ? '-' : '+'} ${Math.abs(k) === 1 && body ? '' : Math.abs(k)}${body}`;

/** ax + by with whole coefficients, zero terms left out. */
function twoTerms(a: number, b: number, [x, y]: readonly [string, string]): string {
  if (a === 0) return `${coeff(b)}${y}`;
  if (b === 0) return `${coeff(a)}${x}`;
  return `${coeff(a)}${x} ${plus(b, y)}`;
}

/**
 * ax + by = e and cx + dy = f solved by hand: y eliminated (or x read straight off an equation without
 * y), then put back. The two equations must have one solution.
 */
export function solveTwo(
  [a, b, e]: readonly [number, number, number],
  [c, d, f]: readonly [number, number, number],
  names: readonly [string, string] = ['x', 'y'],
): { x: Rational; y: Rational; system: string; eliminate: string; back: string } {
  const det = a * d - b * c;
  if (det === 0) throw new Error('solveTwo: no single solution');
  const x = R(e * d - b * f, det);
  const y = R(a * f - e * c, det);
  const [xn, yn] = names;
  const system = `\\begin{cases} ${twoTerms(a, b, names)} = ${e} \\\\ ${twoTerms(c, d, names)} = ${f} \\end{cases}`;
  let eliminate: string;
  if (b === 0) eliminate = `${coeff(a)}${xn} = ${e} \\;\\Rightarrow\\; ${xn} = ${num(x)}`;
  else if (d === 0) eliminate = `${coeff(c)}${xn} = ${f} \\;\\Rightarrow\\; ${xn} = ${num(x)}`;
  else {
    const first = `${twoTerms(a * d, b * d, names)} = ${e * d}`;
    const second = `${twoTerms(b * c, b * d, names)} = ${b * f}`;
    const solved = det === 1 ? '' : ` \\;\\Rightarrow\\; ${xn} = ${num(x)}`;
    eliminate = `${first},\\; ${second} \\;\\Rightarrow\\; ${coeff(det)}${xn} = ${e * d - b * f}${solved}`;
  }
  // Put x back into an equation that has y in it.
  const [p, q, r] = b !== 0 ? [a, b, e] : [c, d, f];
  const left = R(r).sub(x.mul(R(p)));
  const tail = q === 1 ? '' : ` \\;\\Rightarrow\\; ${yn} = ${num(y)}`;
  const back =
    p === 0
      ? `${coeff(q)}${yn} = ${r}${tail}`
      : `${coeff(p)}\\left(${num(x)}\\right) ${plus(q, yn)} = ${r} \\;\\Rightarrow\\; ${coeff(q)}${yn} = ${num(left)}${tail}`;
  return { x, y, system, eliminate, back };
}

/** Whole numbers from min to max, with or without zero. */
export function range(min: number, max: number, zero = true): number[] {
  const all = Array.from({ length: max - min + 1 }, (_, i) => min + i);
  return zero ? all : all.filter((n) => n !== 0);
}
