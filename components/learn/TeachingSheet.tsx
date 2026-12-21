'use client';

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { LazyScene } from '@/components/scenes/LazyScene';
import { Button } from '@/components/ui/Button';
import { th } from '@/lib/content/th';
import type { Item } from '@/lib/core/types';
import { helpRequest, sceneOfChosen, sceneOrNull } from '@/lib/director/scene';
import type { ChosenScene } from '@/lib/director/types';
import { skillOf, type SceneSpec } from '@/lib/topics';
import { lessonFor } from '@/lib/topics/lesson';
import { ItemPrompt } from './ItemPrompt';
import { LazyFormula } from './LazyFormula';
import type { SceneView } from '@/components/scenes/playerState';

const copy = th.teaching;

export function Notebook({
  title,
  onClose,
  children,
  footer,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      className="paper fixed inset-0 m-auto h-dvh max-h-none w-full max-w-none bg-canvas text-ink"
    >
      <div className="flex h-full flex-col">
        <header className="border-b border-edge bg-surface">
          <div className="mx-auto flex max-w-2xl items-center justify-between px-4 py-1">
            <strong className="text-brand">{title}</strong>
            <Button size="compact" variant="quiet" onClick={onClose}>
              {copy.close} ×
            </Button>
          </div>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <div className="mx-auto max-w-2xl px-4">
            <div className="space-y-4 border-l border-margin py-5 pl-3 sm:pl-6">{children}</div>
          </div>
        </div>
        <footer className="border-t border-edge bg-surface px-3 pt-2 pb-[max(0.8rem,env(safe-area-inset-bottom))]">
          <div className="mx-auto flex max-w-2xl justify-center gap-2">{footer}</div>
        </footer>
      </div>
    </dialog>
  );
}

function Heading({ children }: { children: ReactNode }) {
  return (
    <h2 className="mb-1 font-semibold">
      <span className="marker px-1">{children}</span>
    </h2>
  );
}

interface LessonProps {
  item: Item;
  known?: boolean;
  lead?: ChosenScene;
  onClose: () => void;
  logView: (spec: SceneSpec, view: SceneView) => void;
}

export function LessonSheet({ item, known, lead, onClose, logView }: LessonProps) {
  const [review, setReview] = useState(!known);
  const [playing, setPlaying] = useState<SceneSpec | null>(null);
  const lesson = useMemo(() => lessonFor(item), [item]);
  const name = skillOf(item.ref.skill).nameTh;
  const concept = useMemo(
    () =>
      lead?.request.kind === 'concept' ? sceneOfChosen(lead) : sceneOrNull(helpRequest(item, 0)),
    [item, lead],
  );
  const intro = useMemo(
    () => (lead?.request.kind === 'intro' ? sceneOfChosen(lead) : null),
    [lead],
  );
  return (
    <Notebook
      title={copy.lesson}
      onClose={onClose}
      footer={
        <>
          {review && concept && (
            <Button size="compact" variant="secondary" onClick={() => setPlaying(concept)}>
              {copy.watch}
            </Button>
          )}
          {!review && (
            <Button variant="secondary" onClick={() => setReview(true)}>
              {copy.review}
            </Button>
          )}
          <Button size="compact" onClick={onClose}>
            {review ? copy.practice : copy.start}
          </Button>
        </>
      }
    >
      <h1 className="font-display text-2xl font-bold text-brand">{name}</h1>
      {!review ? (
        <p>{copy.known}</p>
      ) : (
        <>
          <section>
            <Heading>{copy.idea}</Heading>
            <ul className="list-disc space-y-1 pl-4 marker:text-brand">
              {lesson.points.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
            {intro && (
              <Button
                variant="quiet"
                size="compact"
                className="text-brand"
                onClick={() => setPlaying(intro)}
              >
                ▷ {copy.intro}
              </Button>
            )}
          </section>
          <section>
            <Heading>{copy.method}</Heading>
            <div className="text-brand">
              <LazyFormula latex={lesson.formula} />
            </div>
          </section>
          <section>
            <Heading>{copy.example}</Heading>
            <ItemPrompt item={lesson.example} />
          </section>
          <ol className="space-y-4">
            {lesson.steps.map((step, i) => (
              <li key={i} className="grid grid-cols-[1.5rem_minmax(0,1fr)] gap-2">
                <span className="font-hand text-xl font-bold text-brand">{i + 1}.</span>
                <div>
                  <p className="font-semibold">{step.text}</p>
                  {step.latex && (
                    <div className="text-brand">
                      <LazyFormula latex={step.latex} />
                    </div>
                  )}
                  <p className="text-sm text-muted">{step.why}</p>
                </div>
              </li>
            ))}
          </ol>
          <section className="border-t border-margin pt-3 text-warn">
            <h2 className="font-semibold">{copy.pitfalls}</h2>
            {lesson.mistakes.map((m) => (
              <p key={m}>× {m}</p>
            ))}
          </section>
        </>
      )}
      {playing && (
        <LazyScene
          modal
          spec={playing}
          title={playing === intro ? copy.intro : name}
          onView={(view) => logView(playing, view)}
          onDone={() => setPlaying(null)}
        />
      )}
    </Notebook>
  );
}
