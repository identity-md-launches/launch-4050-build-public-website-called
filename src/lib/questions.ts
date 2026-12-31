import type { BriefType, ContractAnswers, Subject, WebsiteAnswers } from './types';
import { CHAINS } from './types';
import { isBlank } from './text';

type TextKey<T> = { [K in keyof T]: T[K] extends string ? K : never }[keyof T];
export type FieldKey = TextKey<WebsiteAnswers> | TextKey<ContractAnswers>;

export interface Option {
  value: string;
  label: string;
}

export type Field =
  | {
      kind: 'text';
      key: FieldKey;
      label?: string;
      numeric?: boolean;
      /** Format rule shown beside the field. */
      hint?: string;
      format?: 'label' | 'count';
    }
  | { kind: 'area'; key: FieldKey; label?: string; rows: number; format?: 'addresses' }
  | {
      kind: 'choice';
      key: FieldKey;
      options: readonly Option[];
      /** `advice` is for a question whose own advice only covers the choice. */
      details?: { when: string; key: FieldKey; label: string; advice?: string };
    }
  | { kind: 'args' };

export interface Question {
  id: string;
  /** Name used in the step list and the checklist. */
  short: string;
  title: string;
  required: boolean;
  example: string;
  /** One sentence on how to answer, used when a required answer is empty. */
  advice: string;
  fields: readonly Field[];
  answered: (subject: Subject) => boolean;
}

type Spec<T> = Omit<Question, 'answered'> & { needs?: (answers: T) => boolean };

const filled = (...values: string[]) => values.every((value) => !isBlank(value));

/** "None" is a full answer. "Some" needs its details too. */
const chosen = (value: string, details: string, detailsWhen: string) =>
  value !== '' && (value !== detailsWhen || filled(details));

const YES_OR_NO: readonly Option[] = [
  { value: 'yes', label: 'Yes' },
  { value: 'no', label: 'No' },
];

const noneOr = (some: string): readonly Option[] => [
  { value: 'none', label: 'None' },
  { value: 'some', label: some },
];

const website: Spec<WebsiteAnswers>[] = [
  {
    id: 'name',
    short: 'Project name',
    title: 'What is the project called?',
    required: true,
    example: 'Harbor Lane Bakery',
    advice: 'Enter the name you want on the site.',
    fields: [{ kind: 'text', key: 'name' }],
    needs: (a) => filled(a.name),
  },
  {
    id: 'purpose',
    short: 'Purpose',
    title: 'What does the site do, and for whom?',
    required: true,
    example: 'Shows today’s bread and opening hours, for people who live nearby.',
    advice: 'Say what the site does and who it is for.',
    fields: [
      { kind: 'area', key: 'purpose', label: 'What it does', rows: 3 },
      { kind: 'area', key: 'audience', label: 'Who it is for', rows: 2 },
    ],
    needs: (a) => filled(a.purpose, a.audience),
  },
  {
    id: 'pages',
    short: 'Pages',
    title: 'Which pages, and what is on each one?',
    required: true,
    example: 'Home: opening hours and today’s bread. Visit: address, map image and parking.',
    advice: 'List every page and what is on it.',
    fields: [{ kind: 'area', key: 'pages', rows: 7 }],
    needs: (a) => filled(a.pages),
  },
  {
    id: 'actions',
    short: 'Visitor actions',
    title: 'What must a visitor be able to do?',
    required: true,
    example: 'Filter the breads by day. Copy the phone number with one tap.',
    advice: 'List each thing a visitor must be able to do.',
    fields: [{ kind: 'area', key: 'actions', rows: 6 }],
    needs: (a) => filled(a.actions),
  },
  {
    id: 'style',
    short: 'Visual style',
    title: 'How should it look, and what should it avoid?',
    required: false,
    example: 'Warm cream background, dark green text, large photos. No pop-ups.',
    advice: '',
    fields: [{ kind: 'area', key: 'style', rows: 5 }],
  },
  {
    id: 'contracts',
    short: 'Existing contracts',
    title: 'Does the site use existing contracts?',
    required: false,
    example: 'One address per line, such as “Registry: 0x” and its 40 characters. Leave empty if none.',
    advice: '',
    fields: [
      { kind: 'area', key: 'addresses', label: 'Contract addresses', rows: 3, format: 'addresses' },
      { kind: 'text', key: 'addressChain', label: 'Chain they are on' },
    ],
  },
  {
    id: 'never',
    short: 'Must never do',
    title: 'What must the site never claim or do?',
    required: false,
    example: 'Never say the bread is allergen free. Never ask for an email address.',
    advice: '',
    fields: [{ kind: 'area', key: 'never', rows: 5 }],
  },
  {
    id: 'label',
    short: 'Site label',
    title: 'What is the site label?',
    required: true,
    example: 'harbor-lane',
    advice: 'Choose a short name of 1 to 32 characters.',
    fields: [
      {
        kind: 'text',
        key: 'label',
        format: 'label',
        hint: '1 to 32 lowercase letters, digits and hyphens. No hyphen at either end.',
      },
    ],
    needs: (a) => filled(a.label),
  },
];

