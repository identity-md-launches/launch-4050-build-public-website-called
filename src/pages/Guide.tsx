import { BriefView } from '../components/BriefView';
import { briefSections } from '../lib/brief';
import { buildHash } from '../lib/router';
import { sampleContract, sampleWebsite, weakContract, weakWebsite } from '../lib/samples';
import type { BriefType, Subject } from '../lib/types';

interface GuideType {
  type: BriefType;
  title: string;
  weak: string;
  problems: string[];
  good: Subject;
  strengths: string[];
}

const TYPES: GuideType[] = [
  {
    type: 'website',
    title: 'Website briefs',
    weak: weakWebsite,
    problems: [
      '“Modern” and “professional” mean something different to everyone.',
      '“The usual pages” leaves the builder to guess what they are.',
      'The instructions are in a file instead of the brief.',
    ],
    good: { type: 'website', answers: sampleWebsite },
    strengths: [
      'Every page is named, with what is on it.',
      'Each visitor action can be tried and checked.',
      'It says what the site must never claim.',
    ],
  },
  {
    type: 'contract',
    title: 'Smart contract briefs',
    weak: weakContract,
    problems: [
      '“Later” and “a small fee” have no numbers.',
      '“The admin can fix things” could mean any power, including taking funds.',
      '“Make it secure” gives nobody a behavior to test.',
    ],
    good: { type: 'contract', answers: sampleContract },
    strengths: [
      'Every amount and duration is an exact number.',
      'It says who can withdraw, when, and that nobody has admin powers.',
      'Each test names an action and its expected result.',
    ],
  },
];

export function Guide() {
  return (
    <main id="main" className="guide">
      <div className="stack-16 guide-head">
        <h1 className="headline" tabIndex={-1} data-page-title>
          Compare good and weak briefs
        </h1>
        <p className="lead">
          A clear brief names each page, action and number. These example projects are fictional.
        </p>
      </div>

      {TYPES.map(({ type, title, weak, problems, good, strengths }) => (
        <section key={type} className="stack-24" aria-labelledby={`guide-${type}`}>
          <div className="page-head">
            <h2 id={`guide-${type}`} className="title">
              {title}
            </h2>
            <a className="button button-secondary" href={buildHash(type, 0)}>
              {type === 'website' ? 'Start a website brief' : 'Start a contract brief'}
            </a>
          </div>
          <div className="panel examples">
            <Example name="Weak example" notes={problems}>
              <pre className="brief">{weak}</pre>
            </Example>
            <Example name="Good example" notes={strengths}>
              <BriefView sections={briefSections(good)} />
            </Example>
          </div>
        </section>
      ))}

      <section className="stack-8 audit" aria-labelledby="audit-title">
        <h2 id="audit-title" className="title">
          Get a separate audit for real funds
        </h2>
        <p className="lead">
          Contracts that handle real funds need a separate professional audit. The security review
          that your brief asks for does not replace one.
        </p>
      </section>
    </main>
  );
}

function Example(props: { name: string; notes: string[]; children: React.ReactNode }) {
  return (
    <div className="example">
      <h3 className="title-small">{props.name}</h3>
      <ul className="example-notes">
        {props.notes.map((note) => (
          <li key={note}>{note}</li>
        ))}
      </ul>
      {props.children}
    </div>
  );
}
