'use client';

import Link from 'next/link';
import { useEffect, useEffectEvent, useState, type ReactNode } from 'react';
import { Affixed } from '@/components/input/Affixed';
import { AnswerBox } from '@/components/input/AnswerBox';
import { DimsInput } from '@/components/input/DimsInput';
import { Keypad } from '@/components/input/Keypad';
import { MatrixInput } from '@/components/input/MatrixInput';
import { VectorInput } from '@/components/input/VectorInput';
import { ItemPrompt } from '@/components/learn/ItemPrompt';
import { LazyFormula } from '@/components/learn/LazyFormula';
import { LoadingScreen } from '@/components/learn/LoadingScreen';
import { LazyScene } from '@/components/scenes/LazyScene';
import { componentsOf, type AnswerAffix } from '@/components/topics';
import { Button, LinkButton } from '@/components/ui/Button';
import { ExitLink } from '@/components/ui/ExitLink';
import { ArrowLeftIcon, CheckIcon, CrossIcon, PlayIcon } from '@/components/ui/Icons';
import { th } from '@/lib/content/th';
import { fillTokens } from '@/lib/core/tokens';
import type { Item } from '@/lib/core/types';
import {
  focusBox,
  moveActive,
  pressKey,
  readiness,
  takesRoot,
  toggleUndefined,
  type Direction,
  type Draft,
  type KeypadKey,
} from '@/lib/practice/draft';
import {
  answersOf,
  examKey,
  itemState,
  newProgress,
  readProgress,
  refsOf,
  type ExamProgress,
  type ItemState,
} from '@/lib/practice/exam';
import { actionFromKey } from '@/lib/practice/keyboard';
import { packOf, skillOf } from '@/lib/topics';
import type { MarkedResponse, SceneSpec, TopicExam, TopicId } from '@/lib/topics/types';
import { Mascot } from './Mascot';
import { useRequiredProfile } from './useLearner';

// The mock midterm (docs/VECTORS.md §11). Unlike the pre/post test it is practice: a student moves
// freely between items, sends the set when ready, and then sees every answer with its worked solution.
// Everything stays on this device (lib/practice/exam.ts); nothing reaches the learner model.

const DIRECTIONS: readonly string[] = ['left', 'right', 'up', 'down'];

function loadProgress(key: string, items: readonly Item[], refs: string): ExamProgress | null {
  try {
    return readProgress(window.localStorage.getItem(key), items, refs);
  } catch {
    return null;
  }
}

function saveProgress(key: string, progress: ExamProgress | null): void {
  try {
    if (progress) window.localStorage.setItem(key, JSON.stringify(progress));
    else window.localStorage.removeItem(key);
  } catch {
    // Blocked storage: the set still works, it just cannot be picked up after a reload.
  }
}

const minutesBetween = (from: number, to: number) => Math.max(1, Math.round((to - from) / 60000));

const withAffix = (text: string, affix: AnswerAffix | null | undefined) =>
  [affix?.before, text, affix?.after].filter(Boolean).join(' ');

function BackLink({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      className="inline-flex min-h-11 items-center gap-1 self-start text-sm font-medium text-brand"
    >
      <ArrowLeftIcon className="size-4" />
      {label}
    </Link>
  );
}

function Unavailable() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col items-center justify-center gap-4 px-5 text-center">
      <Mascot mood="oops" />
      <p>{th.exam.unavailable}</p>
      <LinkButton href="/learn" className="w-full">
        {th.exam.toLessons}
      </LinkButton>
    </main>
  );
}

type SetStatus =
  | { kind: 'fresh' }
  | { kind: 'started'; answered: number }
  | { kind: 'done'; score: number; total: number };

