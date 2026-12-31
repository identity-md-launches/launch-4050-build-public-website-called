import type { ReactNode } from 'react';
import { useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { copyText } from '../lib/copy';
import { LinkError } from '../lib/share';

interface CopyLinkProps {
  className: string;
  /** Text of the button. */
  children: ReactNode;
  /** Says what the field holds when the link has to be copied by hand. */
  fieldLabel: string;
  /** A link that is ready at once keeps the browser's permission to copy. */
  link: () => string | Promise<string>;
  note?: ReactNode;
}

interface Result {
  ok: boolean;
  message: string;
  /** Shown in a field, so it can be copied by hand. */
  link?: string;
}

const BY_HAND =
  'Copying did not work. The link is selected, so copy it with your keyboard or menu.';

/** Copies a link and says so. If the browser refuses, the link appears selected in a field. */
export function CopyLink({ className, children, fieldLabel, link, note }: CopyLinkProps) {
  const [result, setResult] = useState<Result | null>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const fieldRef = useRef<HTMLInputElement>(null);

  const copy = async () => {
    try {
      const made = link();
      const url = typeof made === 'string' ? made : await made;
      let byHand = false;
      const copied = await copyText(url, () => {
        byHand = true;
        flushSync(() => setResult({ ok: false, message: BY_HAND, link: url }));
        return fieldRef.current;
      });
      if (!copied) return;
      setResult({ ok: true, message: 'Link copied.' });
      if (byHand) buttonRef.current?.focus();
    } catch (error) {
      const message = error instanceof LinkError ? error.message : 'The link could not be made.';
      setResult({ ok: false, message });
    }
  };

  return (
    <>
      <button ref={buttonRef} type="button" className={className} onClick={copy}>
        {children}
      </button>
      <div className="copy-notes">
        {note}
        <p role="status" className={result && !result.ok ? 'small field-error' : 'small'}>
          {result?.message}
        </p>
      </div>
      {result?.link && (
        <input
          ref={fieldRef}
          className="input copy-field"
          type="text"
          readOnly
          aria-label={fieldLabel}
          value={result.link}
        />
      )}
    </>
  );
}
