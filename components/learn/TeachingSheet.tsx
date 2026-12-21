'use client';

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { learner } from '@/components/app/useLearner';
import { guidedSteps } from '@/lib/topics/guided';
import { SpeakerIcon, SpeakerOffIcon } from '@/components/ui/Icons';
import { Button } from '@/components/ui/Button';
import { th } from '@/lib/content/th';
import type { Item } from '@/lib/core/types';
import { ItemPrompt } from './ItemPrompt';
import { LazyFormula } from './LazyFormula';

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

type Options = ReturnType<typeof guidedSteps>[number]['options'];

function Choices({
  options,
  pick,
  choose,
}: {
  options: Options;
  pick?: number | null;
  choose: (i: number) => void;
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