function statusOf(exam: TopicExam, set: string, student: string, topic: TopicId): SetStatus {
  const items = exam.items(set);
  const progress = loadProgress(examKey(topic, set, student), items, refsOf(items));
  if (!progress) return { kind: 'fresh' };
  if (progress.submittedAt === undefined) {
    const answered = items.filter(
      (item, index) => itemState(item, progress.drafts[index]) === 'answered',
    ).length;
    return { kind: 'started', answered };
  }
  const marked = exam.mark(set, answersOf(items, progress.drafts));
  return {
    kind: 'done',
    score: marked.filter(({ correct }) => correct).length,
    total: items.length,
  };
}

function statusText(status: SetStatus, total: number): string {
  switch (status.kind) {
    case 'fresh':
      return th.exam.status.fresh;
    case 'started':
      return fillTokens(th.exam.status.started, {
        n: String(status.answered),
        total: String(total),
      });
    case 'done':
      return fillTokens(th.exam.status.done, {
        score: String(status.score),
        total: String(status.total),
      });
  }
}

/** Every set with how far this student got in it. The first set not yet sent gets the yellow button. */
export function ExamHome({ topic }: { topic: TopicId }) {
  const profile = useRequiredProfile();
  const [confirming, setConfirming] = useState<string | null>(null);
  const [, setCleared] = useState(0);
  if (!profile) return <LoadingScreen />;
  const exam = packOf(topic).exam;
  if (!exam) return <Unavailable />;
  const student = profile.student.id;
  const statuses = exam.sets.map((set) => statusOf(exam, set, student, topic));
  const lead = statuses.findIndex(({ kind }) => kind !== 'done');

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-lg flex-col gap-4 px-5 py-4">
      <BackLink href="/learn" label={th.exam.toLessons} />
      <div className="flex items-end gap-3">
        <Mascot className="size-14 shrink-0 -rotate-3" wear={profile.student.theme} />
        <div className="flex min-w-0 flex-col gap-1">
          <p className="text-sm text-muted">
            {fillTokens(th.test.topic, { topic: packOf(topic).titleTh })}
          </p>
          <h1 className="text-2xl leading-snug font-semibold">
            <span className="marker">{th.exam.title}</span>
          </h1>
        </div>
      </div>
      <p className="text-muted">{th.exam.pick}</p>

      <ol className="flex flex-col divide-y divide-line border-y border-line">
        {exam.sets.map((set, index) => {
          const status = statuses[index];
          const label =
            status.kind === 'fresh'
              ? th.exam.begin
              : status.kind === 'started'
                ? th.exam.resume
                : th.exam.seeResult;
          return (
            <li key={set} className="flex flex-col gap-1 py-3">
              <div className="flex items-center gap-3">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{fillTokens(th.exam.set, { set })}</p>
                  <p
                    className={`text-sm ${status.kind === 'done' ? 'font-hand text-brand' : 'text-muted'}`}
                  >
                    {statusText(status, exam.itemsPerSet)}
                  </p>
                </div>
                <LinkButton
                  href={`/exam/${set}`}
                  size="compact"
                  variant={index === lead ? 'primary' : 'secondary'}
                  className="shrink-0"
                >
                  {label}
                </LinkButton>
              </div>
              {status.kind !== 'fresh' &&
                (confirming === set ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm text-warn">{th.exam.retakeSure}</p>
                    <Button
                      variant="secondary"
                      size="compact"
                      className="text-sm"
                      onClick={() => {
                        saveProgress(examKey(topic, set, student), null);
                        setConfirming(null);
                        setCleared((n) => n + 1);
                      }}
                    >
                      {th.exam.retakeYes}
                    </Button>
                    <Button
                      variant="quiet"
                      size="compact"
                      className="text-sm"
                      onClick={() => setConfirming(null)}
                    >
                      {th.exam.cancel}
                    </Button>
                  </div>
                ) : (
                  <Button
                    variant="quiet"
                    size="compact"
                    className="self-start px-0 text-sm underline"
                    onClick={() => setConfirming(set)}
                  >
                    {th.exam.retake}
                  </Button>
                ))}
            </li>
          );
        })}
      </ol>
      <p className="text-sm text-muted">
        {th.exam.marking} {th.exam.local}
      </p>
    </main>
  );
}