const contract: Spec<ContractAnswers>[] = [
  {
    id: 'name',
    short: 'Project name',
    title: 'What is the project called?',
    required: true,
    example: 'Savings Box',
    advice: 'Enter a name for the project.',
    fields: [{ kind: 'text', key: 'name' }],
    needs: (a) => filled(a.name),
  },
  {
    id: 'steps',
    short: 'What it does',
    title: 'What does the contract do, step by step?',
    required: true,
    example: '1. A user deposits ETH. 2. The deposit is locked for 30 days. 3. The same user withdraws it.',
    advice: 'Describe each step in the order it happens.',
    fields: [{ kind: 'area', key: 'steps', rows: 8 }],
    needs: (a) => filled(a.steps),
  },
  {
    id: 'chain',
    short: 'Chain',
    title: 'Which chain?',
    required: true,
    example: 'Sepolia testnet for a first version, because its ETH has no value.',
    advice: 'Choose one chain.',
    fields: [
      { kind: 'choice', key: 'chain', options: CHAINS.map((name) => ({ value: name, label: name })) },
    ],
    needs: (a) => filled(a.chain),
  },
  {
    id: 'count',
    short: 'Number of contracts',
    title: 'How many contracts?',
    required: true,
    example: '1',
    advice: 'Enter a whole number from 1 to 8.',
    fields: [
      { kind: 'text', key: 'count', numeric: true, format: 'count', hint: 'A whole number from 1 to 8.' },
    ],
    needs: (a) => filled(a.count),
  },
  {
    id: 'callers',
    short: 'Who can call it',
    title: 'Who can call each action?',
    required: true,
    example: 'deposit: anyone. withdraw: only the address that made the deposit.',
    advice: 'List each action and who can call it.',
    fields: [{ kind: 'area', key: 'callers', rows: 6 }],
    needs: (a) => filled(a.callers),
  },
  {
    id: 'funds',
    short: 'Funds',
    title: 'Does it hold or move funds?',
    required: true,
    example: 'Yes. Each depositor can withdraw their own ETH after 30 days. Nobody else can.',
    advice: 'Choose yes or no.',
    fields: [
      {
        kind: 'choice',
        key: 'funds',
        options: YES_OR_NO,
        details: {
          when: 'yes',
          key: 'withdraw',
          label: 'Who can withdraw, and when?',
          advice: 'Say who can withdraw the funds, and when.',
        },
      },
    ],
    // Yes without withdrawal details has its own item in the checklist.
    needs: (a) => a.funds !== '',
  },
  {
    id: 'admin',
    short: 'Owner powers',
    title: 'Does an owner or admin have any powers?',
    required: true,
    example: 'The owner can pause new deposits. The owner cannot pause withdrawals.',
    advice: 'Choose none, or list every power, including pausing.',
    fields: [
      {
        kind: 'choice',
        key: 'admin',
        options: noneOr('An owner or admin has powers'),
        details: { when: 'some', key: 'adminDetails', label: 'List every power, including pausing' },
      },
    ],
    needs: (a) => chosen(a.admin, a.adminDetails, 'some'),
  },
  {
    id: 'fees',
    short: 'Fees and limits',
    title: 'Are there fees, limits or durations?',
    required: true,
    example: 'No fee. Smallest deposit 0.01 ETH. Lock time 30 days.',
    advice: 'Choose none, or give the exact numbers.',
    fields: [
      {
        kind: 'choice',
        key: 'fees',
        options: noneOr('There are fees, limits or durations'),
        details: { when: 'some', key: 'feesDetails', label: 'Give the exact numbers' },
      },
    ],
    needs: (a) => chosen(a.fees, a.feesDetails, 'some'),
  },
  {
    id: 'services',
    short: 'Outside services',
    title: 'Does it need outside services?',
    required: true,
    example: 'An ETH/USD price feed, with its address and what to do if the price is old.',
    advice: 'Choose none, or name each service and what it is for.',
    fields: [
      {
        kind: 'choice',
        key: 'services',
        options: noneOr('It uses outside services'),
        details: { when: 'some', key: 'servicesDetails', label: 'Name each service and its purpose' },
      },
    ],
    needs: (a) => chosen(a.services, a.servicesDetails, 'some'),
  },
  {
    id: 'after',
    short: 'After deployment',
    title: 'Must anything be called after deployment?',
    required: true,
    example: 'Yes. The owner calls setOpeningDate once, with the date deposits begin.',
    advice: 'Choose no, or say what to call and who calls it.',
    fields: [
      {
        kind: 'choice',
        key: 'after',
        options: YES_OR_NO,
        details: { when: 'yes', key: 'afterDetails', label: 'What must be called, and by whom?' },
      },
    ],
    needs: (a) => chosen(a.after, a.afterDetails, 'yes'),
  },
  {
    id: 'args',
    short: 'Constructor values',
    title: 'Which values does the constructor take?',
    required: false,
    example: 'uint256 with the value 2592000, which is 30 days in seconds. Leave empty if none.',
    advice: '',
    fields: [{ kind: 'args' }],
  },
  {
    id: 'never',
    short: 'Must never happen',
    title: 'What must never happen?',
    required: true,
    example: 'Nobody can withdraw another person’s deposit. A deposit can never get stuck.',
    advice: 'List each outcome the contract must prevent.',
    fields: [{ kind: 'area', key: 'never', rows: 6 }],
    needs: (a) => filled(a.never),
  },
  {
    id: 'tests',
    short: 'Tests',
    title: 'Which behaviors must be tested?',
    required: true,
    example: 'A withdrawal after 29 days fails. A withdrawal after 30 days returns the full deposit.',
    advice: 'List each behavior and the result you expect.',
    fields: [{ kind: 'area', key: 'tests', rows: 7 }],
    needs: (a) => filled(a.tests),
  },
];

