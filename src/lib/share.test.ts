import { describe, expect, it } from 'vitest';
import { briefText } from './brief';
import { parseHash } from './router';
import { decodeShared, encodeShared, MAX_BYTES, MAX_DATA, sharedLink, sharedText } from './share';
import { templateDraft, templates } from './templates';
import type { Draft } from './types';
import { emptyDraft } from './types';

const named = (name: string, patch: Partial<Draft> = {}): Draft => {
  const draft = { ...emptyDraft('website'), ...patch } as Draft;
  draft.answers.name = name;
  return draft;
};
/** Packs anything the way a link does, to try contents the site never makes. */
const pack = async (content: string | Uint8Array<ArrayBuffer>) => {
  const packed = new Blob([content]).stream().pipeThrough(new CompressionStream('deflate'));
  const bytes = new Uint8Array(await new Response(packed).arrayBuffer());
  const binary = Array.from(bytes, (byte) => String.fromCharCode(byte)).join('');
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

describe('shared links', () => {
  it.each(templates.map((template) => [template.id, template] as const))('carries the %s brief', async (_, template) => {
    const link = await sharedLink(templateDraft(template));
    expect(link).toMatch(/^https:\/\/briefsmith\.imd\.site\/#\/shared\/[\w-]+$/);
    expect(link.length).toBeLessThan(5000);
    const route = parseHash(new URL(link).hash);
    expect(route.page).toBe('shared');
    const shared = await decodeShared((route as { data: string }).data);
    expect(shared).toEqual({ type: template.type, answers: template.answers, edited: null });
    expect(sharedText(shared!)).toBe(briefText(template));
  });

  it('keeps Unicode, markup and constructor values exactly', async () => {
    const text = 'Zoë 名前 مرحبا 👩‍🚀 e\u0301 \u{1F1EA}\u{1F1F8} <b>&amp;</b>\r\n\ttab “quotes” \ud800 end';
    const contract = emptyDraft('contract');
    Object.assign(contract.answers, { name: text, needsEth: true, args: [{ type: 'uint24', value: '7', custom: true }] });
    expect(await decodeShared(await encodeShared(contract))).toEqual({ type: 'contract', answers: contract.answers, edited: null });
    const shared = await decodeShared(await encodeShared(named('A', { edited: text })));
    expect(shared && sharedText(shared)).toBe(text);
  });

  it('leaves out what is not the brief', async () => {
    const data = await encodeShared(named('A', { step: 4, editedFrom: 'old', template: 'event', edited: 'new' }));
    expect(Object.keys((await decodeShared(data))!)).toEqual(['type', 'answers', 'edited']);
  });

  it('refuses damaged links', async () => {
    const good = await encodeShared(templateDraft(templates[0]!));
    const middle = good.length / 2;
    const flipped = good.slice(0, middle) + (good[middle] === 'A' ? 'B' : 'A') + good.slice(middle + 1);
    for (const bad of ['', 'abc', '%%%', 'a b', 'A', good.slice(0, -1), good.slice(0, middle), good.slice(1), `${good}AAAA`, flipped]) {
      expect(await decodeShared(bad), bad.slice(0, 20)).toBeNull();
    }
  });

  it('refuses contents that are not a brief', async () => {
    const answers = { name: 'x' };
    for (const value of [
      null, 5, [], {}, 'text',
      { v: 2, type: 'website', answers },
      { v: 1, type: 'token', answers },
      { v: 1, type: '__proto__', answers },
      { v: 1, type: 'website', answers: [] },
      { v: 1, type: 'website', answers: {} },
      { v: 1, type: 'website', answers: { name: 7 } },
      { v: 1, type: 'website', answers, edited: 5 },
      { v: 1, type: 'website', answers, edited: ' \n' },
    ]) {
      expect(await decodeShared(await pack(JSON.stringify(value))), JSON.stringify(value)).toBeNull();
    }
    expect(await decodeShared(await pack('{"v":1'))).toBeNull();
    expect(await decodeShared(await pack(new Uint8Array([0xff, 0xfe, 0x22])))).toBeNull();
    // Unknown answers are dropped, and the rest still opens.
    const odd = await decodeShared(await pack(JSON.stringify({ v: 1, type: 'website', answers: { ...answers, extra: 1, label: {} } })));
    expect(odd?.answers).toEqual(named('x').answers);
  });

  it('refuses oversized links, also when they only unpack to something large', async () => {
    expect(await decodeShared('A'.repeat(MAX_DATA + 1))).toBeNull();
    const bomb = await pack(JSON.stringify({ v: 1, type: 'website', answers: { name: 'x'.repeat(20_000_000) } }));
    expect(bomb.length).toBeLessThan(MAX_DATA);
    const start = performance.now();
    expect(await decodeShared(bomb)).toBeNull();
    expect(performance.now() - start).toBeLessThan(1000);
  });

  it('explains why a link cannot be made', async () => {
    await expect(sharedLink(named('x', { edited: '  ' }))).rejects.toThrow('The brief is empty.');
    await expect(sharedLink(named('x', { edited: 'x'.repeat(MAX_BYTES) }))).rejects.toThrow('too long for a link');
    const noise = Array.from({ length: 60_000 }, (_, i) => String.fromCharCode(33 + ((i * i * 31 + i * 17 + (i >> 3)) % 90))).join('');
    const random = [...noise].map((char, i) => String.fromCodePoint(0x4e00 + ((char.charCodeAt(0) * 7919 + i * 104_729) % 20_000))).join('');
    await expect(sharedLink(named('x', { edited: random }))).rejects.toThrow('too long for a link');
  });
});
