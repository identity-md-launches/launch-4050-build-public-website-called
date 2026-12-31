import { useState } from 'react';
import type { Patch, Warnings } from '../components/QuestionFields';
import { StorageNotice } from '../components/StorageNotice';
import { TemplateNotice } from '../components/TemplateNotice';
import { Templates } from '../components/Templates';
import { Workspace } from '../components/Workspace';
import { openFields, questionsFor } from '../lib/questions';
import { buildHash, go, homeHash, reviewHash } from '../lib/router';
import type { Template } from '../lib/templates';
import type { BriefType, Draft } from '../lib/types';
import { hasAnswers } from '../lib/types';

interface BuildProps {
  type: BriefType;
  drafts: Record<BriefType, Draft>;
  step: number;
  storageOk: boolean;
  warnings: Warnings;
  onChange: (patch: Patch) => void;
  onUse: (template: Template) => void;
}

export function Build(props: BuildProps) {
  const { type, drafts, step, storageOk, warnings, onChange, onUse } = props;
  const draft = drafts[type];
  const [picking, setPicking] = useState(false);

  // Decided when a question opens, so the line does not vanish at the first typed letter.
  const [opened, setOpened] = useState({ step, blank: !hasAnswers(draft) });
  if (opened.step !== step) {
    setOpened({ step, blank: !hasAnswers(draft) });
    setPicking(false);
  }
  const first = step === 0;
  // Without storage the answers are not saved, and the storage notice already says so.
  const scratch = first && opened.blank && !draft.template && storageOk;

  return (
    <main
      id="main"
      className="work-page work-page-docked"
      data-picker={first || undefined}
      data-note={scratch || !!draft.template || undefined}
    >
      {!storageOk && <StorageNotice />}
      {first && (
        <div className="picker">
          <button
            type="button"
            className="button button-secondary picker-toggle"
            aria-expanded={picking}
            aria-controls={picking ? 'template-list' : undefined}
            onClick={() => setPicking(!picking)}
          >
            Use a template
            <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true">
              <path d="M2 4l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="2" />
            </svg>
          </button>
          {picking && (
            <div id="template-list" className="enter">
              <Templates types={[type]} drafts={drafts} onUse={onUse} />
            </div>
          )}
        </div>
      )}
      {scratch && (
        <p className="small page-note">
          Starting from scratch. Your answers save as you go, or use a template above.
        </p>
      )}
      <TemplateNotice id={draft.template} />
      <Workspace
        subject={draft}
        step={step}
        onStep={(next) => go(buildHash(type, next))}
        onChange={onChange}
        warnings={warnings}
        leave={
          <a className="button button-secondary" href={homeHash}>
            Back
          </a>
        }
        finish={
          <a
            className="button button-primary"
            href={reviewHash(type)}
            onClick={() => warnings.add(openFields(questionsFor(type)[step]!, draft))}
          >
            Review brief
          </a>
        }
        notice={
          draft.edited !== null && (
            <p className="small muted">
              This is built from your answers. Review keeps the text you edited by hand until you
              replace it.
            </p>
          )
        }
      />
    </main>
  );
}
