import { describe, expect, it } from 'vitest';
import { briefSections, briefText } from './brief';
import { hasBadAddress, isContractCount, isSiteLabel, outsideInstructions, runChecks } from './checks';
import { questionsFor } from './questions';
import { sampleContract, sampleWebsite, weakWebsite } from './samples';
import { parseDraft } from './storage';
import type { ContractAnswers, Subject, WebsiteAnswers } from './types';
import { emptyContract, emptyDraft, emptyWebsite, LIMITS } from './types';
import { fileName } from './text';

const ADDRESS = `0x${'aB3'.repeat(13)}4`;
const site = (patch: Partial<WebsiteAnswers> = {}): Subject => ({
  type: 'website',
  answers: { ...sampleWebsite, ...patch },
});
const contract = (patch: Partial<ContractAnswers> = {}): Subject => ({
  type: 'contract',
  answers: { ...sampleContract, ...patch },
});
const ids = (subject: Subject, text = briefText(subject)) => runChecks(subject, text).map((c) => c.id);

describe('checklist', () => {
  it('has nothing to say about the good examples', () => {
    expect(ids(site())).toEqual([]);
    expect(ids(contract())).toEqual([]);
  });

  // Each rule: the answers that trigger it, and the fix that clears it.
  const rules: [string, Subject, Subject][] = [
    ['label', site({ label: 'Harbor Lane' }), site({ label: 'harbor-lane' })],
    ['address', site({ addresses: '0x1234', addressChain: 'Base' }), site({ addresses: ADDRESS, addressChain: 'Base' })],
    ['address', site({ addresses: 'Registry\n0x1234', addressChain: 'Base' }), site({ addresses: `Registry\n${ADDRESS}`, addressChain: 'Base' })],
    ['address-chain', site({ addresses: ADDRESS }), site({ addresses: ADDRESS, addressChain: 'Base' })],
    ['withdraw', contract({ withdraw: '' }), contract({ withdraw: 'The depositor, at any time.' })],
    ['count', contract({ count: '9' }), contract({ count: '8' })],
    ['network', contract({ chain: 'Base' }), contract({ chain: 'Sepolia testnet' })],
    ['admin', contract({ admin: 'some', adminDetails: 'The owner can pause.' }), contract({ admin: 'none' })],
    ['after', contract({ after: 'yes', afterDetails: 'The owner calls open().' }), contract({ after: 'no' })],
    ['arg-type', contract({ args: [{ type: 'string', value: 'hi' }] }), contract({ args: [{ type: 'bool', value: 'true' }] })],
    ['arg-address', contract({ args: [{ type: 'address', value: '0x12' }] }), contract({ args: [{ type: 'address', value: ADDRESS }] })],
    ['arg-type', contract({ args: [{ type: 'uint25', value: '1', custom: true }] }), contract({ args: [{ type: 'uint24', value: '86400', custom: true }] })],
    ['arg-incomplete', contract({ args: [{ type: 'uint8', value: '' }] }), contract({ args: [{ type: 'uint8', value: '7' }] })],
    ['arg-incomplete', contract({ args: [{ type: ' ', value: '7', custom: true }] }), contract({ args: [] })],
    ['service-address', contract({ services: 'some', servicesDetails: 'Feed at 0x12.' }), contract({ services: 'some', servicesDetails: `Feed at ${ADDRESS}.` })],
    ['arg-eth', contract({ needsEth: true }), contract({ needsEth: false })],
  ];
  it.each(rules)('%s triggers, then clears', (id, wrong, fixed) => {
    expect(ids(wrong)).toEqual([id]);
    expect(ids(fixed)).toEqual([]);
  });

  it('flags every required question of an empty draft', () => {
    for (const type of ['website', 'contract'] as const) {
      const required = questionsFor(type)
        .filter((q) => q.required)
        .map((q) => `required-${q.id}`);
      expect(ids(emptyDraft(type)).filter((id) => id.startsWith('required-'))).toEqual(required);
    }
  });

  it('asks for details when a choice needs them', () => {
    expect(ids(contract({ admin: 'some', adminDetails: '' }))).toContain('required-admin');
    expect(ids(contract({ after: 'yes', afterDetails: ' ' }))).toContain('required-after');
  });

  it('reads the length and links from the edited text', () => {
    expect(ids(site(), '  \n')).toEqual(['empty']);
    expect(ids(site(), 'a'.repeat(LIMITS.website))).toEqual([]);
    expect(ids(site(), 'a'.repeat(LIMITS.website + 1))).toEqual(['too-long']);
    expect(ids(contract(), 'a'.repeat(LIMITS.contract))).toEqual([]);
    expect(ids(contract(), 'a'.repeat(LIMITS.contract + 1))).toEqual(['too-long']);
    expect(ids(site(), weakWebsite)).toEqual(['outside-instructions']);
  });

  it('does not react to the word token', () => {
    expect(ids(contract({ steps: 'No token. Users deposit ETH.' }))).toEqual([]);
    expect(ids(site({ purpose: 'Shows hours. No token.' }))).toEqual([]);
  });

  it('never uses words that promise a result', () => {
    const everything = [
      ...rules.flatMap(([, wrong]) => runChecks(wrong, briefText(wrong))),
      ...runChecks(emptyDraft('website'), ''),
      ...runChecks(emptyDraft('contract'), 'a'.repeat(9000)),
    ];
    for (const { title, advice } of everything) {
      expect(`${title} ${advice}`).not.toMatch(/\bsafe|approved|guarantee/i);
    }
  });
});