/** One set, from its intro to its result. Mounted once the student is known, so storage is read once. */
export function ExamSetScreen({ topic, set }: { topic: TopicId; set: string }) {
  const profile = useRequiredProfile();
  if (!profile) return <LoadingScreen />;
  const exam = packOf(topic).exam;
  if (!exam || !exam.sets.includes(set)) return <Unavailable />;
  const storageKey = examKey(topic, set, profile.student.id);
  return <ExamSet key={storageKey} exam={exam} topic={topic} set={set} storageKey={storageKey} />;
}

function ExamSet({
  exam,
  topic,
  set,
  storageKey,
}: {
  exam: TopicExam;
  topic: TopicId;
  set: string;
  storageKey: string;
}) {
  const [items] = useState(() => exam.items(set));
  const [refs] = useState(() => refsOf(items));
  const [progress, setProgress] = useState(() => loadProgress(storageKey, items, refs));
  const [reviewing, setReviewing] = useState(false);

  const update = (next: ExamProgress | null) => {
    setProgress(next);
    saveProgress(storageKey, next);
  };

  if (!progress) {
    return (
      <ExamIntro
        exam={exam}
        topic={topic}
        set={set}
        onBegin={() => update(newProgress(items, refs, Date.now()))}
      />
    );
  }
  if (progress.submittedAt !== undefined) {
    return (
      <ExamResult
        exam={exam}
        topic={topic}
        set={set}
        items={items}
        progress={progress}
        onRetake={() => {
          setReviewing(false);
          update(null);
        }}
      />
    );
  }
  if (reviewing) {
    return (
      <ExamReview
        items={items}
        drafts={progress.drafts}
        onJump={(index) => {
          setReviewing(false);
          update({ ...progress, current: index });
        }}
        onBack={() => setReviewing(false)}
        onSubmit={() => update({ ...progress, submittedAt: Date.now() })}
      />
    );
  }
  const index = progress.current;
  return (
    <ExamItem
      key={index}
      item={items[index]}
      index={index}
      total={items.length}
      draft={progress.drafts[index]}
      startedAt={progress.startedAt}
      onDraft={(draft) =>
        update({
          ...progress,
          drafts: progress.drafts.map((kept, at) => (at === index ? draft : kept)),
        })
      }
      onGo={(to) => {
        if (to >= items.length) setReviewing(true);
        else update({ ...progress, current: Math.max(0, to) });
      }}
      onOverview={() => setReviewing(true)}
    />
  );
}

function ExamIntro({
  exam,
  topic,
  set,
  onBegin,
}: {
  exam: TopicExam;
  topic: TopicId;
  set: string;
  onBegin(): void;
}) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-4 px-5 py-4">
      <BackLink href="/exam" label={th.exam.allSets} />
      <Mascot className="size-16 -rotate-3" />
      <div className="flex flex-col gap-1">
        <p className="text-sm text-muted">
          {th.exam.title} · {fillTokens(th.test.topic, { topic: packOf(topic).titleTh })}
        </p>
        <h1 className="text-3xl leading-snug font-semibold">
          <span className="marker">{fillTokens(th.exam.set, { set })}</span>
        </h1>
      </div>
      <p className="font-medium">
        {fillTokens(th.exam.meta, {
          n: String(exam.itemsPerSet),
          minutes: String(exam.minutes),
        })}
      </p>
      <p className="text-muted">{th.exam.rules}</p>
      <p className="font-hand text-brand">{th.exam.marking}</p>
      <p className="text-sm text-muted">{th.exam.local}</p>
      <Button className="mt-auto w-full" onClick={onBegin}>
        {th.exam.begin}
      </Button>
    </main>
  );
}

