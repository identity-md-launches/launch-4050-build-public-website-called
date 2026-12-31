import type { ReactNode } from 'react';
import { useEffect, useId, useRef } from 'react';

interface DialogProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
  /** "sheet" rises from the bottom edge and fills most of a phone screen. "wide" fits a brief. */
  shape?: 'card' | 'sheet' | 'wide';
}

/** Native modal dialog: it traps focus, closes on Escape and gives focus back. */
export function Dialog({ title, onClose, children, shape = 'card' }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    const opener = document.activeElement;
    dialog.showModal();
    return () => {
      dialog.close();
      if (opener instanceof HTMLElement && opener !== document.body && opener.isConnected) {
        opener.focus();
      } else if (document.activeElement === document.body) {
        // Opened with the page, by a link. Start from the page's heading instead.
        document.querySelector<HTMLElement>('[data-page-title]')?.focus({ preventScroll: true });
      }
    };
  }, []);

  return (
    <dialog
      ref={ref}
      className={`dialog dialog-${shape}`}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="dialog-body">
        <h2 id={titleId} className="title">
          {title}
        </h2>
        {children}
      </div>
    </dialog>
  );
}
