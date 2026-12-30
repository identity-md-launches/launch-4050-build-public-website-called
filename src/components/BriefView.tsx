import { Fragment } from 'react';
import type { BriefSection } from '../lib/brief';
import { useNewcomers } from '../lib/useNewcomers';

export const blockKey = (heading: string, id: string) => `${heading}/${id}`;

/** The brief as plain text. A new line fades in once; typing inside it never restarts that. */
export function BriefView({ sections }: { sections: BriefSection[] }) {
  const enter = useNewcomers(
    sections.flatMap(({ heading, blocks }) => [
      heading,
      ...blocks.map(({ id }) => blockKey(heading, id)),
    ]),
  );
  if (sections.length === 0) {
    return <p className="muted">Your brief appears here as you answer.</p>;
  }
  return (
    <pre className="brief">
      {sections.map(({ heading, blocks }, index) => (
        <Fragment key={heading}>
          {index > 0 && '\n'}
          <strong className={`brief-heading ${enter(heading)}`}>{`${heading}\n`}</strong>
          {blocks.map(({ id, text }, position) => (
            <span
              key={id}
              className={`brief-block ${enter(blockKey(heading, id))}`}
              data-block={blockKey(heading, id)}
            >
              {position > 0 && '\n'}
              {`${text}\n`}
            </span>
          ))}
        </Fragment>
      ))}
    </pre>
  );
}
