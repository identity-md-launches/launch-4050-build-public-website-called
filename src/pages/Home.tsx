import { useState } from 'react';
import type { Patch } from '../components/QuestionFields';
import { Workspace } from '../components/Workspace';
import { buildHash, guideHash } from '../lib/router';
import { sampleWebsite } from '../lib/samples';
import type { Draft, Subject } from '../lib/types';
import { hasAnswers } from '../lib/types';

const STEPS = [
  ['Answer', 'Answer one plain question at a time. Your brief takes shape as you go.'],
  ['Review', 'Edit the full text. A checklist points out common problems and how to fix them.'],
  ['Copy to IMD', 'Copy the brief and paste it into IMD. You submit and pay there, not here.'],
] as const;

interface HomeProps {
  website: Draft;
  contract: Draft;
  /** The visitor asked for Review and landed here, because no question has an answer. */
  nothingToReview: boolean;
}

export function Home({ website, contract, nothingToReview }: HomeProps) {
  const saved = [
    hasAnswers(website) && 'Website',
    hasAnswers(contract) && 'Smart contract',
  ].filter(Boolean);

  return (
    <main id="main">
      <section className="hero">
        <h1 className="display" tabIndex={-1} data-page-title>
          Know what you’re asking for before you pay for it.
        </h1>
        <p className="lead">Answer a few questions. Get a clear brief for IMD.</p>
        <div className="hero-actions">
          <a className="button button-primary" href={buildHash('website', website.step)}>
            Website
          </a>
          <a className="button button-primary" href={buildHash('contract', contract.step)}>
            Smart contract
          </a>
        </div>
        <div className="hero-notes small">
          {nothingToReview && (
            <p role="status">Nothing to review yet. Answer at least one question first.</p>
          )}
          <p>Briefsmith covers websites and contracts without a token.</p>
          {saved.length > 0 && (
            <p>
              {saved.length === 2
                ? 'You have a draft of each. Both buttons continue where you stopped.'
                : `You have a draft. ${saved[0]} continues where you stopped.`}
            </p>
          )}
        </div>
      </section>

      <Preview />

      <section className="page-section" aria-labelledby="steps-title">
        <h2 id="steps-title" className="headline">
          From idea to brief
        </h2>
        <ol className="how">
          {STEPS.map(([name, text], index) => (
            <li key={name} className="stack-8">
              <h3 className="title-small">
                <span className="muted">{index + 1}</span> {name}
              </h3>
              <p className="muted">{text}</p>
            </li>
          ))}
        </ol>
        <p>
          <a className="text-link" href={guideHash}>
            Compare good and weak briefs
          </a>
        </p>
      </section>
    </main>
  );
}

/** The real builder, filled with an example. Changes here stay here and are never saved. */
function Preview() {
  const [answers, setAnswers] = useState(sampleWebsite);
  const [step, setStep] = useState(2);
  const subject: Subject = { type: 'website', answers };
  return (
    <section className="preview" aria-label="Preview of the builder">
      <Workspace
        embedded
        subject={subject}
        step={step}
        onStep={setStep}
        onChange={(patch: Patch) => setAnswers((current) => ({ ...current, ...patch }))}
        finish={
          <a className="button button-primary" href={buildHash('website', 0)}>
            Start your own
          </a>
        }
      />
      <p className="small muted preview-note">
        This is the real builder with an example in it. Try it. Nothing you type in this preview is
        saved.
      </p>
    </section>
  );
}