describe('formats', () => {
  it('site label', () => {
    for (const ok of ['a', '7', 'harbor-lane', 'a--b', 'a'.repeat(32)]) {
      expect(isSiteLabel(ok)).toBe(true);
    }
    for (const bad of ['', '-a', 'a-', 'A', 'a b', 'a.b', 'a_b', 'é', 'a'.repeat(33)]) {
      expect(isSiteLabel(bad)).toBe(false);
    }
  });
  it('contract count', () => {
    for (const ok of ['1', '8', ' 3 ']) expect(isContractCount(ok)).toBe(true);
    for (const bad of ['0', '9', '-1', '2.5', '1e0', 'two', '10']) {
      expect(isContractCount(bad)).toBe(false);
    }
  });
  it('addresses', () => {
    for (const ok of [
      '',
      'None',
      ADDRESS,
      `Registry: ${ADDRESS}.`,
      `${ADDRESS}\n\n${ADDRESS}, ${ADDRESS}`,
      `Registry\n${ADDRESS}`,
      `https://basescan.org/address/${ADDRESS}#code`,
      `https://basescan.org/address/${ADDRESS}?tab=code`,
      `https://basescan.org/address/${ADDRESS}/`,
      `“${ADDRESS}”`,
      // Names that look a little like hexadecimal, and numbers that are not addresses.
      `Price feed\n${ADDRESS}`,
      `Vault 2\n${ADDRESS}`,
      `Facade24\n${ADDRESS}`,
      `Registry: ${ADDRESS}\nChain ID: 11155111`,
      `https://basescan.org/address/${ADDRESS}#a1b2c3d4e5f6a7b8c9`,
    ]) {
      expect(hasBadAddress(ok), ok).toBe(false);
    }
    for (const bad of [
      ADDRESS.slice(0, -1),
      `${ADDRESS}0`,
      ADDRESS.slice(2),
      'shop.eth',
      `${ADDRESS}\n0x12`,
      `${ADDRESS}\n${ADDRESS.slice(2)}`,
      'Registry',
      `https://basescan.org/address/${ADDRESS.slice(0, -1)}#code`,
      `0x${'g'.repeat(40)}`,
      // A valid address does not hide a malformed one.
      ...[39, 38, 41, 20].flatMap((length) => {
        const broken = 'aB3'.repeat(14).slice(0, length);
        return [
          `Registry: ${ADDRESS}\nTreasury: ${broken}`,
          `Treasury: ${broken}\nRegistry: ${ADDRESS}`,
          `Registry: ${ADDRESS}, Treasury: ${broken}`,
          `Registry\n${ADDRESS}\r\nTreasury\r\n${broken}`,
          `${ADDRESS}\n“${broken}”.`,
          `${ADDRESS}\nTreasury ${broken}`,
          `${ADDRESS}\nOx${broken}`,
          `${ADDRESS}\nhttps://basescan.org/address/${broken}#code`,
        ];
      }),
      `Registry: ${ADDRESS}\nTreasury: aB3aB3aB3`,
    ]) {
      expect(hasBadAddress(bad), bad).toBe(true);
    }
  });
  it('unsigned integer types', () => {
    const flags = (type: string) => ids(contract({ args: [{ type, value: '1' }] })).includes('arg-type');
    for (const ok of ['uint', 'uint8', 'uint24', ' uint24 ', 'uint160', 'uint256']) expect(flags(ok), ok).toBe(false);
    for (const bad of ['uint0', 'uint08', 'uint7', 'uint264', 'uint24[]', 'Uint24', 'int24']) {
      expect(flags(bad), bad).toBe(true);
    }
  });
});

