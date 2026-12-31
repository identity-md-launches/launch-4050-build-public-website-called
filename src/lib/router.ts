import { useSyncExternalStore } from 'react';
import type { BriefType } from './types';
import { questionsFor } from './questions';
import type { Template } from './templates';
import { findTemplate } from './templates';

export type Route =
  | { page: 'home'; template?: Template }
  | { page: 'guide' }
  | { page: 'build'; type: BriefType; step: number }
  | { page: 'review'; type: BriefType }
  | { page: 'shared'; data: string };

const isType = (value: string | undefined): value is BriefType =>
  value === 'website' || value === 'contract';

/** Reads a hash such as "#/build/website/3". Anything unknown is Home. */
export function parseHash(hash: string): Route {
  const [page, type, step] = hash.replace(/^#?\/?/, '').split('/');
  if (page === 'guide') return { page };
  if (page === 'shared') return { page, data: type ?? '' };
  if (page === 'template') return { page: 'home', template: findTemplate(type) };
  if (page === 'review' && isType(type)) return { page, type };
  if (page === 'build' && isType(type)) {
    const count = questionsFor(type).length;
    const number = Math.trunc(Number(step ?? 1)) || 1;
    return { page, type, step: Math.min(Math.max(number, 1), count) - 1 };
  }
  return { page: 'home' };
}

/** The public address. Copied links always point here. */
export const SITE_URL = 'https://briefsmith.imd.site/';

export const homeHash = '#/';
export const guideHash = '#/guide';
export const buildHash = (type: BriefType, step: number) => `#/build/${type}/${step + 1}`;
export const templateLink = (id: string) => `${SITE_URL}#/template/${id}`;
export const reviewHash = (type: BriefType) => `#/review/${type}`;

export const go = (hash: string) => {
  window.location.hash = hash;
};

/** Changes the page without adding to the browser history. */
export const replace = (hash: string) => {
  window.history.replaceState(null, '', hash);
  window.dispatchEvent(new HashChangeEvent('hashchange'));
};

const subscribe = (onChange: () => void) => {
  window.addEventListener('hashchange', onChange);
  return () => window.removeEventListener('hashchange', onChange);
};

export const useHash = () => useSyncExternalStore(subscribe, () => window.location.hash);
