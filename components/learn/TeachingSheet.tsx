'use client';

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { learner } from '@/components/app/useLearner';
import { guidedSteps } from '@/lib/topics/guided';
import { LazyScene } from '@/components/scenes/LazyScene';
import { SpeakerIcon, SpeakerOffIcon } from '@/components/ui/Icons';
import { Button } from '@/components/ui/Button';
import { th } from '@/lib/content/th';
import type { Item } from '@/lib/core/types';
import { helpRequest, playsBeforeLesson, sceneOfChosen, sceneOrNull } from '@/lib/director/scene';
import type { ChosenScene } from '@/lib/director/types';
import { skillOf, type SceneSpec } from '@/lib/topics';
import { lessonFor } from '@/lib/topics/lesson';
import { componentsOf } from '@/components/topics';
import { ItemPrompt } from './ItemPrompt';
import { LazyFormula } from './LazyFormula';
import { sceneTitle } from './sceneTitle';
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
        if (e.target !== e.currentTarget) return;
        e.preventDefault();
        onClose();
      }}
      className="notebook fixed inset-0 m-auto h-dvh max-h-none w-full max-w-none bg-canvas text-ink"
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

type Practice = ReturnType<typeof lessonFor>;

function Choices({
  options,
  pick,
  choose,
  inlineError = false,
}: {
  options: Practice['options'];
  pick?: number | null;
  choose: (i: number) => void;
  inlineError?: boolean;
}) {
  return (
    <div className="space-y-2">
      {options.map((option, i) => (
        <button
          key={i}
          type="button"
          onClick={() => choose(i)}
          className={
            'grid min-h-12 w-full grid-cols-[1.5rem_minmax(0,1fr)] items-center gap-2 border-b py-1 pr-1 text-left focus-visible:outline-brand ' +
            (pick === i
              ? 'border-warn bg-warn-soft text-warn'
              : 'border-edge text-brand hover:bg-brand-soft')
          }
        >
          <span aria-hidden="true" className="text-center font-matrix">
            {pick === i ? '×' : String.fromCharCode(65 + i)}
          </span>
          {option.text ?? <LazyFormula latex={option.latex} />}
          {inlineError && pick === i && option.error && (
            <span role="status" className="col-span-2 text-sm font-medium">
              {option.error} · {copy.retry}
            </span>
          )}
        </button>
      ))}
    </div>
  );
}

// Only one user-initiated recording plays at a time, even for repeated step labels.
function useExplanation() {
  const audio = useRef<HTMLAudioElement | null>(null);
  const [active, setActive] = useState<number>();
  const [failed, setFailed] = useState<number>();
  useEffect(
    () => () => {
      audio.current?.pause();
      audio.current = null;
    },
    [],
  );
  function stop() {
    audio.current?.pause();
    audio.current = null;
    setActive(undefined);
  }
  function button(src: string | undefined, index: number) {
    if (!src) return null;
    const playing = active === index;
    function toggle() {
      stop();
      setFailed(undefined);
      if (playing) return;
      const line = new Audio(src);
      audio.current = line;
      setActive(index);
      function fail() {
        if (audio.current === line) {
          stop();
          setFailed(index);
        }
      }
      line.onended = () => {
        if (audio.current === line) stop();
      };
      line.onerror = fail;
      void line.play().catch(fail);
    }
    return (
      <>
        <Button
          onClick={toggle}
          variant="quiet"
          size="compact"
          className="text-sm text-brand"
          aria-pressed={playing}
        >
          {playing ? <SpeakerOffIcon className="size-5" /> : <SpeakerIcon className="size-5" />}
          {playing ? copy.stop : copy.listen}
        </Button>
        {failed === index && (
          <p role="status" className="text-sm text-warn">
            {copy.audioError}
          </p>
        )}
      </>
    );
  }
  return { button, stop };
}

interface LessonProps {
  item: Item;
  known?: boolean;
  lead?: ChosenScene;
  /** Opened as the skill begins, rather than from the header: its clip plays first (SPEC §4). */
  start?: boolean;
  onClose: () => void;
  logView: (spec: SceneSpec, view: SceneView) => void;
}

