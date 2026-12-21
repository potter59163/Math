'use client';
import { useId, useRef, useState } from 'react';
import type { Item } from '@/lib/core/types';
import { thVector } from '@/lib/content/th.vector';
import { startSum, sumOf, moveTip, type Arrows, type Point } from '@/lib/topics/vector/sumLab';
import { Button } from '@/components/ui/Button';

const copy = thVector.sumLab;
const origin: Point = [0, 0];
const screen = ([x, y]: Point): Point => [160 + 22 * x, 112 - 22 * y];
const directions: Point[] = [
  [-1, 0],
  [0, 1],
  [0, -1],
  [1, 0],
];
const labels = ['←', '↑', '↓', '→'];
const pair = ([x, y]: Point) => '(' + x + ', ' + y + ')';

function Arrow({ from, to, color }: { from: Point; to: Point; color: string }) {
  const [x, y] = screen(from);
  const [xx, yy] = screen(to);
  if (x === xx && y === yy) return null;
  const angle = (Math.atan2(yy - y, xx - x) * 180) / Math.PI;
  return (
    <g className={color}>
      <line
        x1={x}
        y1={y}
        x2={xx}
        y2={yy}
        stroke="currentColor"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <path
        transform={'translate(' + xx + ' ' + yy + ') rotate(' + angle + ')'}
        d="M0 0 L-13 -6 L-11 0 L-13 6 Z"
        fill="currentColor"
      />
    </g>
  );
}

export function VectorSumLab({ item }: { item: Item }) {
  if (!['v_geom', 'v_linear'].includes(item.ref.skill)) return null;
  return <Board key={item.ref.seed} seed={item.ref.seed} />;
}

function Board({ seed }: { seed: number }) {
  const grid = useId();
  const bounds = useRef<HTMLDivElement>(null);
  const [arrows, setArrows] = useState(() => startSum(seed));
  const [stage, setStage] = useState(0);
  const [selected, select] = useState<keyof Arrows>('u');
  const total = sumOf(arrows);
  const zero = total.every((n) => n === 0);
  const tip = (name: keyof Arrows) => (name === 'u' ? arrows.u : total);
  function nudge(name: keyof Arrows, [dx, dy]: Point) {
    const [x, y] = tip(name);
    const next = moveTip(arrows, name, [x + dx, y + dy]);
    // Skip the origin when moving a unit arrow back along its own axis.
    setArrows(next === arrows ? moveTip(arrows, name, [x + 2 * dx, y + 2 * dy]) : next);
  }
  function handle(name: keyof Arrows) {
    const [x, y] = screen(tip(name));
    return (
      <button
        type="button"
        aria-label={copy.move + ' ' + name + ' ' + pair(arrows[name])}
        aria-pressed={selected === name}
        className={
          'absolute flex size-11 -translate-1/2 touch-none items-center justify-center rounded-full focus-visible:outline-2 ' +
          (name === 'u' ? 'text-brand' : 'text-warn')
        }
        style={{ left: (x / 320) * 100 + '%', top: (y / 224) * 100 + '%' }}
        onFocus={() => select(name)}
        onPointerDown={(e) => {
          select(name);
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (!e.currentTarget.hasPointerCapture(e.pointerId) || !bounds.current) return;
          const rect = bounds.current.getBoundingClientRect();
          const target: Point = [
            Math.round((((e.clientX - rect.left) / rect.width) * 320 - 160) / 22),
            Math.round((112 - ((e.clientY - rect.top) / rect.height) * 224) / 22),
          ];
          setArrows((prev) => moveTip(prev, name, target));
        }}
        onKeyDown={(e) => {
          const i = ['ArrowLeft', 'ArrowUp', 'ArrowDown', 'ArrowRight'].indexOf(e.key);
          if (i < 0) return;
          e.preventDefault();
          e.stopPropagation();
          nudge(name, directions[i]);
        }}
      >
        <span
          className={
            'size-3 rounded-full border-2 border-current bg-surface ' +
            (selected === name ? 'ring-4 ring-current/20' : '')
          }
        />
      </button>
    );
  }
  return (
    <section className="space-y-2 border-y border-margin py-3">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold">
          <span className="marker px-1">{copy.title}</span>
        </h2>
        <span className="font-matrix text-muted">{stage + 1} / 3</span>
      </div>
      <p className="min-h-11 text-[15px]" aria-live="polite">
        {stage === 2 && zero ? copy.zero : copy.instructions[stage]}
      </p>
      <div className="mx-auto max-w-md rounded-xl border border-edge bg-surface">
        <div ref={bounds} className="relative aspect-[10/7] select-none">
          <svg viewBox="0 0 320 224" className="size-full" aria-hidden="true">
            <defs>
              <pattern id={grid} x="6" y="2" width="22" height="22" patternUnits="userSpaceOnUse">
                <path d="M0 22 V0 H22" fill="none" stroke="var(--edge)" opacity=".38" />
              </pattern>
            </defs>
            <rect x="6" y="2" width="308" height="220" fill={'url(#' + grid + ')'} />
            <path d="M6 112H314 M160 2V222" stroke="var(--edge)" fill="none" />
            <g fontSize="13" fill="var(--ink)">
              <text x="301" y="105">
                x
              </text>
              <text x="167" y="16">
                y
              </text>
              <text x="146" y="128">
                0
              </text>
            </g>
            <circle cx="160" cy="112" r="4" fill="var(--ink)" />
            <Arrow from={origin} to={arrows.u} color="text-brand" />
            {stage > 0 && <Arrow from={arrows.u} to={total} color="text-warn" />}
            {stage === 2 && <Arrow from={origin} to={total} color="text-good" />}
          </svg>
          {handle('u')}
          {stage > 0 && handle('v')}
        </div>
        <div
          aria-live="polite"
          className="flex flex-wrap justify-center gap-x-5 px-1 font-matrix text-base font-semibold"
        >
          {(['u', 'v'] as const).map(
            (name) =>
              (stage > 0 || name === 'u') && (
                <button
                  type="button"
                  key={name}
                  onClick={() => select(name)}
                  aria-pressed={selected === name}
                  className={
                    'min-h-11 min-w-20 rounded-lg px-2 focus-visible:outline-2 ' +
                    (name === 'u' ? 'text-brand' : 'text-warn') +
                    (selected === name ? ' underline underline-offset-4' : '')
                  }
                >
                  {name} = {pair(arrows[name])}
                </button>
              ),
          )}
          {stage === 2 && (
            <span className="w-full text-center text-good">u + v = {pair(total)}</span>
          )}
        </div>
        <div className="flex items-center justify-center gap-1 py-1">
          <strong className={selected === 'u' ? 'text-brand' : 'text-warn'}>{selected}</strong>
          {directions.map((d, i) => (
            <Button
              key={i}
              size="compact"
              variant="quiet"
              className="min-w-11 text-xl"
              aria-label={copy.move + ' ' + selected + ' ' + copy.directions[i]}
              onClick={() => nudge(selected, d)}
            >
              {labels[i]}
            </Button>
          ))}
        </div>
      </div>
      <Button
        variant="secondary"
        size="compact"
        className="w-full"
        onClick={() => {
          if (stage === 2) setArrows(startSum(seed));
          select(stage === 2 ? 'u' : 'v');
          setStage((stage + 1) % 3);
        }}
      >
        {copy.next[stage]}
      </Button>
    </section>
  );
}
