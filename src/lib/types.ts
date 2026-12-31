export type BriefType = 'website' | 'contract';

export interface ConstructorArg {
  type: string;
  value: string;
  /** The type is typed by hand instead of picked from the list. */
  custom?: boolean;
}

export interface WebsiteAnswers {
  name: string;
  purpose: string;
  audience: string;
  pages: string;
  actions: string;
  style: string;
  addresses: string;
  addressChain: string;
  never: string;
  label: string;
}

export interface ContractAnswers {
  name: string;
  steps: string;
  chain: string;
  count: string;
  callers: string;
  funds: string;
  withdraw: string;
  admin: string;
  adminDetails: string;
  fees: string;
  feesDetails: string;
  services: string;
  servicesDetails: string;
  after: string;
  afterDetails: string;
  args: ConstructorArg[];
  needsEth: boolean;
  never: string;
  tests: string;
}

export interface AnswersByType {
  website: WebsiteAnswers;
  contract: ContractAnswers;
}

/** One type of brief together with its answers, so a check cannot mix them up. */
export type Subject =
  | { type: 'website'; answers: WebsiteAnswers }
  | { type: 'contract'; answers: ContractAnswers };

export type Draft = Subject & {
  /** Question the person was on, counted from 0. */
  step: number;
  /** Text edited by hand on Review, or null while the brief follows the answers. */
  edited: string | null;
  /** The generated brief the hand edit started from, or was last kept over. */
  editedFrom: string;
  /** Id of the template the draft started from. Missing in drafts that did not use one. */
  template?: string;
};

export const LIMITS: Record<BriefType, number> = { website: 7000, contract: 5500 };

export const TYPE_NAMES: Record<BriefType, string> = {
  website: 'Website',
  contract: 'Smart contract',
};

export const CHAINS = ['Ethereum mainnet', 'Base', 'Robinhood Chain', 'Sepolia testnet'] as const;
export const DEFAULT_IMD_CHAIN = 'Sepolia testnet';

export const emptyWebsite = (): WebsiteAnswers => ({
  name: '',
  purpose: '',
  audience: '',
  pages: '',
  actions: '',
  style: '',
  addresses: '',
  addressChain: '',
  never: '',
  label: '',
});

export const emptyContract = (): ContractAnswers => ({
  name: '',
  steps: '',
  chain: '',
  count: '',
  callers: '',
  funds: '',
  withdraw: '',
  admin: '',
  adminDetails: '',
  fees: '',
  feesDetails: '',
  services: '',
  servicesDetails: '',
  after: '',
  afterDetails: '',
  args: [],
  needsEth: false,
  never: '',
  tests: '',
});

export function emptyDraft(type: BriefType): Draft {
  const rest = { step: 0, edited: null, editedFrom: '' };
  return type === 'website'
    ? { type, answers: emptyWebsite(), ...rest }
    : { type, answers: emptyContract(), ...rest };
}

export function hasAnswers({ answers }: Subject): boolean {
  return Object.values(answers).some((value) => {
    if (typeof value === 'string') return value.trim() !== '';
    if (typeof value === 'boolean') return value;
    return value.length > 0;
  });
}
