import type { BriefType, ConstructorArg, Draft } from './types';
import { emptyDraft } from './types';
import { questionsFor } from './questions';

const key = (type: BriefType) => `briefsmith.draft.${type}`;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const readArgs = (value: unknown): ConstructorArg[] =>
  Array.isArray(value)
    ? value.filter(isRecord).map((arg) => ({
        type: typeof arg.type === 'string' ? arg.type : '',
        value: typeof arg.value === 'string' ? arg.value : '',
        ...(arg.custom === true && { custom: true }),
      }))
    : [];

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
  const answers = draft.answers as unknown as Record<string, unknown>;
  for (const [name, initial] of Object.entries(answers)) {
    const value = stored.answers[name];
    if (name === 'args') answers[name] = readArgs(value);
    else if (typeof value === typeof initial) answers[name] = value;
  }
  const last = questionsFor(type).length - 1;
  if (Number.isInteger(stored.step)) {
    draft.step = Math.min(Math.max(stored.step as number, 0), last);
  }
  if (typeof stored.edited === 'string') draft.edited = stored.edited;
  if (typeof stored.editedFrom === 'string') draft.editedFrom = stored.editedFrom;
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