export function LessonSheet({ item, known, lead, start, onClose, logView }: LessonProps) {
  const voice = useExplanation();
  const [pick, setPick] = useState<number | null>();
  const [review, setReview] = useState(!known);
  const viewed = useRef(false);
  useEffect(() => {
    if (review && !viewed.current) {
      viewed.current = true;
      learner.dispatch({ type: 'lesson_view', ref: item.ref });
    }
  }, [item, review]);
  const concept = useMemo(() => {
    if (lead?.request.kind === 'concept') return sceneOfChosen(lead);
    const request = helpRequest(item, 0);
    // Logged as the skill's own concept clip when it opens the skill, not as a request for help.
    return sceneOrNull(
      start && request.kind === 'concept' ? { ...request, purpose: 'concept' } : request,
    );
  }, [item, lead, start]);
  const intro = useMemo(
    () => (lead?.request.kind === 'intro' ? sceneOfChosen(lead) : null),
    [lead],
  );
  // A new skill opens on its clip, then this page: watch, then read and try (SPEC §4).
  const first = [intro, concept].find((spec) => spec && playsBeforeLesson(spec)) ?? null;
  const [playing, setPlaying] = useState<SceneSpec | null>(() => (start && !known ? first : null));
  const lesson = useMemo(() => lessonFor(item), [item]);
  const error = pick == null ? undefined : lesson.options[pick].error;
  const show = lesson.index < 0 || (pick !== undefined && !error);
  const { Experiment } = componentsOf(item.ref.topic);
  const name = skillOf(item.ref.skill).nameTh;
  return (
    <Notebook
      title={copy.lesson}
      onClose={onClose}
      footer={
        <>
          {review && concept && (
            <Button
              size="compact"
              variant="secondary"
              onClick={() => {
                voice.stop();
                setPlaying(concept);
              }}
            >
              {copy.watch}
            </Button>
          )}
          {!review && (
            <Button
              variant="secondary"
              onClick={() => {
                setReview(true);
                setPlaying(first);
              }}
            >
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
            <ul className="list-disc space-y-1 pl-4 text-[15px] marker:text-brand">
              {lesson.points.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
            {intro && (
              <Button
                variant="quiet"
                size="compact"
                className="text-brand"
                onClick={() => {
                  voice.stop();
                  setPlaying(intro);
                }}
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
          {Experiment && <Experiment item={item} />}
          <section>
            <Heading>{copy.example}</Heading>
            <ItemPrompt item={lesson.example} />
          </section>
          <ol className="space-y-4">
            {lesson.steps.slice(0, show ? undefined : lesson.index).map((step, i) => (
              <li key={i} className="grid grid-cols-[1.5rem_minmax(0,1fr)] gap-2">
                <span className="font-hand text-xl font-bold text-brand">{i + 1}.</span>
                <div>
                  {i === lesson.index && pick != null && (
                    <strong role="status" className="text-good">
                      ✓ {copy.right}
                    </strong>
                  )}
                  <p className="font-semibold">{step.text}</p>
                  {step.latex && (
                    <div className="text-brand">
                      <LazyFormula latex={step.latex} />
                    </div>
                  )}
                  <p className="text-sm text-muted">{step.why}</p>
                  {voice.button(step.voice, i)}
                </div>
              </li>
            ))}
          </ol>
          {!show && (
            <section className="space-y-2 border-l-4 border-brand bg-surface px-3 py-2">
              <Heading>{lesson.options.length === 2 ? copy.tryDecision : copy.tryStep}</Heading>
              <p className="text-sm text-muted">{copy.noScore}</p>
              <p className="font-medium">{lesson.prompt}</p>
              <Choices options={lesson.options} pick={pick} choose={setPick} inlineError />
              <Button variant="quiet" size="compact" onClick={() => setPick(null)}>
                {copy.showAll}
              </Button>
            </section>
          )}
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
          title={sceneTitle(playing, item.ref.skill)}
          onView={(view) => logView(playing, view)}
          onDone={() => setPlaying(null)}
        />
      )}
    </Notebook>
  );
}

export function GuidedSheet({ item, onClose }: { item: Item; onClose: () => void }) {
  const voice = useExplanation();
  const steps = useMemo(() => guidedSteps(item), [item]);
  const [index, setIndex] = useState(0);
  const [pick, setPick] = useState<number | null>();
  const step = steps[index];
  const error = pick == null ? undefined : step.options[pick].error;
  const done = pick !== undefined && !error;
  const last = index === steps.length - 1;
  const choose = (value: number | null) => {
    if (done) return;
    const { teaching } = learner.dispatch({
      type: 'guided_step',
      ref: item.ref,
      step: index,
      pick: value,
    });
    if (teaching) setPick(value);
  };
  const next = () => {
    voice.stop();
    if (last) {
      onClose();
      return;
    }
    setIndex(index + 1);
    setPick(undefined);
  };
  return (
    <Notebook
      title={copy.guided}
      onClose={onClose}
      footer={
        done ? (
          <Button onClick={next}>{last ? copy.finish : copy.next}</Button>
        ) : !step.options.length ? (
          <Button onClick={() => choose(null)}>{copy.reveal}</Button>
        ) : (
          <p
            role="status"
            className={
              'min-h-11 content-center text-center font-semibold ' +
              (error ? 'text-warn' : 'text-brand')
            }
          >
            {error ? error + ' · ' + copy.retry : copy.choose}
          </p>
        )
      }
    >
      <ItemPrompt item={item} />
      {index > 0 && steps[index - 1].latex && (
        <div className="text-muted">
          <LazyFormula latex={steps[index - 1].latex} />
        </div>
      )}
      <div className="flex items-baseline gap-3 border-t border-margin pt-3">
        <strong className="marker shrink-0 px-1 font-matrix">
          {index + 1} / {steps.length}
        </strong>
        <div>
          {step.focus && <p className="font-semibold text-brand">{step.text}</p>}
          <p className="font-medium">{step.why}</p>
        </div>
      </div>
      {done ? (
        <section aria-live="polite" className="space-y-2 border-l-4 border-good pl-3">
          {pick !== null && <strong className="text-good">✓ {copy.right}</strong>}
          {!step.focus && <p>{step.text}</p>}
          {voice.button(step.voice, index)}
          {step.latex && (
            <div className="text-brand">
              <LazyFormula latex={step.latex} />
            </div>
          )}
        </section>
      ) : (
        <Choices options={step.options} pick={pick} choose={choose} />
      )}
    </Notebook>
  );
}
