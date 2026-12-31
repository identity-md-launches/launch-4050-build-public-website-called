import type { KeyboardEvent, ReactNode } from 'react';
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { briefSections, briefText } from '../lib/brief';
import { runChecks } from '../lib/checks';
import { isTouched, openFields, questionsFor } from '../lib/questions';
import { reveal } from '../lib/reveal';
import { formatCount } from '../lib/text';
import { useFollowBrief } from '../lib/useFollowBrief';
import type { Subject } from '../lib/types';
import { LIMITS, TYPE_NAMES } from '../lib/types';
import { BriefView } from './BriefView';
import { Dialog } from './Dialog';
import type { Patch, Warnings } from './QuestionFields';
import { QuestionFields } from './QuestionFields';

interface WorkspaceProps {
  subject: Subject;
  step: number;
  onStep: (step: number) => void;
  onChange: (patch: Patch) => void;
  /** Button shown in place of Next on the last question. */
  finish: ReactNode;
  /** Button shown in place of Back on the first question. */
  leave?: ReactNode;
  /** The preview on Home sits inside the page, so its buttons are not fixed to the screen. */
  embedded?: boolean;
  /** Missing on Home, where the preview never warns about an empty answer. */
  warnings?: Warnings;
  /** Extra line above the brief. */
  notice?: ReactNode;
}

/** Puts focus on the question. A phone gets the heading, so its keyboard stays closed. */
function focusQuestion(root: HTMLElement | null) {
  const typing = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const field =
    root?.querySelector<HTMLElement>('[data-field]:checked') ??
    root?.querySelector<HTMLElement>('[data-field]');
  const target = typing ? field : root?.querySelector<HTMLElement>('[data-question]');
  target?.focus({ preventScroll: true });
}

export function Workspace(props: WorkspaceProps) {
  const { subject, step, onStep, onChange, finish, leave, embedded = false } = props;
  const { warnings, notice } = props;
  const questions = questionsFor(subject.type);
  const question = questions[step] ?? questions[0]!;
  const sections = useMemo(() => briefSections(subject), [subject]);
  const text = useMemo(() => briefText(subject), [subject]);
  const unfinished = useMemo(
    () => new Set(runChecks(subject, text).flatMap((c) => (c.level === 'fix' ? [c.step] : []))),
    [subject, text],
  );
  const [sheetOpen, setSheetOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const stepsRef = useRef<HTMLElement>(null);
  const briefRef = useFollowBrief(sections);
  const titleId = useId();
  const exampleId = useId();

  // Direction decides which way the next question slides in. The first one is simply there.
  const [shown, setShown] = useState({ step, moved: false, back: false });
  if (shown.step !== step) setShown({ step, moved: true, back: step < shown.step });

  const mounted = useRef(false);
  useEffect(() => {
    if (mounted.current || !embedded) focusQuestion(rootRef.current);
    if (mounted.current && !embedded) window.scrollTo(0, 0);
    mounted.current = true;
  }, [step, embedded]);

  // The step list scrolls on its own in a short window, so it follows the current step.
  useLayoutEffect(() => {
    const current = stepsRef.current?.querySelector('[aria-current="step"]');
    if (current) reveal(stepsRef.current!, current.getBoundingClientRect());
  }, [step]);

  const isLast = step === questions.length - 1;
  const count = `${formatCount(text.length)} of ${formatCount(LIMITS[subject.type])}`;
  const Heading = embedded ? 'h2' : 'h1';

  /** An empty answer never blocks Next. Its warning waits for the person to come back. */
  const next = () => {
    warnings?.add(openFields(question, subject));
    onStep(step + 1);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== 'Enter' || isLast || event.nativeEvent.isComposing) return;
    const { target } = event;
    const singleLine = target instanceof HTMLInputElement && target.type === 'text';
    const shortcut = target instanceof HTMLTextAreaElement && (event.ctrlKey || event.metaKey);
    if (question.id === 'args' || !(singleLine || shortcut)) return;
    event.preventDefault();
    next();
  };

  return (
    <div ref={rootRef} className="panel workspace" data-embedded={embedded || undefined}>
      <nav ref={stepsRef} className="steps" aria-label={`${TYPE_NAMES[subject.type]} questions`}>
        <ol>
          {questions.map((item, index) => {
            const state = unfinished.has(index)
              ? 'open'
              : isTouched(item, subject)
                ? 'done'
                : 'optional';
            const status = { done: 'answered', open: 'needs an answer', optional: 'optional' }[state];
            return (
              <li key={item.id}>
                <button
                  type="button"
                  className="step"
                  data-state={state}
                  aria-current={index === step ? 'step' : undefined}
                  onClick={() => onStep(index)}
                >
                  <span className="step-mark" aria-hidden="true" />
                  {item.short}
                  <span className="visually-hidden">, {status}</span>
                </button>
              </li>
            );
          })}
        </ol>
      </nav>

      <section className="question" aria-labelledby={titleId}>
        <div className="progress">
          <p className="small muted">
            Question {step + 1} of {questions.length}
          </p>
          <div className="progress-track" aria-hidden="true">
            <div
              className="progress-fill"
              style={{ transform: `scaleX(${(step + 1) / questions.length})` }}
            />
          </div>
        </div>
        <div
          key={question.id}
          className={shown.moved ? 'question-body enter-side' : 'question-body'}
          data-back={shown.back || undefined}
          onKeyDown={onKeyDown}
        >
          <div className="stack-8">
            <Heading id={titleId} className="title question-title" tabIndex={-1} data-question>
              {question.title}
            </Heading>
            <p id={exampleId} className="muted">
              <span className="text">{question.required ? 'Required.' : 'Optional.'}</span>{' '}
              Example: {question.example}
            </p>
          </div>
          <QuestionFields
            question={question}
            subject={subject}
            titleId={titleId}
            exampleId={exampleId}
            warnings={warnings}
            onChange={onChange}
          />
        </div>
        <div className="dock">
          <button type="button" className="brief-row" onClick={() => setSheetOpen(true)}>
            Your brief
            <span className="small muted">{count}</span>
          </button>
          <div className="dock-buttons">
            {step === 0 ? (
              (leave ?? (
                <button type="button" className="button button-secondary" disabled>
                  Back
                </button>
              ))
            ) : (
              <button
                type="button"
                className="button button-secondary"
                onClick={() => onStep(step - 1)}
              >
                Back
              </button>
            )}
            {isLast ? (
              finish
            ) : (
              <button type="button" className="button button-primary" onClick={next}>
                Next
              </button>
            )}
          </div>
        </div>
      </section>

      <section className="live-brief" aria-label="Your brief">
        <div className="live-brief-head">
          <p className="label">Your brief</p>
          <p className="small muted">{count} characters</p>
        </div>
        {notice}
        <div
          ref={briefRef}
          className="live-brief-text"
          tabIndex={0}
          role="group"
          aria-label="Brief text"
        >
          <BriefView sections={sections} />
        </div>
      </section>

      {sheetOpen && (
        <Dialog title="Your brief" shape="sheet" onClose={() => setSheetOpen(false)}>
          <p className="small muted">{count} characters</p>
          {notice}
          <div className="sheet-text" tabIndex={0} role="group" aria-label="Brief text">
            <BriefView sections={sections} />
          </div>
          <button
            type="button"
            className="button button-secondary"
            onClick={() => setSheetOpen(false)}
          >
            Close brief
          </button>
        </Dialog>
      )}
    </div>
  );
}