const questions: Record<BriefType, Question[]> = {
  website: website.map(({ needs, ...question }) => ({
    ...question,
    answered: (subject) => !needs || (subject.type === 'website' && needs(subject.answers)),
  })),
  contract: contract.map(({ needs, ...question }) => ({
    ...question,
    answered: (subject) => !needs || (subject.type === 'contract' && needs(subject.answers)),
  })),
};

export const questionsFor = (type: BriefType): Question[] => questions[type];

export const stepOf = (type: BriefType, id: string): number =>
  questions[type].findIndex((question) => question.id === id);

/** True once the person has entered something for this question, required or not. */
export function isTouched(question: Question, subject: Subject): boolean {
  const answers = subject.answers as unknown as Record<string, unknown>;
  return question.fields.some((field) =>
    field.kind === 'args'
      ? subject.type === 'contract' && (subject.answers.args.length > 0 || subject.answers.needsEth)
      : !isBlank(String(answers[field.key] ?? '')),
  );
}

/** Required fields of this question that are on screen and still empty. */
export function openFields(question: Question, subject: Subject): FieldKey[] {
  if (!question.required) return [];
  const answers = subject.answers as unknown as Record<string, string>;
  const isOpen = (key: FieldKey) => isBlank(answers[key] ?? '');
  return question.fields.flatMap((field) => {
    if (field.kind === 'args') return [];
    if (isOpen(field.key)) return [field.key];
    const details = field.kind === 'choice' ? field.details : undefined;
    return details && answers[field.key] === details.when && isOpen(details.key)
      ? [details.key]
      : [];
  });
}

/** Fields whose warning an answer settles: those it fills, and the details of a changed choice. */
export function settledFields(type: BriefType, patch: object): string[] {
  const filledKeys = Object.entries(patch).flatMap(([key, value]) =>
    isBlank(String(value)) ? [] : [key],
  );
  const details = questions[type].flatMap(({ fields }) =>
    fields.flatMap((field) =>
      field.kind === 'choice' && field.details && field.key in patch ? [field.details.key] : [],
    ),
  );
  return [...filledKeys, ...details];
}
