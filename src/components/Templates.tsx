import { useState } from 'react';
import { briefSections } from '../lib/brief';
import { templateLink } from '../lib/router';
import type { Template } from '../lib/templates';
import { templatesFor } from '../lib/templates';
import type { BriefType, Draft } from '../lib/types';
import { hasAnswers } from '../lib/types';
import { BriefView } from './BriefView';
import { CopyLink } from './CopyLink';
import { Dialog } from './Dialog';

const GROUP_NAMES: Record<BriefType, string> = {
  website: 'Websites',
  contract: 'Contracts without a token',
};
const DRAFT_NAMES: Record<BriefType, string> = {
  website: 'website',
  contract: 'smart contract',
};

interface TemplatesProps {
  types: readonly BriefType[];
  drafts: Record<BriefType, Draft>;
  onUse: (template: Template) => void;
  /** A template link was opened, so its preview is open from the start. */
  linked?: Template;
  onCloseLinked?: () => void;
}

/** The templates of one type, or of both in named groups, with their preview and question. */
export function Templates({ types, drafts, onUse, linked, onCloseLinked }: TemplatesProps) {
  const [open, setOpen] = useState<{ template: Template; asking: boolean } | null>(null);
  const shown = open ?? (linked ? { template: linked, asking: false } : null);
  const grouped = types.length > 1;
  const Name = grouped ? 'h4' : 'h2';

  const close = () => {
    setOpen(null);
    if (linked) onCloseLinked?.();
  };

  const use = (template: Template) => {
    const draft = drafts[template.type];
    if (hasAnswers(draft) || draft.edited !== null) {
      setOpen({ template, asking: true });
      if (linked) onCloseLinked?.();
    } else {
      onUse(template);
    }
  };

  return (
    <>
      <div className="panel template-groups">
        {types.map((type) => (
          <div key={type} className="template-group">
            {grouped && <h3 className="title-small template-group-name">{GROUP_NAMES[type]}</h3>}
            <ul className="templates">
              {templatesFor(type).map((template) => (
                <li key={template.id} className="template" data-template={template.id}>
                  <div className="template-text">
                    <Name className="template-name">{template.name}</Name>
                    <p className="muted">{template.description}</p>
                  </div>
                  <div className="template-actions">
                    <button
                      type="button"
                      className="button button-secondary"
                      onClick={() => setOpen({ template, asking: false })}
                    >
                      Preview<span className="visually-hidden"> {template.name}</span>
                    </button>
                    <button
                      type="button"
                      className="button button-secondary"
                      onClick={() => use(template)}
                    >
                      Use template<span className="visually-hidden"> {template.name}</span>
                    </button>
                  </div>
                  <div className="template-link">
                    <CopyLink
                      className="text-link small"
                      fieldLabel={`Link to the ${template.name} template`}
                      link={() => templateLink(template.id)}
                    >
                      Copy template link
                      <span className="visually-hidden"> {template.name}</span>
                    </CopyLink>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      {shown && !shown.asking && (
        <Dialog
          key={`preview-${shown.template.id}`}
          title={shown.template.name}
          shape="wide"
          onClose={close}
        >
          <p className="muted">{shown.template.description}</p>
          <div className="dialog-text" tabIndex={0} role="group" aria-label="Brief text">
            <BriefView sections={briefSections(shown.template)} />
          </div>
          <div className="dialog-actions">
            <button type="button" className="button button-secondary" onClick={close}>
              Close preview
            </button>
            <button
              type="button"
              className="button button-primary"
              onClick={() => use(shown.template)}
            >
              Use template
            </button>
          </div>
        </Dialog>
      )}

      {shown?.asking && (
        <Dialog key="replace" title="Replace your current draft?" onClose={close}>
          <p className="muted">
            The {shown.template.name} example would replace your{' '}
            {DRAFT_NAMES[shown.template.type]} answers and any text you edited by hand. You cannot
            undo it. Your {DRAFT_NAMES[shown.template.type === 'website' ? 'contract' : 'website']}{' '}
            draft stays as it is.
          </p>
          <div className="dialog-actions">
            <button type="button" className="button button-secondary" onClick={close}>
              Keep draft
            </button>
            <button
              type="button"
              className="button button-primary"
              onClick={() => onUse(shown.template)}
            >
              Replace with template
            </button>
          </div>
        </Dialog>
      )}
    </>
  );
}
