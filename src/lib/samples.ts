import type { ContractAnswers, WebsiteAnswers } from './types';
import { emptyContract, emptyWebsite } from './types';

/** Fictional projects, used by the preview on Home and the good examples in the guide. */
export const sampleWebsite: WebsiteAnswers = {
  ...emptyWebsite(),
  name: 'Harbor Lane Bakery',
  purpose: 'Shows which breads are baked each day and when the shop is open.',
  audience: 'People who live nearby and want to know what is fresh before they walk over.',
  pages:
    'Home: today’s breads, opening hours and one large photo.\nBreads: all 12 breads with price, ingredients and baking days.\nVisit: address, map image and parking.',
  actions:
    'Filter the breads by day of the week.\nCopy the shop’s phone number with one tap.\nRead every page on a phone without zooming.',
  style: 'Warm cream background, dark green text and large photos. No pop-ups and no sliders.',
  addresses: 'None',
  never: 'Never say a bread is allergen free.\nNever ask for an email address or a payment.',
  label: 'harbor-lane',
};

export const sampleContract: ContractAnswers = {
  ...emptyContract(),
  name: 'Savings Box',
  steps:
    '1. A user deposits ETH, and the contract records the amount and the time.\n2. The deposit stays locked for 30 days.\n3. After 30 days the same user can withdraw the full amount in one call.\n4. Each new deposit gets its own 30-day lock.',
  chain: 'Sepolia testnet',
  count: '1',
  callers: 'deposit: anyone.\nwithdraw: only the address that made the deposit.\nviews: anyone.',
  funds: 'yes',
  withdraw: 'Only the depositor can withdraw, from 30 days after the deposit, with no end date.',
  admin: 'none',
  fees: 'some',
  feesDetails:
    'No fee.\nSmallest deposit: 0.01 ETH.\nLargest deposit: 1 ETH.\nLock time: 30 days (2,592,000 seconds).',
  services: 'none',
  after: 'no',
  args: [{ type: 'uint256', value: '2592000' }],
  never:
    'Nobody can withdraw another person’s deposit.\nA deposit can never stay locked after 30 days.\nThe same deposit can never be withdrawn twice.',
  tests:
    'A withdrawal after 29 days fails.\nA withdrawal after 30 days returns the full deposit.\nA second withdrawal of the same deposit fails.\nA deposit below 0.01 ETH or above 1 ETH fails.',
};

export const weakWebsite =
  'Make me a modern website for my bakery. It should look professional and have all the usual pages. Follow the instructions at mybakery.example/notes.txt for the rest.';

export const weakContract =
  'Build a savings contract on Ethereum. Users lock ETH and get it back later. Take a small fee. The admin can fix things if something goes wrong. Make it secure.';
