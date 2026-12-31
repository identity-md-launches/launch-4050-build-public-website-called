import type { BriefType, Draft, Subject } from './types';
import { emptyContract, emptyDraft, emptyWebsite } from './types';

export type Template = Subject & {
  /** Used in template links and saved with the draft, so it must not change. */
  id: string;
  name: string;
  description: string;
};

/** Fictional projects. Square brackets mark the details only the owner knows. */
export const templates: readonly Template[] = [
  {
    id: 'product',
    type: 'website',
    name: 'Product page',
    description: 'A small ceramics shop that shows its work and takes orders by phone.',
    answers: {
      ...emptyWebsite(),
      name: 'Fern Hollow Ceramics',
      purpose:
        'Shows the handmade cups, bowls and vases of a small ceramics shop, with their prices, and explains how to order by phone.',
      audience:
        'People looking for a handmade gift or tableware, who want to see sizes and prices before they call or visit.',
      pages:
        'Home: one large photo of the workshop, a one-line introduction, three featured products and the phone number.\nProducts: 12 products, each with a photo, name, price, size in centimeters and a note on care.\nHow to order: the three steps of an order by phone, pickup at the shop, and what to have ready before calling.\nVisit: opening hours, a description of how to find the shop, and parking.',
      actions:
        'Filter the products by cup, bowl or vase.\nOpen a product to see a larger photo and its size, price and care note.\nCall the shop with one tap on a phone, or copy its phone number.\nSee on every product whether it is in stock or made to order.\nRead every page on a phone without zooming.',
      style:
        'Warm white background, dark clay-brown text and one muted green for buttons. Large photos in daylight with plenty of space around them. Avoid pop-ups, sliders, countdowns and stock photos of people.',
      addresses: 'None',
      never:
        'Never offer online payment, a cart or a checkout.\nNever ask for card details, an email address or an account.\nNever say a product is dishwasher proof unless its care note says so.\nUntil I give the number, show the text “[your phone number]” and never invent one.',
      label: 'fern-hollow-ceramics',
    },
  },
  {
    id: 'portfolio',
    type: 'website',
    name: 'Personal portfolio',
    description: 'An illustrator’s work by category, with about and contact pages.',
    answers: {
      ...emptyWebsite(),
      name: 'Juniper Vale Illustration',
      purpose:
        'Shows the work of a freelance illustrator, sorted by category, and tells clients how to get in touch about a project.',
      audience:
        'Art directors, publishers and small businesses who want to judge the style quickly and ask about a commission.',
      pages:
        'Work: a grid of 18 illustrations, with the category filters above it.\nProject: one page for each illustration, with a large image, its title, year, category and two sentences about it.\nAbout: a short biography, a portrait drawing, the tools used and the kinds of work taken on.\nContact: the email address, usual reply time and what to include in a first message.',
      actions:
        'Filter the work by books, editorial, packaging or personal.\nOpen an illustration and move to the next or previous one with buttons or the arrow keys.\nCopy the email address with one tap.\nReach the contact page from every other page.\nUse the whole site with a keyboard.',
      style:
        'Off-white background, near-black text and one bright coral accent, so the illustrations carry the color. Simple sans-serif type and a calm grid. Avoid autoplay, moving backgrounds and effects on top of the artwork.',
      addresses: 'None',
      never:
        'Never invent clients, awards or quotes from customers.\nNever crop an illustration on its own page.\nNever use a contact form, because nobody would receive its messages.\nUntil I give the address, show the text “[your email address]” and never invent one.',
      label: 'juniper-vale',
    },
  },
  {
    id: 'event',
    type: 'website',
    name: 'Event page',
    description: 'A local music festival with a schedule, venue and calendar download.',
    answers: {
      ...emptyWebsite(),
      name: 'Lantern Field Festival',
      purpose:
        'Gives the full schedule of a three-day local music festival and explains how to get there and what to bring.',
      audience:
        'People from the town and nearby villages who want to choose a day, plan their evening and find the venue.',
      pages:
        'Home: the name, the dates Friday 11 to Sunday 13 June 2027, one photo and buttons to the schedule and venue.\nSchedule: 15 concerts, five on each day, with the start time, end time, performer, stage and kind of music.\nVenue: how to reach Old Mill Meadow on foot, by bus and by car, a simple drawn map, step-free routes and toilets.\nGood to know: free entry, what to bring, food stalls, rain plan and lost property.',
      actions:
        'Filter the schedule by Friday, Saturday or Sunday, or show all three days.\nDownload one calendar file with every concert of the chosen day.\nDownload a calendar file for a single concert.\nSee all times in the local time of the venue.\nRead the schedule on a phone in bright sunlight.',
      style:
        'Deep evening blue with warm lantern yellow, bold headings and large, clear times. The schedule is a plain list, not an image. Avoid video, countdown timers and text over busy photos.',
      addresses: 'None',
      never:
        'Never sell tickets or ask for a payment, because entry is free.\nNever use the name or photo of a real performer. Use fictional names until I give the final list.\nNever say how many people will come.\nNever ask visitors to sign up or leave an email address.',
      label: 'lantern-field',
    },
  },
  {
    id: 'community',
    type: 'website',
    name: 'Community landing page',
    description: 'A neighborhood reading club with meeting times and how to join in person.',
    answers: {
      ...emptyWebsite(),
      name: 'Maple Corner Readers',
      purpose:
        'Introduces a neighborhood reading club, shows when and where it meets, and explains how to join by coming along.',
      audience:
        'Adults who live nearby, read for pleasure and may feel shy about joining a group they do not know.',
      pages:
        'One page with five sections.\nWelcome: what the club is, in two sentences, and the next meeting.\nMeetings: every first and third Tuesday of the month, 19:00 to 20:30, in the back room of the neighborhood library.\nWhat we do: monthly book talk, quiet reading evening, book swap and a summer picnic.\nHow to join: come to any meeting, bring any book, no fee and no registration.\nQuestions: what to do if you have not finished the book, whether children can come, and step-free access.',
      actions:
        'See the date and time of the next meeting, worked out from today’s date.\nJump to any section from a menu at the top.\nOpen and close each answer under Questions.\nPrint the meeting times on one sheet of paper.\nRead the page with larger text without losing anything.',
      style:
        'Friendly and calm: cream background, dark blue text and one brick-red accent. Rounded shapes, simple drawings of books and generous line spacing. Avoid stock photos of groups, pop-ups and long paragraphs.',
      addresses: 'None',
      never:
        'Never ask for a name, email address or phone number.\nNever state how many members the club has.\nNever show quotes from members that nobody wrote.\nNever suggest that a person must buy a book to join.',
      label: 'maple-corner-readers',
    },
  },
  {
    id: 'escrow',
    type: 'contract',
    name: 'Two-party escrow',
    description: 'Holds ETH between a buyer and a seller, with a refund after 14 days.',
    answers: {
      ...emptyContract(),
      name: 'Handshake Escrow',
      steps:
        '1. A buyer calls create with the seller’s address and sends ETH. The contract gives the escrow a number and records the buyer, seller, amount and creation time.\n2. While the escrow is open, the buyer can call release. The full amount goes to the seller.\n3. While the escrow is open, the seller can call refund. The full amount goes back to the buyer.\n4. From 14 days after creation, if the escrow is still open, anyone can call refundExpired. The full amount goes only to the buyer.\n5. Release, refund and refundExpired each close the escrow for good. Release and refund still work after 14 days if the escrow is open.\n6. If the ETH cannot be delivered, the whole call fails and the escrow stays open.\n7. Each creation, release and refund emits an event.',
      chain: 'Sepolia testnet',
      count: '1',
      callers:
        'create: anyone, who becomes the buyer of that escrow.\nrelease: only the buyer of that escrow.\nrefund: only the seller of that escrow.\nrefundExpired: anyone, from 14 days after creation.\nReading an escrow by its number: anyone.',
      funds: 'yes',
      withdraw:
        'The contract holds ETH only.\nThe seller receives the full amount when the buyer releases it, at any time while the escrow is open.\nThe buyer receives the full amount when the seller refunds it, at any time while the escrow is open, or when anyone calls refundExpired from 14 days after creation.\nNobody else can receive ETH from the contract.',
      admin: 'none',
      fees: 'some',
      feesDetails:
        'No fee.\nTime until anyone can trigger the refund: 14 days (1,209,600 seconds), fixed in the code.\nSmallest amount: more than 0 ETH. No largest amount.\nEach escrow has exactly one buyer and one seller.',
      services: 'none',
      after: 'no',
      never:
        'ETH from an escrow can never go to anyone except its own buyer or seller.\nAn escrow can never pay out twice or pay a different amount than it received.\nThe caller of refundExpired can never receive the ETH, unless the caller is the buyer.\nOne escrow can never spend the ETH of another.\nNobody can change the buyer, seller, amount or 14-day time after creation.\nThe contract can never accept ETH outside create, a seller that is the zero address, or a seller that is also the buyer.',
      tests:
        'The buyer releases, and the seller receives the exact amount.\nThe seller refunds, and the buyer receives the exact amount.\nA release by the seller or a stranger fails.\nA refund by the buyer or a stranger fails.\nrefundExpired fails one second before 14 days and works at exactly 14 days.\nA stranger calls refundExpired, and only the buyer receives ETH.\nRelease and refund work after 14 days while the escrow is open.\nEvery second payout from a closed escrow fails, including a repeated call from inside a payment.\nWith two open escrows, closing one leaves the full amount of the other.\nCreating with 0 ETH, the zero address or the buyer as seller fails.\nETH sent directly to the contract is rejected.\nA payment that the receiver rejects fails and leaves the escrow open.',
    },
  },
  {
    id: 'registry',
    type: 'contract',
    name: 'Public registry',
    description: 'One short public text entry per address, removable only by its author.',
    answers: {
      ...emptyContract(),
      name: 'Open Notice Registry',
      steps:
        '1. Anyone calls add with a short text. The contract stores it with the caller’s address and the time.\n2. Each address can have one entry at a time. To change it, the author removes it and adds a new one.\n3. The author calls remove to delete their own entry from the current list.\n4. Anyone can read the number of entries, the entry of one address, and all entries in pages of up to 50.\n5. Each addition and removal emits an event. Removed text stays readable in the chain’s history.',
      chain: 'Sepolia testnet',
      count: '1',
      callers:
        'add: any address that has no entry now.\nremove: only the author, for their own entry.\nReading the count, one entry or a page of entries: anyone.',
      funds: 'no',
      admin: 'none',
      fees: 'some',
      feesDetails:
        'No fee.\nEntry length: 1 to 140 bytes of UTF-8 text.\nEntries: 1 for each address at a time, with no limit on the total.\nReading: up to 50 entries in one call.\nNo time limits.',
      services: 'none',
      after: 'no',
      never:
        'Nobody can add, change or remove an entry for another address.\nAn address can never have two entries at the same time.\nRemoving one entry can never delete or change another.\nNobody can stop an address from adding or removing its own entry.\nThe contract can never accept ETH.',
      tests:
        'An address adds an entry, and anyone can read the exact text, author and time.\nA second entry from the same address fails while the first exists.\nAn author removes their entry, and it leaves the list and the count.\nAfter removing it, the same address can add a new entry.\nA removal by an address without an entry fails.\nAn empty text and a text of 141 bytes fail. Texts of 1 and 140 bytes work.\nText with accents and emoji comes back unchanged.\nRemoving the first, middle or last of several entries keeps all the others.\nReading page by page returns every entry exactly once. A page past the end is empty.\nETH sent to the contract is rejected.',
    },
  },
];

export const templatesFor = (type: BriefType): Template[] =>
  templates.filter((template) => template.type === type);

export const findTemplate = (id: string | undefined): Template | undefined =>
  templates.find((template) => template.id === id);

/** A new draft with the template's answers. The draft remembers where it came from. */
export function templateDraft({ id, type, answers }: Template): Draft {
  return { ...emptyDraft(type), answers: structuredClone(answers), template: id } as Draft;
}
