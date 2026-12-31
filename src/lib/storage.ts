import type { AnswersByType, BriefType, ConstructorArg, Draft } from './types';
import { emptyDraft } from './types';
import { questionsFor } from './questions';
import { findTemplate } from './templates';

const key = (type: BriefType) => `briefsmith.draft.${type}`;

export const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const readArgs = (value: unknown): ConstructorArg[] =>
  Array.isArray(value)
    ? value.filter(isRecord).map((arg) => ({
        type: typeof arg.type === 'string' ? arg.type : '',
        value: typeof arg.value === 'string' ? arg.value : '',
        ...(arg.custom === true && { custom: true }),
      }))
    : [];

/** Keeps only known answers of the right type. The rest stay empty. */
export function readAnswers<T extends BriefType>(
  type: T,
  stored: Record<string, unknown>,
): AnswersByType[T] {
  const answers = emptyDraft(type).answers as unknown as Record<string, unknown>;
  for (const [name, initial] of Object.entries(answers)) {
    const value = stored[name];
    if (name === 'args') answers[name] = readArgs(value);
    else if (typeof value === typeof initial) answers[name] = value;
  }
  return answers as unknown as AnswersByType[T];
}

/** Rebuilds a draft from stored data, keeping only known fields of the right type. */
export function parseDraft(type: BriefType, raw: string | null): Draft {
  const draft = emptyDraft(type);
  if (!raw) return draft;
  let stored: unknown;
  try {
    stored = JSON.parse(raw);
  } catch {
    return draft;
  }
  if (!isRecord(stored) || !isRecord(stored.answers)) return draft;
  draft.answers = readAnswers(type, stored.answers);
  const last = questionsFor(type).length - 1;
  if (Number.isInteger(stored.step)) {
    draft.step = Math.min(Math.max(stored.step as number, 0), last);
  }
  if (typeof stored.edited === 'string') draft.edited = stored.edited;
  if (typeof stored.editedFrom === 'string') draft.editedFrom = stored.editedFrom;
  if (typeof stored.template === 'string' && findTemplate(stored.template)) {
    draft.template = stored.template;
  }
  return draft;
}

export function loadDraft(type: BriefType): Draft {
  try {
    return parseDraft(type, window.localStorage.getItem(key(type)));
  } catch {
    return emptyDraft(type);
  }
}

/** Returns false when the browser refuses to store the draft. */
export function saveDraft(draft: Draft): boolean {
  try {
    window.localStorage.setItem(key(draft.type), JSON.stringify(draft));
    return true;
  } catch {
    return false;
  }
}

export function removeDraft(type: BriefType): void {
  try {
    window.localStorage.removeItem(key(type));
  } catch {
    // Nothing was stored, so there is nothing to remove.
  }
}

export function canStore(): boolean {
  const probe = 'briefsmith.probe';
  try {
    window.localStorage.setItem(probe, probe);
    window.localStorage.removeItem(probe);
    return true;
  } catch {
    return false;
  }
}
