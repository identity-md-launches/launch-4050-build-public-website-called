import type { ConstructorArg, ContractAnswers, Subject, WebsiteAnswers } from './types';
import { isBlank, isNone, tidy } from './text';

export interface BriefBlock {
  /** Stable while its text changes, so only new lines animate in. */
  id: string;
  text: string;
}

export interface BriefSection {
  heading: string;
  blocks: BriefBlock[];
}

type Entry = [id: string, text: string | false];

const section = (heading: string, entries: Entry[]): BriefSection => ({
  heading,
  blocks: entries.flatMap(([id, text]) => (text ? [{ id, text }] : [])),
});

const plain = (text: string): string | false => (isBlank(text) ? false : tidy(text));

const under = (label: string, text: string): string | false =>
  isBlank(text) ? false : `${label}\n${tidy(text)}`;

/** Writes out an answer of none instead of dropping it. */
const orNone = (text: string, none: string, some: string | false): string | false =>
  isBlank(text) ? false : isNone(text) ? none : some;

/** A yes/no or some/none choice. An unanswered choice, or details left empty, writes nothing. */
const choice = (value: string, details: string, none: string, some: string | false) => {
  if (value === 'none' || value === 'no') return none;
  if (value !== 'some' && value !== 'yes') return false;
  return isNone(details) ? none : some;
};

function websiteSections(a: WebsiteAnswers): BriefSection[] {
  const name = tidy(a.name);
  const chain = tidy(a.addressChain);
  const where = chain ? `Existing contracts on ${chain}:` : 'Existing contracts:';
  return [
    section('Goal', [
      ['name', !!name && `Build a website called ${name}.`],
      ['purpose', plain(a.purpose)],
    ]),
    section('Users', [['audience', plain(a.audience)]]),
    section('Chain', [
      [
        'addresses',
        isBlank(a.addresses)
          ? !!chain && !isNone(chain) && chain
          : orNone(a.addresses, 'No existing contracts.', under(where, a.addresses)),
      ],
    ]),
    section('What to build', [
      ['pages', under('Pages, and what is on each one:', a.pages)],
      ['actions', under('What a visitor must be able to do:', a.actions)],
    ]),
    section('Rules', [
      [
        'style',
        orNone(
          a.style,
          'No preference for visual style.',
          under('Visual style and things to avoid:', a.style),
        ),
      ],
      ['label', !isBlank(a.label) && `Site label: ${tidy(a.label)}`],
    ]),
    section('Must never happen', [
      [
        'never',
        orNone(
          a.never,
          'Nothing listed that the site must never claim or do.',
          under('The site must never claim or do the following:', a.never),
        ),
      ],
    ]),
    section('Tests or acceptance checks', [
      [
        'acceptance',
        !isBlank(a.actions) && 'Every visitor action listed under What to build works.',
      ],
    ]),
  ];
}

const argLine = ({ type, value }: ConstructorArg): string =>
  `- ${tidy(type) || 'type not given'}: ${tidy(value) || 'value not given'}`;

function contractSections(a: ContractAnswers): BriefSection[] {
  const name = tidy(a.name);
  const args = a.args.filter((arg) => !isBlank(arg.type) || !isBlank(arg.value));
  return [
    section('Goal', [
      ['name', !!name && `Build the smart contracts for ${name}.`],
      ['scope', 'Deploy contracts only. No token.'],
    ]),
    section('Users', [['callers', under('Who can call each action:', a.callers)]]),
    section('Chain', [['chain', plain(a.chain)]]),
    section('What to build', [
      ['count', !isBlank(a.count) && `Number of contracts: ${tidy(a.count)}`],
      ['steps', under('What it does, step by step:', a.steps)],
      ['args', args.length > 0 && `Constructor values:\n${args.map(argLine).join('\n')}`],
      ['eth', a.needsEth && 'The constructor needs ETH.'],
      [
        'services',
        choice(
          a.services,
          a.servicesDetails,
          'No outside services.',
          under('Outside services:', a.servicesDetails),
        ),
      ],
      [
        'after',
        choice(
          a.after,
          a.afterDetails,
          'Nothing must be called after deployment.',
          under('Must be called after deployment:', a.afterDetails),
        ),
      ],
    ]),
    section('Rules', [
      [
        'funds',
        a.funds === 'no'
          ? 'Does not hold or move funds.'
          : a.funds === 'yes' &&
            (isBlank(a.withdraw)
              ? 'Holds or moves funds.'
              : `Holds or moves funds. Who can withdraw, and when:\n${tidy(a.withdraw)}`),
      ],
      [
        'admin',
        choice(
          a.admin,
          a.adminDetails,
          'No owner or admin powers. Not pausable.',
          under('Owner or admin powers:', a.adminDetails),
        ),
      ],
      [
        'fees',
        choice(
          a.fees,
          a.feesDetails,
          'No fees, limits or durations.',
          under('Fees, limits and durations:', a.feesDetails),
        ),
      ],
      ['review', 'Include an independent security review before deployment.'],
    ]),
    section('Must never happen', [['never', plain(a.never)]]),
    section('Tests or acceptance checks', [['tests', plain(a.tests)]]),
  ];
}

export function briefSections(subject: Subject): BriefSection[] {
  const sections =
    subject.type === 'website'
      ? websiteSections(subject.answers)
      : contractSections(subject.answers);
  return sections.filter(({ blocks }) => blocks.length > 0);
}

export function briefText(subject: Subject): string {
  return briefSections(subject)
    .map(({ heading, blocks }) => `${heading}\n${blocks.map(({ text }) => text).join('\n\n')}`)
    .join('\n\n');
}
