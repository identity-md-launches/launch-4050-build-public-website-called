import { useEffect, useRef, useState } from 'react';
import { copyText } from '../lib/copy';
import { homeHash } from '../lib/router';
import type { Shared as SharedBrief } from '../lib/share';
import { decodeShared, sharedText } from '../lib/share';

/** A brief read from the link itself. Nothing here is saved, and drafts are not touched. */
export function Shared({ data }: { data: string }) {
  // Undefined while the link is being read, null when it cannot be.
  const [shared, setShared] = useState<SharedBrief | null | undefined>(undefined);
  const [status, setStatus] = useState<{ ok: boolean; message: string } | null>(null);
  const textRef = useRef<HTMLPreElement>(null);

  useEffect(() => {
    let current = true;
    void decodeShared(data).then((result) => {
      if (current) setShared(result);
    });
    return () => {
      current = false;
    };
  }, [data]);

  const copy = async (text: string) => {
    const copied = await copyText(text, () => textRef.current);
    setStatus(
      copied
        ? { ok: true, message: 'Brief copied.' }
        : {
            ok: false,
            message: 'Copying did not work. The text is selected, so copy it with your keyboard or menu.',
          },
    );
  };

  const text = shared ? sharedText(shared) : '';
  return (
    <main id="main" className="work-page shared">
      <h1 className="headline" tabIndex={-1} data-page-title>
        A shared brief
      </h1>
      <div role="status">
        {shared === null && <p className="lead text">This shared link could not be opened.</p>}
        {shared && (
          <p>
            Someone shared this {shared.type === 'website' ? 'website' : 'smart contract'} brief with
            you. Briefsmith has not checked it.
          </p>
        )}
      </div>
      {shared === null && (
        <>
          <p>It may be incomplete. Ask the person who sent it for a new link.</p>
          <a className="button button-primary" href={homeHash}>
            Go to Home
          </a>
        </>
      )}
      {shared && (
        <div className="panel shared-panel">
          <pre ref={textRef} className="brief">
            {text}
          </pre>
          <div className="shared-actions">
            <button type="button" className="button button-secondary" onClick={() => copy(text)}>
              Copy brief
            </button>
            <a className="button button-primary" href={homeHash}>
              Make your own brief
            </a>
            <p role="status" className={status && !status.ok ? 'small field-error' : 'small'}>
              {status?.message}
            </p>
          </div>
        </div>
      )}
    </main>
  );
}