function useMinutesSince(startedAt: number): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 20_000);
    return () => window.clearInterval(timer);
  }, []);
  return minutesBetween(startedAt, now);
}

function MaybeAffixed({
  affix,
  children,
}: {
  affix: AnswerAffix | null | undefined;
  children: ReactNode;
}) {
  return affix ? <Affixed affix={affix}>{children}</Affixed> : children;
}

function ExamItem({
  item,
  index,
  total,
  draft,
  startedAt,
  onDraft,
  onGo,
  onOverview,
}: {
  item: Item;
  index: number;
  total: number;
  draft: Draft;
  startedAt: number;
  onDraft(draft: Draft): void;
  /** To another item by its index; one past the last opens the review. */
  onGo(index: number): void;
  onOverview(): void;
}) {
  const minutes = useMinutesSince(startedAt);
  const state = readiness(item, draft);
  const isLast = index === total - 1;
  const canBeUndefined = item.kind === 'matrix_or_undefined' || item.kind === 'dims_or_undefined';
  const affix = componentsOf(item.ref.topic).answerAffix?.(item);
  const selectBox = (box: number) => onDraft(focusBox(draft, box));

  // The same keys as practice (SPEC §5), with Enter moving on to the next item.
  const onKey = useEffectEvent((event: KeyboardEvent) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const action = actionFromKey(event.code, event.key);
    if (action === null) return;
    const onButton =
      event.target instanceof HTMLElement && event.target.closest('button:not([data-box])');
    if (action === 'send' && onButton) return;
    event.preventDefault();
    if (action === 'send') onGo(index + 1);
    else if (DIRECTIONS.includes(action)) onDraft(moveActive(draft, item, action as Direction));
    else onDraft(pressKey(draft, item, action as KeypadKey));
  });

  useEffect(() => {
    const listener = (event: KeyboardEvent) => onKey(event);
    window.addEventListener('keydown', listener);
    return () => window.removeEventListener('keydown', listener);
  }, []);

  return (
    <div className="flex h-dvh flex-col">
      <header className="shrink-0 border-b border-line bg-surface px-4 py-1.5">
        <div className="mx-auto flex max-w-lg items-center gap-3">
          {/* Leaving keeps every box as it is, so the set carries on from this item. */}
          <ExitLink href="/exam" label={th.test.exit} />
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <p className="truncate text-sm font-semibold">
              {fillTokens(th.test.progress, { n: String(index + 1), total: String(total) })}
              <span className="font-normal text-muted">
                {' · '}
                {fillTokens(th.exam.elapsed, { min: String(minutes) })}
              </span>
            </p>
            <span
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={total}
              aria-valuenow={index + 1}
              aria-label={th.test.progress}
              className="h-2 overflow-hidden rounded-full bg-sunken"
            >
              <span
                className="block h-full origin-left rounded-full bg-brand"
                style={{ transform: `scaleX(${(index + 1) / total})` }}
              />
            </span>
          </div>
          <Button
            variant="quiet"
            size="compact"
            className="shrink-0 text-sm underline"
            onClick={onOverview}
          >
            {th.exam.overview}
          </Button>
        </div>
      </header>

      <main className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
        <div className="mx-auto flex max-w-lg flex-col gap-3 motion-safe:animate-rise">
          <ItemPrompt item={item} />
          <div className="flex justify-center">
            {item.kind === 'matrix' || item.kind === 'matrix_or_undefined' ? (
              <MatrixInput
                grid={item.grid ?? { rows: 1, cols: 1 }}
                draft={draft}
                onSelect={selectBox}
              />
            ) : item.kind === 'dims' || item.kind === 'dims_or_undefined' ? (
              <DimsInput draft={draft} onSelect={selectBox} />
            ) : item.kind === 'vector' ? (
              <VectorInput draft={draft} onSelect={selectBox} />
            ) : (
              <MaybeAffixed affix={affix}>
                <AnswerBox
                  text={draft.cells[0]}
                  label={th.session.box.answer}
                  active
                  sizeClass="h-14 w-36"
                  onSelect={() => selectBox(0)}
                />
              </MaybeAffixed>
            )}
          </div>
        </div>
      </main>

      <div className="shrink-0 border-t border-line bg-sunken pb-[env(safe-area-inset-bottom)]">
        <div className="mx-auto flex max-w-lg flex-col gap-2 px-4 py-2">
          {canBeUndefined && (
            <Button
              variant={draft.isUndefined ? 'selected' : 'secondary'}
              size="compact"
              aria-pressed={draft.isUndefined}
              className="text-sm"
              onClick={() => onDraft(toggleUndefined(draft))}
            >
              {th.session.undefined}
            </Button>
          )}
          <div className="grid grid-cols-2 gap-2">
            <Button
              variant="secondary"
              size="compact"
              className="text-sm aria-disabled:opacity-40"
              aria-disabled={index === 0}
              onClick={() => {
                if (index > 0) onGo(index - 1);
              }}
            >
              {th.exam.prev}
            </Button>
            <Button
              variant="secondary"
              size="compact"
              className="text-sm"
              onClick={() => onGo(index + 1)}
            >
              {isLast ? th.exam.toReview : th.exam.next}
            </Button>
          </div>
          <Keypad
            digitsOnly={item.kind === 'dims' || item.kind === 'dims_or_undefined'}
            withRoot={takesRoot(item)}
            sendReady={state.ready}
            sendLabel={isLast ? th.exam.keypadToReview : th.exam.keypadNext}
            onKey={(key) => onDraft(pressKey(draft, item, key))}
            onSend={() => onGo(index + 1)}
          />
        </div>
      </div>
    </div>
  );
}

