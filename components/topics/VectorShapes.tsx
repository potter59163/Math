import { BOX, HEXAGON, HEXAGON_RING } from '@/lib/topics/vector/school/shapes';
import type { CornerLabel } from '@/lib/topics/vector/types';

// The two fixed figures of v_express, drawn from the engine's own corner tables: the regular hexagon
// with its centre O and long diagonals, and the box in an oblique view with its hidden edges dashed.
// Fits 360px with room to spare, like VectorFigure.

const MAX_WIDTH = 240;
const MAX_HEIGHT = 170;
const PAD = 24;
const LABEL_OFFSET = 14;

type Paper = [number, number];
type Edge = [CornerLabel, CornerLabel];

interface Sketch {
  name: string;
  /** Paper coordinates, y up. */
  points: [CornerLabel, Paper][];
  solid: Edge[];
  dashed: Edge[];
  /** Which way each label sits from its point, on paper. */
  away: Partial<Record<CornerLabel, Paper>>;
}

const HALF_ROOT3 = Math.sqrt(3) / 2;

function hexagonSketch(): Sketch {
  // AB and BC are steps 60° apart; O's label sits in the gap between the diagonals to C and to B.
  const points = (Object.entries(HEXAGON) as [CornerLabel, readonly [number, number]][]).map(
    ([label, [x, y]]): [CornerLabel, Paper] => [label, [x + y / 2, y * HALF_ROOT3]],
  );
  const centre = new Map(points).get('O') ?? [0, 0];
  const away: Partial<Record<CornerLabel, Paper>> = { O: [HALF_ROOT3, -0.5] };
  for (const [label, [x, y]] of points) {
    if (label !== 'O') away[label] = [x - centre[0], y - centre[1]];
  }
  return {
    name: 'ABCDEF',
    points,
    solid: HEXAGON_RING.map((label, i): Edge => [label, HEXAGON_RING[(i + 1) % 6]]),
    dashed: [
      ['A', 'D'],
      ['B', 'E'],
      ['C', 'F'],
    ],
    away,
  };
}

function boxSketch(): Sketch {
  // AB across, AD going back up to the right, AE up. The edges that meet at D are behind the box.
  const points = (Object.entries(BOX) as [CornerLabel, readonly [number, number, number]][]).map(
    ([label, [x, y, z]]): [CornerLabel, Paper] => [label, [3 * x + 1.2 * y, 2 * z + 0.9 * y]],
  );
  return {
    name: 'ABCDEFGH',
    points,
    solid: [
      ['A', 'B'],
      ['B', 'C'],
      ['E', 'F'],
      ['F', 'G'],
      ['G', 'H'],
      ['H', 'E'],
      ['A', 'E'],
      ['B', 'F'],
      ['C', 'G'],
    ],
    dashed: [
      ['A', 'D'],
      ['C', 'D'],
      ['D', 'H'],
    ],
    away: {
      A: [-1, -1],
      B: [1, -1],
      C: [1, -0.3],
      D: [-1, 0.45],
      E: [-1, 0.1],
      F: [0.7, -0.7],
      G: [1, 1],
      H: [-0.6, 1],
    },
  };
}

export function ExpressShape({ form }: { form: 'express_hexagon' | 'express_box' }) {
  const sketch = form === 'express_box' ? boxSketch() : hexagonSketch();
  const xs = sketch.points.map(([, [x]]) => x);
  const ys = sketch.points.map(([, [, y]]) => y);
  const [minX, maxX, minY, maxY] = [
    Math.min(...xs),
    Math.max(...xs),
    Math.min(...ys),
    Math.max(...ys),
  ];
  const scale = Math.min(MAX_WIDTH / (maxX - minX), MAX_HEIGHT / (maxY - minY));
  const width = (maxX - minX) * scale + 2 * PAD;
  const height = (maxY - minY) * scale + 2 * PAD;

  // y grows upwards on paper and downwards in SVG.
  const place = new Map<CornerLabel, Paper>(
    sketch.points.map(([label, [x, y]]) => [
      label,
      [PAD + (x - minX) * scale, PAD + (maxY - y) * scale],
    ]),
  );
  const line = ([from, to]: Edge, dashed: boolean) => {
    const [[x1, y1], [x2, y2]] = [place.get(from)!, place.get(to)!];
    return (
      <line
        key={`${from}${to}`}
        x1={x1}
        y1={y1}
        x2={x2}
        y2={y2}
        stroke="currentColor"
        strokeWidth={dashed ? 1.5 : 2}
        strokeLinecap="round"
        strokeDasharray={dashed ? '5 5' : undefined}
        opacity={dashed ? 0.5 : 1}
      />
    );
  };

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      width={width}
      height={height}
      role="img"
      aria-label={sketch.name}
      className="mx-auto max-w-full text-ink"
    >
      {sketch.dashed.map((edge) => line(edge, true))}
      {sketch.solid.map((edge) => line(edge, false))}
      {[...place.entries()].map(([label, [x, y]]) => {
        const [dx, dy] = sketch.away[label] ?? [0, 1];
        const length = Math.hypot(dx, dy) || 1;
        return (
          <g key={label}>
            <circle cx={x} cy={y} r={3.5} className="fill-brand" />
            <text
              x={x + (dx / length) * LABEL_OFFSET}
              y={y - (dy / length) * LABEL_OFFSET}
              textAnchor="middle"
              dominantBaseline="central"
              className="fill-current font-hand text-base font-semibold"
            >
              {label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
