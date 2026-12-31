import { describe, expect, it } from 'vitest';
import { briefText } from './brief';
import { isSiteLabel, runChecks } from './checks';
import { openFields, questionsFor, settledFields } from './questions';
import { parseHash, templateLink } from './router';
import { sampleWebsite } from './samples';
import { parseDraft } from './storage';
import { findTemplate, templateDraft, templates, templatesFor } from './templates';
import type { ContractAnswers, WebsiteAnswers } from './types';
import { emptyContract, emptyDraft, emptyWebsite, LIMITS } from './types';
import { tidy } from './text';

describe('templates', () => {
  it('has the six examples, with ids that links and drafts rely on', () => {
    expect(templatesFor('website').map(({ id }) => id)).toEqual(['product', 'portfolio', 'event', 'community']);
    expect(templatesFor('contract').map(({ id }) => id)).toEqual(['escrow', 'registry']);
  });

  it.each(templates.map((template) => [template.id, template] as const))('%s is complete and clean', (_, template) => {
    const text = briefText(template);
    expect(runChecks(template, text)).toEqual([]);
    expect(questionsFor(template.type).filter((question) => !question.answered(template))).toEqual([]);
    expect(questionsFor(template.type).flatMap((question) => openFields(question, template))).toEqual([]);
    expect(text.length).toBeLessThan(LIMITS[template.type] * 0.75);
    // Hand-made links, addresses, phone numbers, email addresses and shares do not belong here.
    expect(text).not.toMatch(/0x|https?:|www\.|@|%|\+\d|\d{3}[ -]\d{3,4}/);
    expect(text.replaceAll('No token.', '')).not.toMatch(/token/i);
    expect(tidy(text)).toBe(text);
  });

  it('gives websites a style, None for addresses and a label of their own', () => {
    const answers = templatesFor('website').map((template) => template.answers as WebsiteAnswers);
    for (const answer of answers) {
      expect(answer.style.length).toBeGreaterThan(40);
      expect(answer.addresses).toBe('None');
      expect(isSiteLabel(answer.label)).toBe(true);
    }
    const labels = [sampleWebsite.label, ...answers.map(({ label }) => label)];
    expect(new Set(labels).size).toBe(labels.length);
  });

  it('keeps the contract terms that were asked for', () => {
    for (const { answers } of templatesFor('contract') as { answers: ContractAnswers }[]) {
      expect(answers).toMatchObject({ chain: 'Sepolia testnet', count: '1', admin: 'none', services: 'none', after: 'no', args: [], needsEth: false });
    }
    const escrow = briefText(findTemplate('escrow')!);
    expect(escrow).toContain('14 days (1,209,600 seconds)');
    expect(14 * 24 * 60 * 60).toBe(1_209_600);
    expect(escrow).toContain('No owner or admin powers. Not pausable.');
    expect(briefText(findTemplate('registry')!)).toContain('Does not hold or move funds.');
  });

  it('starts a draft that shares nothing with the template', () => {
    const template = findTemplate('escrow')!;
    const draft = templateDraft(template);
    expect(draft).toMatchObject({ type: 'contract', step: 0, edited: null, template: 'escrow' });
    (draft.answers as ContractAnswers).args.push({ type: 'bool', value: 'true' });
    expect((template.answers as ContractAnswers).args).toEqual([]);
    expect(briefText(draft)).not.toContain('This started from');
  });

  it('has a link for each, and sends unknown ones Home', () => {
    expect(templateLink('portfolio')).toBe('https://briefsmith.imd.site/#/template/portfolio');
    for (const { id } of templates) {
      expect(parseHash(new URL(templateLink(id)).hash)).toEqual({ page: 'home', template: findTemplate(id) });
    }
    for (const hash of ['#/template/nope', '#/template/', '#/template', '#/template/__proto__']) {
      expect(parseHash(hash)).toEqual({ page: 'home', template: undefined });
    }
  });
});

describe('drafts from before templates', () => {
  // Exactly what the first version of the site saved.
  const website = { type: 'website', answers: { ...emptyWebsite(), name: 'Corner Books' }, step: 3, edited: 'By hand ☕\nLine two', editedFrom: 'Goal' };
  const contract = { type: 'contract', answers: { ...emptyContract(), name: 'Time Lock', args: [{ type: 'uint24', value: '7', custom: true }] }, step: 12, edited: null, editedFrom: '' };

  it('load unchanged', () => {
    expect(parseDraft('website', JSON.stringify(website))).toStrictEqual(website);
    expect(parseDraft('contract', JSON.stringify(contract))).toStrictEqual(contract);
  });
  it('remember a known template and drop anything else', () => {
    expect(parseDraft('website', JSON.stringify({ ...website, template: 'event' })).template).toBe('event');
    for (const template of ['gone', 5, null, {}]) {
      expect(parseDraft('website', JSON.stringify({ ...website, template }))).toStrictEqual(website);
    }
  });
});

describe('fields that need a warning', () => {
  const open = (type: 'website' | 'contract', id: string, patch = {}) => {
    const draft = emptyDraft(type);
    Object.assign(draft.answers, patch);
    return openFields(questionsFor(type).find((question) => question.id === id)!, draft);
  };
  it('lists the empty required ones on screen', () => {
    expect(open('website', 'purpose')).toEqual(['purpose', 'audience']);
    expect(open('website', 'purpose', { purpose: 'x', audience: ' \n' })).toEqual(['audience']);
    expect(open('website', 'style')).toEqual([]);
    expect(open('contract', 'args')).toEqual([]);
    expect(open('contract', 'funds')).toEqual(['funds']);
    expect(open('contract', 'funds', { funds: 'yes' })).toEqual(['withdraw']);
    expect(open('contract', 'funds', { funds: 'no' })).toEqual([]);
  });
  it('are settled by an answer, or by a new choice above them', () => {
    expect(settledFields('website', { name: 'x' })).toEqual(['name']);
    expect(settledFields('website', { name: ' ' })).toEqual([]);
    expect(settledFields('contract', { funds: 'yes' })).toEqual(['funds', 'withdraw']);
  });
});

it('tidies long runs of spaces quickly', () => {
  const start = performance.now();
  expect(tidy(`a${' '.repeat(200_000)}b  \n c \t`)).toBe(`a${' '.repeat(200_000)}b\n c`);
  expect(performance.now() - start).toBeLessThan(500);
});