const CHIP: Record<ItemState, string> = {
  answered: 'border-2 border-brand bg-brand-soft font-hand text-brand',
  partial: 'border-2 border-dashed border-cta-line bg-cta/30 text-ink',
  blank: 'border border-line bg-surface text-muted',
};

function ExamReview({
  items,
  drafts,
  onJump,
  onBack,
  onSubmit,
}: {
  items: readonly Item[];
  drafts: readonly Draft[];
  onJump(index: number): void;
  onBack(): void;
  onSubmit(): void;
}) {
  const states = items.map((item, index) => itemState(item, drafts[index]));
  const answered = states.filter((state) => state === 'answered').length;
  const open = items.length - answered;
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-4 px-5 pt-6">
      <h1 className="text-2xl leading-snug font-semibold">
        <span className="marker">{th.exam.reviewTitle}</span>
      </h1>
      <p className="font-medium">
        {fillTokens(th.exam.answered, { n: String(answered), total: String(items.length) })}
      </p>
      <ol className="grid grid-cols-5 gap-2">
        {states.map((state, index) => (
          <li key={index}>
            <button
              type="button"
              onClick={() => onJump(index)}
              aria-label={fillTokens(th.exam.itemLabel, {
                n: String(index + 1),
                state: th.exam.state[state],
              })}
              className={`flex h-12 w-full touch-manipulation items-center justify-center rounded-xl text-lg font-semibold tabular-nums focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${CHIP[state]}`}
            >
              {index + 1}
            </button>
          </li>
        ))}
      </ol>
      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
        {(['answered', 'partial', 'blank'] as const).map((state) => (
          <li key={state} className="flex items-center gap-1.5">
            <span aria-hidden className={`inline-block size-4 rounded ${CHIP[state]}`} />
            {th.exam.state[state]}
          </li>
        ))}
      </ul>
      {open > 0 && (
        <p className="text-sm text-warn">{fillTokens(th.exam.blankWarn, { n: String(open) })}</p>
      )}
      <footer className="sticky bottom-0 -mx-5 mt-auto flex flex-col gap-2 border-t border-line bg-canvas/95 px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-sm">
        <Button className="w-full" onClick={onSubmit}>
          {th.exam.submit}
        </Button>
        <Button variant="secondary" className="w-full" onClick={onBack}>
          {th.exam.backToItems}
        </Button>
      </footer>
    </main>
  );
}

