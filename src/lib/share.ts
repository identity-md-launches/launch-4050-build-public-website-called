import { briefText } from './brief';
import { SITE_URL } from './router';
import { isRecord, readAnswers } from './storage';
import { isBlank } from './text';
import type { Draft, Subject } from './types';

/** What a shared link holds: the answers, and the text if it was edited by hand. */
export type Shared = Subject & { edited: string | null };

/** Longest data in a link. Browsers and chat apps start to cut addresses beyond this. */
export const MAX_DATA = 32_000;
/** Largest size after unpacking, so a small link cannot expand into something huge. */
export const MAX_BYTES = 256 * 1024;

/** A reason that is written for the person, unlike other errors. */
export class LinkError extends Error {}

export const sharedText = (shared: Shared): string => shared.edited ?? briefText(shared);

/** "deflate" ends with a checksum, so a cut or changed link is noticed. */
const FORMAT = 'deflate';

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

const fromBase64Url = (data: string): Uint8Array<ArrayBuffer> =>
  Uint8Array.from(atob(data.replace(/-/g, '+').replace(/_/g, '/')), (char) => char.charCodeAt(0));

async function unpack(bytes: Uint8Array<ArrayBuffer>): Promise<string> {
  const reader = new Blob([bytes]).stream().pipeThrough(new DecompressionStream(FORMAT)).getReader();
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let text = '';
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return text + decoder.decode();
    size += value.byteLength;
    if (size > MAX_BYTES) {
      void reader.cancel().catch(() => undefined);
      throw new Error('too large');
    }
    text += decoder.decode(value, { stream: true });
  }
}

/** Packs a brief into the last part of a shared link. */
export async function encodeShared({ type, answers, edited }: Draft): Promise<string> {
  const given = Object.fromEntries(
    Object.entries(answers).filter(([, value]) => value !== '' && value !== false),
  );
  const json = JSON.stringify({ v: 1, type, answers: given, ...(edited !== null && { edited }) });
  const bytes = new TextEncoder().encode(json);
  if (bytes.byteLength > MAX_BYTES) throw new Error('too large');
  const packed = new Blob([bytes]).stream().pipeThrough(new CompressionStream(FORMAT));
  const data = toBase64Url(new Uint8Array(await new Response(packed).arrayBuffer()));
  if (data.length > MAX_DATA) throw new Error('too large');
  return data;
}

/** Reads a shared link. Returns null for anything damaged, oversized or empty. */
export async function decodeShared(data: string): Promise<Shared | null> {
  if (data.length > MAX_DATA || !/^[\w-]+$/.test(data)) return null;
  try {
    const stored: unknown = JSON.parse(await unpack(fromBase64Url(data)));
    if (!isRecord(stored) || stored.v !== 1 || !isRecord(stored.answers)) return null;
    const { type, edited = null } = stored;
    if (type !== 'website' && type !== 'contract') return null;
    if (edited !== null && typeof edited !== 'string') return null;
    const shared = { type, answers: readAnswers(type, stored.answers), edited } as Shared;
    return isBlank(sharedText(shared)) ? null : shared;
  } catch {
    return null;
  }
}

export async function sharedLink(draft: Draft): Promise<string> {
  if (isBlank(sharedText(draft))) throw new LinkError('The brief is empty. Add some text first.');
  if (typeof CompressionStream === 'undefined') {
    throw new LinkError('This browser cannot make share links. Use Copy brief instead.');
  }
  try {
    return `${SITE_URL}#/shared/${await encodeShared(draft)}`;
  } catch {
    throw new LinkError('This brief is too long for a link. Use Copy brief or Download .txt instead.');
  }
}
