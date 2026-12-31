import { useEffect, useMemo, useRef, useState } from 'react';
import { BugLink } from '../components/BugLink';
import { Checklist } from '../components/Checklist';
import { CopyLink } from '../components/CopyLink';
import { Dialog } from '../components/Dialog';
import { StorageNotice } from '../components/StorageNotice';
import { TemplateNotice } from '../components/TemplateNotice';
import { briefText } from '../lib/brief';
import { runChecks } from '../lib/checks';
import { copyText } from '../lib/copy';
import { buildHash, homeHash } from '../lib/router';
import { sharedLink } from '../lib/share';
import { fileName, formatCount } from '../lib/text';
import type { Draft } from '../lib/types';
import { LIMITS } from '../lib/types';

const IMD_LAUNCH_URL = 'https://explorer.imd.fun/launch';

interface ReviewProps {
  draft: Draft;
  storageOk: boolean;
  onEdit: (edited: string | null, editedFrom: string) => void;
  onReset: () => void;
}

export function Review({ draft, storageOk, onEdit, onReset }: ReviewProps) {
  const generated = useMemo(() => briefText(draft), [draft]);
  const text = draft.edited ?? generated;
  const limit = LIMITS[draft.type];
  const checks = useMemo(() => runChecks(draft, text), [draft, text]);
  const editorRef = useRef<HTMLTextAreaElement>(null);
  const [status, setStatus] = useState<{ ok: boolean; message: string } | null>(null);
  const [confirming, setConfirming] = useState<'reset' | 'rebuild' | null>(null);

  // The answers changed after a hand edit, so ask before replacing it.
  const answersChanged = draft.edited !== null && draft.editedFrom !== generated;
  const useGenerated = () => {
    onEdit(null, '');
    setStatus(null);
    setConfirming(null);
  };

  const copy = async () => {
    const copied = await copyText(text, () => editorRef.current);
    setStatus(
      copied
        ? { ok: true, message: 'Brief copied. Paste it into IMD.' }
        : {
            ok: false,
            message: 'Copying did not work. The text is selected, so copy it with your keyboard or menu.',
          },
    );
  };

  // The link is made before it is asked for. Some browsers only allow copying within the click.
  const readyLink = useRef<{ draft: Draft; link: string } | null>(null);
  useEffect(() => {
    let current = true;
    void sharedLink(draft).then(
      (link) => {
        if (current) readyLink.current = { draft, link };
      },
      () => undefined, // The button makes it again and shows the reason.
    );
    return () => {
      current = false;
    };
  }, [draft]);
  const shareLink = () =>
    readyLink.current?.draft === draft ? readyLink.current.link : sharedLink(draft);

  const download = () => {
    const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName(draft.answers.name);
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <main id="main" className="work-page">
      <div className="page-head">
        <h1 className="headline" tabIndex={-1} data-page-title>
          Review your brief
        </h1>
        <a className="button button-secondary" href={buildHash(draft.type, draft.step)}>
          Edit answers
        </a>
      </div>
      {!storageOk && <StorageNotice />}
      <TemplateNotice id={draft.template} />

      <div className="panel review">
        <section className="review-checks" aria-labelledby="checklist-title">
          <h2 id="checklist-title" className="title-small">
            Checklist
          </h2>
          <p className="small muted">
            Length and link checks read the text in the editor. All other checks read your builder
            answers.
          </p>
          <Checklist checks={checks} type={draft.type} />
        </section>

        <section className="review-editor" aria-labelledby="editor-title">
          <div className="editor-head">
            <h2 id="editor-title" className="title-small">
              <label htmlFor="brief-editor">Brief text</label>
            </h2>
            <p
              id="brief-count"
              className={text.length > limit ? 'small count count-over' : 'small count muted'}
            >
              {formatCount(text.length)} of {formatCount(limit)} characters
            </p>
          </div>
          <textarea
            ref={editorRef}
            id="brief-editor"
            className="input brief-editor"
            aria-describedby="brief-count"
            value={text}
            spellCheck
            onChange={(event) => {
              const next = event.target.value;
              setStatus(null);
              if (next === generated) onEdit(null, '');
              else onEdit(next, answersChanged ? draft.editedFrom : generated);
            }}
          />
          {draft.edited !== null && (
            <div className="edited-row enter">
              <p className="small muted">You edited this text by hand.</p>
              <button
                type="button"
                className="button button-quiet"
                onClick={() => setConfirming('rebuild')}
              >
                Rebuild from answers
              </button>
            </div>
          )}
          <div className="review-actions">
            <button type="button" className="button button-primary" onClick={copy}>
              Copy brief
            </button>
            <button type="button" className="button button-secondary" onClick={download}>
              Download .txt
            </button>
            <button
              type="button"
              className="button button-quiet"
              onClick={() => setConfirming('reset')}
            >
              Start over
            </button>
          </div>
          <p role="status" className={status && !status.ok ? 'small field-error' : 'small'}>
            {status?.message}
          </p>
          <div className="launch">
            <a
              className="button button-secondary"
              href={IMD_LAUNCH_URL}
              target="_blank"
              rel="noopener noreferrer"
            >
              Open IMD launch page
              <span className="visually-hidden"> in a new tab</span>
            </a>
            <p className="small muted">
              IMD runs the official check before you pay. A clean checklist here does not guarantee
              that IMD will accept the request or that the result will be safe.
            </p>
          </div>
          <div className="launch">
            <CopyLink
              key={text}
              className="button button-secondary"
              fieldLabel="Share link"
              link={shareLink}
              note={
                <p className="small muted">
                  Anyone with this link can read this brief. Remove private details first.
                  {draft.edited !== null &&
                    ' The link also holds your answers from the builder, so change those too.'}
                </p>
              }
            >
              Copy share link
            </CopyLink>
          </div>
          <div>
            <BugLink />
          </div>
        </section>
      </div>

      {confirming === null && answersChanged && (
        <Dialog
          title="Replace your edited brief?"
          onClose={() => onEdit(draft.edited, generated)}
        >
          <p className="muted">
            Your answers changed after you edited this text by hand. A new brief from your answers
            would remove those edits.
          </p>
          <div className="dialog-actions">
            <button
              type="button"
              className="button button-secondary"
              onClick={() => onEdit(draft.edited, generated)}
            >
              Keep my edits
            </button>
            <button type="button" className="button button-primary" onClick={useGenerated}>
              Replace with new brief
            </button>
          </div>
        </Dialog>
      )}

      {confirming === 'rebuild' && (
        <Dialog title="Rebuild from your answers?" onClose={() => setConfirming(null)}>
          <p className="muted">This removes the edits you made by hand.</p>
          <div className="dialog-actions">
            <button
              type="button"
              className="button button-secondary"
              onClick={() => setConfirming(null)}
            >
              Keep my edits
            </button>
            <button type="button" className="button button-primary" onClick={useGenerated}>
              Rebuild brief
            </button>
          </div>
        </Dialog>
      )}

      {confirming === 'reset' && (
        <Dialog title="Start over?" onClose={() => setConfirming(null)}>
          <p className="muted">
            This deletes your {draft.type === 'website' ? 'website' : 'smart contract'} answers and
            the brief. You cannot undo it.
          </p>
          <div className="dialog-actions">
            <button
              type="button"
              className="button button-secondary"
              onClick={() => setConfirming(null)}
            >
              Keep draft
            </button>
            <a className="button button-primary" href={homeHash} onClick={onReset}>
              Delete draft
            </a>
          </div>
        </Dialog>
      )}
    </main>
  );
}