/** The question again, as the result shows it: no heading, since the page has twenty of them. */
function Question({ item }: { item: Item }) {
  const { Givens, Prompt } = componentsOf(item.ref.topic);
  return (
    <div className="flex flex-col gap-2">
      <div className="font-sans font-medium">
        {Prompt ? <Prompt item={item} /> : packOf(item.ref.topic).copy.prompt(item)}
      </div>
      <Givens item={item} />
    </div>
  );
}

function ResultItem({
  topic,
  response,
  onClip,
}: {
  topic: TopicId;
  response: MarkedResponse;
  /** Plays the narrated clip of this item's worked solution, when the pack has one. */
  onClip?: () => void;
}) {
  const pack = packOf(topic);
  const { item, answer, classification, correct, itemNo } = response;
  const tokens = pack.tokens(item, answer ?? undefined, { revealAllowed: true });
  const affix = componentsOf(topic).answerAffix?.(item);
  const mistake = classification?.type === 'misconception' ? classification.id : null;
  const note = mistake
    ? pack.copy.misconceptionHint(mistake)
    : classification?.type === 'slip'
      ? pack.copy.slip(classification.cell)
      : null;
  return (
    <li className="flex flex-col gap-2 border-t border-line py-4">
      <p className="flex items-center gap-2">
        {correct ? (
          <CheckIcon className="size-5 shrink-0 text-good" />
        ) : (
          <CrossIcon className="size-5 shrink-0 text-warn" />
        )}
        <span className="font-semibold">{fillTokens(th.exam.item, { n: String(itemNo) })}</span>
        <span className="truncate text-sm text-muted">{skillOf(item.ref.skill).nameTh}</span>
      </p>
      <Question item={item} />
      <p className="text-sm">
        <span className="text-muted">{th.exam.yours} </span>
        {tokens.studentAnswer ? (
          <span
            className={`font-hand text-lg ${correct ? 'text-brand' : 'text-warn line-through'}`}
          >
            {withAffix(tokens.studentAnswer, affix)}
          </span>
        ) : (
          <span className="text-muted">{th.exam.none}</span>
        )}
      </p>
      {!correct && tokens.correctAnswer && (
        <p className="text-sm">
          <span className="text-muted">{th.exam.right} </span>
          <span className="font-matrix font-semibold">
            {withAffix(tokens.correctAnswer, affix)}
          </span>
        </p>
      )}
      {mistake && (
        <p className="text-sm font-semibold text-warn">
          {fillTokens(th.exam.mistake, { m: pack.copy.misconceptionShort(mistake) })}
        </p>
      )}
      {note && <p className="font-hand text-sm leading-relaxed text-muted">{note}</p>}
      <details className="rounded-xl border border-line bg-surface">
        <summary className="flex min-h-11 cursor-pointer touch-manipulation items-center px-3 text-sm font-medium text-brand">
          {th.exam.showWorked}
        </summary>
        {onClip && (
          <div className="border-t border-line px-3 pt-3">
            <Button variant="secondary" size="compact" className="w-full text-sm" onClick={onClip}>
              <PlayIcon className="size-4" />
              {th.exam.playWorked}
            </Button>
          </div>
        )}
        <ol className="flex flex-col gap-1 border-t border-line px-3 py-2">
          {pack.workedSteps(item).map((line, index) => (
            <li key={index} className="flex flex-col">
              {line.text && <p className="text-sm text-muted">{line.text}</p>}
              <LazyFormula latex={line.latex} />
            </li>
          ))}
        </ol>
      </details>
    </li>
  );
}

