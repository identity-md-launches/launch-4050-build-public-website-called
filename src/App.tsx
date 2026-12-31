import { useEffect, useMemo, useRef, useState } from 'react';
import { Backdrop } from './components/Backdrop';
import { BugLink } from './components/BugLink';
import type { Patch } from './components/QuestionFields';
import type { Route } from './lib/router';
import { settledFields } from './lib/questions';
import { buildHash, go, guideHash, homeHash, parseHash, replace, useHash } from './lib/router';
import { canStore, loadDraft, removeDraft, saveDraft } from './lib/storage';
import type { Template } from './lib/templates';
import { templateDraft } from './lib/templates';
import type { BriefType, Draft } from './lib/types';
import { emptyDraft, hasAnswers } from './lib/types';
import { Build } from './pages/Build';
import { Guide } from './pages/Guide';
import { Home } from './pages/Home';
import { Review } from './pages/Review';
import { Shared } from './pages/Shared';

const noWarnings = (): Record<BriefType, ReadonlySet<string>> => ({
  website: new Set(),
  contract: new Set(),
});

const pageTitle = (route: Route): string => {
  switch (route.page) {
    case 'home':
      return 'Briefsmith: write a clear build request for IMD';
    case 'guide':
      return 'Guide to clear briefs | Briefsmith';
    case 'build':
      return route.type === 'website'
        ? 'Website brief | Briefsmith'
        : 'Smart contract brief | Briefsmith';
    case 'review':
      return 'Review your brief | Briefsmith';
    case 'shared':
      return 'A shared brief | Briefsmith';
  }
};

export function App() {
  const hash = useHash();
  const [drafts, setDrafts] = useState<Record<BriefType, Draft>>(() => ({
    website: loadDraft('website'),
    contract: loadDraft('contract'),
  }));
  const [storageOk, setStorageOk] = useState(canStore);

  // Review without a draft goes to Home, which says why. Deleting a draft on Review also ends
  // here, and needs no explanation.
  const asked = useMemo(() => parseHash(hash), [hash]);
  const noDraft = asked.page === 'review' && !hasAnswers(drafts[asked.type]);
  const route: Route = noDraft ? { page: 'home' } : asked;
  const [nothingToReview, setNothingToReview] = useState(false);
  const lastRoute = useRef(route);
  useEffect(() => {
    const last = lastRoute.current;
    lastRoute.current = route;
    if (asked.page === 'review' && noDraft) {
      setNothingToReview(!(last.page === 'review' && last.type === asked.type));
      replace(homeHash);
    } else if (route.page !== 'home') {
      setNothingToReview(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [asked, noDraft]);

  // An unknown template link is Home, so its address should say so too.
  useEffect(() => {
    if (asked.page === 'home' && 'template' in asked && !asked.template) replace(homeHash);
  }, [asked]);

  const update = (type: BriefType, change: (draft: Draft) => Draft) => {
    const next = change(drafts[type]);
    setDrafts((current) => ({ ...current, [type]: next }));
    setStorageOk(saveDraft(next));
  };

  // Remember the question, so the draft reopens where it was left.
  const buildType = route.page === 'build' ? route.type : null;
  const buildStep = route.page === 'build' ? route.step : 0;
  useEffect(() => {
    if (!buildType) return;
    const draft = { ...drafts[buildType], step: buildStep };
    setDrafts((current) => ({ ...current, [buildType]: { ...current[buildType], step: buildStep } }));
    if (hasAnswers(draft)) setStorageOk(saveDraft(draft));
    // Only a change of question matters here. Answers are saved as they are typed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [buildType, buildStep]);

  // A new page starts at the top, with focus on its heading. The builder moves its own focus.
  const { page } = route;
  const firstPage = useRef(true);
  useEffect(() => {
    document.title = pageTitle(route);
    if (firstPage.current) {
      firstPage.current = false;
      return;
    }
    window.scrollTo(0, 0);
    document.querySelector<HTMLElement>('[data-page-title]')?.focus({ preventScroll: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, buildType]);

  // Required fields that were left empty, kept while the site is open.
  const [warned, setWarned] = useState(noWarnings);
  const warn = (type: BriefType) => (keys: string[]) => {
    if (keys.every((key) => warned[type].has(key))) return;
    setWarned((all) => ({ ...all, [type]: new Set([...all[type], ...keys]) }));
  };

  const patchAnswers = (type: BriefType) => (patch: Patch) => {
    update(type, (draft) => ({ ...draft, answers: { ...draft.answers, ...patch } }) as Draft);
    const settled = settledFields(type, patch);
    if (settled.some((key) => warned[type].has(key))) {
      setWarned((all) => ({
        ...all,
        [type]: new Set([...all[type]].filter((key) => !settled.includes(key))),
      }));
    }
  };

  // Counts template starts, so the builder opens afresh even when it is already on screen.
  const [starts, setStarts] = useState(0);
  const startFrom = (template: Template) => {
    const { type } = template;
    update(type, () => templateDraft(template));
    setWarned((all) => ({ ...all, [type]: new Set() }));
    setStarts((count) => count + 1);
    window.scrollTo(0, 0);
    go(buildHash(type, 0));
  };

  const reset = (type: BriefType) => {
    removeDraft(type);
    setDrafts((current) => ({ ...current, [type]: emptyDraft(type) }));
    setWarned((all) => ({ ...all, [type]: new Set() }));
  };

  return (
    <>
      <a
        className="skip-link"
        href="#main"
        onClick={(event) => {
          // The address holds the page, so move focus without changing it.
          event.preventDefault();
          document
            .querySelector<HTMLElement>('#main [data-page-title], #main [data-question]')
            ?.focus();
        }}
      >
        Skip to content
      </a>
      <Backdrop mode={page === 'home' ? 'bright' : 'dim'} />
      <header className="site-header">
        <a className="wordmark" href={homeHash}>
          Briefsmith
        </a>
        <nav aria-label="Main">
          <a className="nav-link" href={guideHash} aria-current={page === 'guide' ? 'page' : undefined}>
            Guide
          </a>
        </nav>
      </header>

      {route.page === 'home' && (
        <Home
          website={drafts.website}
          contract={drafts.contract}
          nothingToReview={nothingToReview}
          linked={route.template}
          onCloseLinked={() => replace(homeHash)}
          onUse={startFrom}
        />
      )}
      {route.page === 'guide' && <Guide />}
      {route.page === 'build' && (
        <Build
          key={`${route.type}-${starts}`}
          type={route.type}
          drafts={drafts}
          step={route.step}
          storageOk={storageOk}
          warnings={{ shown: warned[route.type], add: warn(route.type) }}
          onUse={startFrom}
          onChange={patchAnswers(route.type)}
        />
      )}
      {route.page === 'review' && (
        <Review
          key={route.type}
          draft={drafts[route.type]}
          storageOk={storageOk}
          onEdit={(edited, editedFrom) =>
            update(route.type, (draft) => ({ ...draft, edited, editedFrom }))
          }
          onReset={() => reset(route.type)}
        />
      )}
      {route.page === 'shared' && <Shared key={route.data} data={route.data} />}

      <footer className="site-footer small" data-docked={page === 'build' || undefined}>
        <p>Independent tool. Not affiliated with IMD.</p>
        <p>{storageOk ? 'Drafts stay in this browser.' : 'Drafts are not saved in this browser.'}</p>
        <div className="footer-report">
          <BugLink />
        </div>
      </footer>
    </>
  );
}
