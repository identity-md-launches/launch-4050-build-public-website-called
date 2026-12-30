import type { Patch } from '../components/QuestionFields';
import { StorageNotice } from '../components/StorageNotice';
import { Workspace } from '../components/Workspace';
import { buildHash, go, homeHash, reviewHash } from '../lib/router';
import type { Draft } from '../lib/types';

interface BuildProps {
  draft: Draft;
  step: number;
  storageOk: boolean;
  onChange: (patch: Patch) => void;
}

export function Build({ draft, step, storageOk, onChange }: BuildProps) {
  return (
    <main id="main" className="work-page work-page-docked">
      {!storageOk && <StorageNotice />}
      <Workspace
        subject={draft}
        step={step}
        onStep={(next) => go(buildHash(draft.type, next))}
        onChange={onChange}
        leave={
          <a className="button button-secondary" href={homeHash}>
            Back
          </a>
        }
        finish={
          <a className="button button-primary" href={reviewHash(draft.type)}>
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