function ExamResult({
  exam,
  topic,
  set,
  items,
  progress,
  onRetake,
}: {
  exam: TopicExam;
  topic: TopicId;
  set: string;
  items: readonly Item[];
  progress: ExamProgress;
  onRetake(): void;
}) {
  const marked = exam.mark(set, answersOf(items, progress.drafts));
  // One clip plays at a time, over the page; the exam keeps no record of it (it stays on this device).
  const [clip, setClip] = useState<{ spec: SceneSpec; title: string } | null>(null);
  const score = marked.filter(({ correct }) => correct).length;
  const review = [
    ...new Set(marked.filter(({ correct }) => !correct).map(({ item }) => item.ref.skill)),
  ];
  const next = exam.sets[exam.sets.indexOf(set) + 1];
  const took = minutesBetween(progress.startedAt, progress.submittedAt ?? progress.startedAt);
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-lg flex-col px-5 pt-6">
      <p className="text-sm text-muted">
        {th.exam.title} · {fillTokens(th.test.topic, { topic: packOf(topic).titleTh })}
      </p>
      <h1 className="text-2xl leading-snug font-semibold">
        {fillTokens(th.exam.resultTitle, { set })}
      </h1>
      <p className="mt-3 flex items-baseline gap-2">
        <span className="sr-only">
          {fillTokens(th.report.scoreLabel, { score: String(score), total: String(items.length) })}
        </span>
        <span aria-hidden className="font-matrix leading-none font-semibold tabular-nums">
          <span className="text-5xl">{score}</span>
          <span className="text-2xl text-muted">/{items.length}</span>
        </span>
        <span aria-hidden className="text-sm text-muted">
          {th.report.points}
        </span>
      </p>
      <p className="mt-2 text-sm text-muted">
        {fillTokens(th.exam.took, { min: String(took) })}
        {' · '}
        {th.exam.marking}
      </p>

      <section className="mt-4 flex flex-col gap-2 border-t border-line pt-4">
        <h2 className="font-display text-lg">{th.exam.review}</h2>
        {review.length === 0 ? (
          <p className="font-hand text-brand">{th.exam.reviewNone}</p>
        ) : (
          <ul className="flex flex-wrap gap-1.5">
            {review.map((skill) => (
              <li
                key={skill}
                className="rounded-full border border-line bg-surface px-3 py-0.5 text-sm"
              >
                {skillOf(skill).nameTh}
              </li>
            ))}
          </ul>
        )}
      </section>

      <ol className="mt-4 flex flex-col">
        {marked.map((response) => (
          <ResultItem
            key={response.itemNo}
            topic={topic}
            response={response}
            onClip={
              exam.workedClip
                ? () =>
                    setClip({
                      spec: exam.workedClip!(
                        set,
                        response.itemNo,
                        response.item,
                        response.correct ? undefined : (response.answer ?? undefined),
                      ),
                      title: fillTokens(th.exam.clipTitle, { n: String(response.itemNo) }),
                    })
                : undefined
            }
          />
        ))}
      </ol>

      {clip && (
        <LazyScene
          modal
          spec={clip.spec}
          title={clip.title}
          onView={() => {}}
          onDone={() => setClip(null)}
        />
      )}

      <footer className="sticky bottom-0 -mx-5 mt-auto flex flex-col gap-2 border-t border-line bg-canvas/95 px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-sm">
        {next && (
          <LinkButton href={`/exam/${next}`} className="w-full">
            {fillTokens(th.exam.nextSet, { set: next })}
          </LinkButton>
        )}
        <div className="grid grid-cols-2 gap-2">
          <LinkButton href="/exam" variant="secondary" size="compact" className="text-sm">
            {th.exam.allSets}
          </LinkButton>
          <Button variant="secondary" size="compact" className="text-sm" onClick={onRetake}>
            {th.exam.retake}
          </Button>
        </div>
      </footer>
    </main>
  );
}