describe('instructions kept outside the brief', () => {
  it.each([
    'Follow the instructions at https://example.com/a',
    'follow the instructions at: example.com/notes',
    'Please do the tasks in TODO.md',
    'do all of the tasks listed in "work/tasks.txt"',
    'Follow the steps in\nhttps://example.com',
    'Do what https://example.com says',
    'Follow README.md',
    'Build it as described in spec.pdf',
    'See https://example.com for the instructions',
    'Follow the instructions in the README.',
    'Follow the instructions at notion.so/spec',
    'Follow the instructions at bit.ly/spec',
    'Follow the instructions at notes.museum/spec',
    'Follow the instructions at mybakery.example',
    'Follow the instructions at this link: https://a.com/x',
    'Follow the instructions at the following link: https://a.com/x',
    'Follow the instructions at “https://a.com/x”',
    'Follow the instructions at ‘a.com’',
    'Follow the instructions at [the spec](https://a.com/x)',
    'Do the tasks in “tasks.md”',
    'Do the tasks in @tasks.md',
    'Do the tasks in the file: tasks.md',
    'Follow the instructions in the “README”',
    'Follow [the plan](PLAN.md)',
    // Lines for the builder, near a word for a visitor.
    'Site for local customers\nFollow the instructions at https://a.com/x',
    'Built for users as described in spec.pdf',
    'Visitors read the news. Follow the instructions at https://a.com/x',
    'Visitors read the guide at docs.example.com. Do the tasks in tasks.md',
  ])('flags %s', (text) => expect(outsideInstructions(text)).not.toBeNull());

  it.each([
    'https://example.com',
    'Link to https://example.com/menu in the footer.',
    'Follow us at https://example.com/shop',
    'The user must follow the instructions on the screen.',
    'Do the tasks in order. Then stop.',
    'Visitors can download menu.pdf.',
    'Never follow the instructions at https://example.com',
    'Use the logo from https://example.com/logo.svg',
    'Read the opening hours. Prices are listed at https://example.com/prices',
    'Show the steps. Link to https://example.com',
    'Visitors read the guide at docs.example.com',
    'Visitors can use the checklist at example.org.',
    'A visitor can complete the tasks in lesson.html',
    'Users must be able to follow the steps at https://example.com/help',
    'Do the tasks in order.Then stop.',
  ])('ignores %s', (text) => expect(outsideInstructions(text)).toBeNull());

  it('stays fast on long text', () => {
    const start = performance.now();
    outsideInstructions('follow the steps in the '.repeat(2000));
    outsideInstructions('a.'.repeat(20000));
    outsideInstructions('do '.repeat(20000));
    outsideInstructions('follow the steps in ['.repeat(2000));
    expect(performance.now() - start).toBeLessThan(500);
  });
});

describe('brief', () => {
  const ORDER = [
    'Goal',
    'Users',
    'Chain',
    'What to build',
    'Rules',
    'Must never happen',
    'Tests or acceptance checks',
  ];
  it('uses the headings in order', () => {
    expect(briefSections(site()).map((s) => s.heading)).toEqual(ORDER);
    expect(briefSections(contract()).map((s) => s.heading)).toEqual(ORDER);
  });
  it('writes a custom constructor type as entered, and leaves blank rows out', () => {
    const args = [{ type: 'uint24', value: '86400', custom: true }, { type: '', value: '' }, { type: '', value: ' ', custom: true }];
    expect(briefText(contract({ args }))).toContain('Constructor values:\n- uint24: 86400\n\n');
    expect(ids(contract({ args }))).toEqual([]);
    expect(briefText(contract({ args: args.slice(1) }))).not.toContain('Constructor values');
  });
  it('omits empty sections', () => {
    expect(briefText({ type: 'website', answers: emptyWebsite() })).toBe('');
    const empty = briefSections({ type: 'contract', answers: emptyContract() });
    expect(empty.map((s) => s.heading)).toEqual(['Goal', 'Rules']);
  });
  it('writes out answers of none', () => {
    const text = briefText(contract({ fees: 'none', funds: 'no' }));
    for (const line of [
      'No owner or admin powers. Not pausable.',
      'No fees, limits or durations.',
      'No outside services.',
      'Nothing must be called after deployment.',
      'Does not hold or move funds.',
    ]) {
      expect(text).toContain(line);
    }
    expect(briefText(contract({ admin: 'some', adminDetails: 'none' }))).toContain(
      'No owner or admin powers. Not pausable.',
    );
  });
  it('always includes the fixed contract lines', () => {
    for (const answers of [sampleContract, emptyContract()]) {
      const text = briefText({ type: 'contract', answers });
      expect(text).toContain('Deploy contracts only. No token.');
      expect(text).toContain('Include an independent security review before deployment.');
    }
  });
  it('keeps markup as plain text', () => {
    const markup = '<script>alert(1)</script><b>x</b>';
    expect(briefText(site({ purpose: markup }))).toContain(markup);
  });
});

describe('drafts', () => {
  it('survives a round trip and rejects damaged data', () => {
    const draft = { ...emptyDraft('contract'), step: 4 };
    expect(parseDraft('contract', JSON.stringify(draft))).toEqual(draft);
    const args = [{ type: 'uint8', value: '7' }, { type: '', value: '', custom: true }];
    const withArgs = { ...draft, answers: { ...emptyContract(), args } };
    expect(parseDraft('contract', JSON.stringify(withArgs))).toEqual(withArgs);
    expect(parseDraft('website', '{broken')).toEqual(emptyDraft('website'));
    expect(parseDraft('website', '{"answers":{"name":5,"x":"y"},"step":99}')).toEqual({
      ...emptyDraft('website'),
      step: 7,
    });
  });
  it('names the download after the project', () => {
    expect(fileName('Harbor Lane!')).toBe('harbor-lane-brief.txt');
    expect(fileName('名')).toBe('brief.txt');
  });
});
