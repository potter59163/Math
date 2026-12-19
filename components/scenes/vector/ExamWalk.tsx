'use client';

import * as m from 'motion/react-m';
import { useContext } from 'react';
import { STAGE_ASPECT } from '@/components/clip/kit';
import { LazyInlineFormula } from '@/components/learn/LazyFormula';
import { componentsOf } from '@/components/topics';
import { th } from '@/lib/content/th';
import { fillTokens } from '@/lib/core/tokens';
import type { VectorSceneOf, WalkBeat, WalkSegment } from '@/lib/topics/vector/scenes/types';
import { SceneStage } from '../SceneStage';
import { BeatClockContext } from '../svg';

interface Props {
  spec: VectorSceneOf<'exam_walk'>;
  beat: WalkBeat;
}

/** How much of a beat the pieces of a step take to write, the rest left to read them. */
const WRITING = 0.7;

/**
 * A mock-exam item's walkthrough, one step on the screen at a time (VECTORS §11.2). The step says what
 * it does, then writes its working a piece at a time while the voice reads it, or plays the lesson's
 * own animation with the item's numbers. What the steps before it found stays small at the top.
 */
export function ExamWalk({ spec, beat }: Props) {
  const { segments, givens } = spec.params;
  const index = Math.max(
    0,
    segments.findIndex((segment) => segment.beats.includes(beat)),
  );
  const segment = segments[index];
  const found = segments
    .slice(0, index)
    .map((s) => s.result)
    .filter((result): result is string => Boolean(result))
    .slice(-2);
  const Drawing = givens && componentsOf(givens.topic).Drawing;

  return (
    <div className="flex h-full min-h-0 flex-col gap-3 px-1 pt-1">
      <header className="flex shrink-0 items-start gap-3">
        {Drawing && givens && (
          <div className="shrink-0 [&_svg]:h-auto [&_svg]:max-h-20 [&_svg]:w-auto">
            <Drawing data={givens.data} />
          </div>
        )}
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <p className="text-sm text-muted">
            {fillTokens(th.exam.clipStep, {
              n: String(index + 1),
              total: String(segments.length),
            })}
          </p>
          {found.length > 0 && (
            <div className="flex min-w-0 flex-col gap-0.5 text-sm text-muted">
              <span className="sr-only">{th.exam.clipSoFar}</span>
              {found.map((result, i) => (
                <div key={i} className="overflow-x-auto [&_.katex]:text-[0.95em]">
                  <LazyInlineFormula latex={result} />
                </div>
              ))}
            </div>
          )}
        </div>
      </header>

      {/* Keyed by step, so each step opens on a clean board. */}
      <section key={index} className="flex min-h-0 flex-1 flex-col gap-3 motion-safe:animate-rise">
        <h3 className="shrink-0 text-lg leading-snug font-semibold text-balance">{segment.text}</h3>
        {segment.scene ? (
          <Animated segment={segment} beat={beat} />
        ) : (
          <Working parts={segment.parts} rows={segment.rows} />
        )}
      </section>
    </div>
  );
}

const COMMA = /,\\;$/;

/**
 * The step's working, a piece at a time across the beat. Each result it gives starts a line of its
 * own, and the value it comes to is marked; the rows of a block are a line each.
 */
function Working({ parts, rows }: { parts: string[]; rows: boolean }) {
  const { ms, still } = useContext(BeatClockContext);
  const step = parts.length > 1 ? WRITING / (parts.length - 1) : 0;
  const lines: { latex: string; at: number }[][] = [[]];
  parts.forEach((part, at) => {
    const line = lines[lines.length - 1];
    line.push({ latex: part.replace(COMMA, ''), at });
    if (rows || COMMA.test(part)) lines.push([]);
  });
  return (
    <div
      className={`flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto ${rows ? 'items-center' : ''} text-lg sm:text-xl`}
    >
      {lines
        .filter((line) => line.length > 0)
        .map((line, l) => (
          // Written as on a board: a piece that does not fit goes on under the first, indented.
          <p key={l} className={rows ? 'max-w-full' : 'pl-8 -indent-8 leading-[2.4]'}>
            {line.map(({ latex, at }, i) => {
              const answer = !rows && line.length > 1 && i === line.length - 1;
              return (
                <m.span
                  key={at}
                  className={`mr-2 inline-block max-w-full overflow-x-auto indent-0 align-middle leading-normal ${answer ? 'rounded bg-marker/60 px-1 text-brand' : ''}`}
                  initial={still ? false : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={
                    still ? { duration: 0 } : { duration: 0.35, delay: (ms * step * at) / 1000 }
                  }
                >
                  <LazyInlineFormula latex={latex} />
                </m.span>
              );
            })}
          </p>
        ))}
    </div>
  );
}

/** The lesson animation of the step at the moment this beat shows, and at the end what it came to. */
function Animated({ segment, beat }: { segment: WalkSegment; beat: WalkBeat }) {
  const scene = segment.scene!;
  const moment = scene.at[beat] ?? scene.spec.beats[0];
  const last = beat === segment.beats[segment.beats.length - 1];
  return (
    <div className="flex min-h-0 flex-1 flex-col items-center gap-2">
      <div
        className="min-h-0 w-full max-w-[340px] flex-1 [&>svg]:h-full [&>svg]:w-full"
        style={{ aspectRatio: STAGE_ASPECT }}
      >
        <SceneStage spec={scene.spec} beat={moment} />
      </div>
      {/* The picture has shown the working, so only what it came to is written under it. */}
      {last && segment.result && (
        <p className="shrink-0 rounded bg-marker/60 px-2 text-lg text-brand motion-safe:animate-rise">
          <LazyInlineFormula latex={segment.result} />
        </p>
      )}
    </div>
  );
}
