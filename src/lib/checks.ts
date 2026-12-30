import { questionsFor, stepOf } from './questions';
import type { ConstructorArg, ContractAnswers, Subject, WebsiteAnswers } from './types';
import { DEFAULT_IMD_CHAIN, LIMITS } from './types';
import { formatCount, isBlank, isNone } from './text';

export type Level = 'fix' | 'check';

export interface Check {
  id: string;
  level: Level;
  title: string;
  /** One sentence on how to fix it. */
  advice: string;
  /** Question that holds the answer. Missing when the problem is in the brief text. */
  step?: number;
}

const ADDRESS = /^0x[0-9a-fA-F]{40}$/;
const SITE_LABEL = /^[a-z0-9](?:[a-z0-9-]{0,30}[a-z0-9])?$/;

export const isAddress = (text: string): boolean => ADDRESS.test(text);
export const isSiteLabel = (text: string): boolean => SITE_LABEL.test(text.trim());
export const isContractCount = (text: string): boolean => /^[1-8]$/.test(text.trim());

/** Every word that starts like an address. Punctuation or the rest of a link ends it. */
const addressWords = (text: string): string[] => text.match(/(?<![0-9a-z])0x\w*/gi) ?? [];

/**
 * An address that lost its 0x, and maybe some characters too: a long run of hexadecimal
 * characters, or a shorter one with letters and digits after "Name:". Names such as "Price feed",
 * "Vault 2" and "Chain ID: 11155111" are neither.
 */
const MISSING_PREFIX = [
  /(?<!\w)(?:o?x)?[0-9a-f]{16,}(?!\w)/i,
  /[:=]\s*["'`(<[“‘]*(?=\d*[a-f])(?=[a-f]*\d)[0-9a-f]{8,}(?!\w)/i,
];

/** The part of a link after its path, such as "#code", says nothing about the address. */
const withoutLinkEndings = (text: string) => text.replace(/(\/[^\s?#]*)[?#]\S*/g, '$1');

/**
 * True when the answer has no address, or any that is malformed. It judges the whole answer,
 * because a contract's name may sit on the line above its address.
 */
export function hasBadAddress(text: string): boolean {
  if (isBlank(text) || isNone(text)) return false;
  const words = addressWords(text);
  if (words.length === 0 || !words.every(isAddress)) return true;
  const rest = withoutLinkEndings(text);
  return MISSING_PREFIX.some((pattern) => pattern.test(rest));
}

/** uint, or uint8 to uint256 in steps of 8. */
function isUnsigned(type: string): boolean {
  const width = /^uint([1-9]\d*)?$/.exec(type);
  if (!width) return false;
  const bits = Number(width[1] ?? 256);
  return bits <= 256 && bits % 8 === 0;
}

/** A row that was started has a type or a value. It needs both. */
const isHalfFilled = ({ type, value }: ConstructorArg) => isBlank(type) !== isBlank(value);

/** IMD contract-only launches take address, unsigned integer, bool and bytes32 values. */
export function isSupportedArg(arg: ConstructorArg): boolean {
  const type = arg.type.trim();
  const text = arg.value.trim();
  if (type === '') return true; // A missing type has its own check.
  if (type === 'address') return true; // A malformed address has its own check.
  if (isUnsigned(type)) return text === '' || /^\d+$/.test(text.replace(/(?<=\d)[,_](?=\d)/g, ''));
  if (type === 'bool') return text === '' || /^(?:true|false)$/i.test(text);
  if (type === 'bytes32') return text === '' || /^0x[0-9a-fA-F]{64}$/.test(text);
  return false;
}

/** Without https:// or a path, only a known ending counts, so "order.Then" is not a link. */
const LINK =
  '(?:(?:https?|ipfs|ftp):\\/\\/\\S+|www\\.\\S+|(?:[a-z0-9-]+\\.)+(?:[a-z]{2,}\\/\\S+|(?:com|org|net|io|xyz|fun|eth|dev|app|co|ai|me|gg|page|site|link|limo|so|ly|info|cloud|tech|example)\\b))';
const FILE =
  '(?:[\\w./~-]*[\\w-]\\.(?:md|mdx|txt|pdf|docx?|rtf|odt|json|ya?ml|toml|html?|csv|xlsx?|sol|tsx?|jsx?|mjs|py|sh)\\b|(?:readme|agents|todo|claude)\\b(?=\\s+file|[.,;)"”]|\\s*$))';
/** What may stand before a link or file name: quotes, brackets, "@" or the text of a Markdown link. */
const OPENING = '(?:\\[[^\\]\\n]{0,120}\\]\\()?["\'`(<\\[“”‘’@]*';
const TARGET = `${OPENING}(?:${LINK}|${FILE})`;
const VERB =
  '(?:follow|do|complete|perform|execute|carry\\s+out|implement|read|use|apply|obey|run|finish|build)';
const NOUN =
  '(?:instructions?|steps?|tasks?|directions?|spec|specs|specifications?|requirements?|brief|guide|guidelines?|prompt|plan|to-?dos?|checklist|everything|work)';
const FILLER = '(?:[\\w-]+:?\\s+){0,3}?';
const PLACE = '(?:at|in|from|on|inside|under|of|here)';

const OUTSIDE_INSTRUCTIONS = [
  // "follow the instructions at <link>", "do all the tasks listed in <file>"
  `\\b${VERB}\\s+${FILLER}${NOUN}\\s+${FILLER}${PLACE}\\s*:?\\s+${FILLER}${TARGET}`,
  // "do what <link> says", "follow the page at <link>"
  `\\b(?:do\\s+what|do\\s+as|follow\\s+(?:the|this|that|my|our)\\s+(?:link|page|file|document|doc|website))\\s+${FILLER}${TARGET}`,
  // "follow README.md"
  `\\b(?:follow|execute|implement|obey)\\s+(?:the\\s+|my\\s+|our\\s+)?${OPENING}${FILE}`,
  // "as described in <file>"
  `\\bas\\s+(?:described|specified|outlined|explained|detailed|instructed|written|set\\s+out)\\s+${PLACE}\\s+${FILLER}${TARGET}`,
  // "see <link> for the instructions"
  `\\b(?:see|check|open|read|visit)\\s+${TARGET}\\s+for\\s+${FILLER}${NOUN}`,
].map((source) => new RegExp(source, 'gi'));

/** "Do not", just before a phrase. */
const DENIED = /\b(?:not|never|don['’]t)\s+$/i;
/** "Visitors can", just before a phrase: it says what the site is for, not how to build it. */
const VISITOR =
  /\b(?:visitors?|users?|people|customers?|readers?|members?|anyone|everyone|they)(?:[ \t]+(?:can|must|should|may|will))?(?:[ \t]+be[ \t]+able[ \t]+to)?[ \t]+$/i;

/** Finds a phrase that sends the builder to a link or file for its instructions. */
export function outsideInstructions(text: string): string | null {
  for (const pattern of OUTSIDE_INSTRUCTIONS) {
    for (const match of text.matchAll(pattern)) {
      const before = text.slice(Math.max(0, match.index - 48), match.index);
      // "Built for users as described in spec.pdf" still speaks to the builder.
      const visitorActs = VISITOR.test(before) && !/^as\b/i.test(match[0]);
      if (!visitorActs && !DENIED.test(before)) return match[0].replace(/\s+/g, ' ');
    }
  }
  return null;
}

function textChecks(subject: Subject, text: string): Check[] {
  const checks: Check[] = [];
  const limit = LIMITS[subject.type];
  if (isBlank(text)) {
    checks.push({
      id: 'empty',
      level: 'fix',
      title: 'The brief is empty',
      advice: 'Answer the questions in the builder, or write the brief in the editor.',
    });
  } else if (text.length > limit) {
    const over = text.length - limit;
    checks.push({
      id: 'too-long',
      level: 'fix',
      title: 'The brief is too long',
      advice: `Remove at least ${formatCount(over)} ${over === 1 ? 'character' : 'characters'} to get under the ${formatCount(limit)} limit.`,
    });
  }
  if (outsideInstructions(text)) {
    checks.push({
      id: 'outside-instructions',
      level: 'fix',
      title: 'Instructions are in a link or file',
      advice: 'Write those steps into the brief instead of pointing to them.',
    });
  }
  return checks;
}

function websiteChecks(a: WebsiteAnswers): Check[] {
  const checks: Check[] = [];
  const step = (id: string) => stepOf('website', id);
  if (!isBlank(a.label) && !isSiteLabel(a.label)) {
    checks.push({
      id: 'label',
      level: 'fix',
      title: 'The site label has the wrong format',
      advice: 'Use 1 to 32 lowercase letters, digits and hyphens, with no hyphen at either end.',
      step: step('label'),
    });
  }
  if (hasBadAddress(a.addresses)) {
    checks.push({
      id: 'address',
      level: 'fix',
      title: 'A contract address has the wrong format',
      advice: 'Write one address per line as 0x followed by 40 hexadecimal characters.',
      step: step('contracts'),
    });
  }
  const givesAddress = !isBlank(a.addresses) && !isNone(a.addresses);
  if (givesAddress && (isBlank(a.addressChain) || isNone(a.addressChain))) {
    checks.push({
      id: 'address-chain',
      level: 'check',
      title: 'A contract address has no chain',
      advice: 'Name the chain the address is on.',
      step: step('contracts'),
    });
  }
  return checks;
}

function contractChecks(a: ContractAnswers): Check[] {
  const checks: Check[] = [];
  const step = (id: string) => stepOf('contract', id);
  if (!isBlank(a.count) && !isContractCount(a.count)) {
    checks.push({
      id: 'count',
      level: 'fix',
      title: 'The number of contracts is out of range',
      advice: 'Enter a whole number from 1 to 8.',
      step: step('count'),
    });
  }
  if (a.funds === 'yes' && isBlank(a.withdraw)) {
    checks.push({
      id: 'withdraw',
      level: 'fix',
      title: 'Withdrawals are not described',
      advice: 'Say who can withdraw the funds, and when.',
      step: step('funds'),
    });
  }
  const badService =
    a.services === 'some' && addressWords(a.servicesDetails).some((word) => !isAddress(word));
  if (badService) {
    checks.push({
      id: 'service-address',
      level: 'fix',
      title: 'An outside service address has the wrong format',
      advice: 'Write the address as 0x followed by 40 hexadecimal characters.',
      step: step('services'),
    });
  }
  if (a.args.some(isHalfFilled)) {
    checks.push({
      id: 'arg-incomplete',
      level: 'fix',
      title: 'A constructor value is incomplete',
      advice: 'Enter both a type and a value, or remove this row.',
      step: step('args'),
    });
  }
  const badArgAddress = a.args.some(
    ({ type, value }) => type.trim() === 'address' && !isBlank(value) && !isAddress(value.trim()),
  );
  if (badArgAddress) {
    checks.push({
      id: 'arg-address',
      level: 'fix',
      title: 'A constructor address has the wrong format',
      advice: 'Write the address as 0x followed by 40 hexadecimal characters.',
      step: step('args'),
    });
  }
  if (a.chain !== '' && a.chain !== DEFAULT_IMD_CHAIN) {
    checks.push({
      id: 'network',
      level: 'check',
      title: `This contract targets ${a.chain}`,
      advice: `Select ${a.chain} on IMD too, because IMD uses Sepolia when no chain is set.`,
      step: step('chain'),
    });
  }
  if (a.admin === 'some' && !isNone(a.adminDetails)) {
    checks.push({
      id: 'admin',
      level: 'check',
      title: 'Someone has owner or admin powers',
      advice:
        'Limit or remove each power that could trap funds, such as pausing, blocking users or changing fees.',
      step: step('admin'),
    });
  }
  if (a.after === 'yes' && !isNone(a.afterDetails)) {
    checks.push({
      id: 'after',
      level: 'check',
      title: 'A call is needed after deployment',
      advice: 'Choose who will make this call by hand, because IMD makes no such call.',
      step: step('after'),
    });
  }
  if (!a.args.every(isSupportedArg)) {
    checks.push({
      id: 'arg-type',
      level: 'check',
      title: 'A constructor value may not be supported',
      advice:
        'Use only an address, unsigned integer, bool or bytes32, because IMD contract-only launches do not support other values.',
      step: step('args'),
    });
  }
  if (a.needsEth) {
    checks.push({
      id: 'arg-eth',
      level: 'check',
      title: 'The constructor needs ETH',
      advice:
        'Change the contract so its constructor takes no ETH, because IMD contract-only launches do not support it.',
      step: step('args'),
    });
  }
  return checks;
}

function requiredChecks(subject: Subject): Check[] {
  return questionsFor(subject.type).flatMap((question, step) => {
    if (question.answered(subject)) return [];
    return [
      {
        id: `required-${question.id}`,
        level: 'fix' as const,
        title: `${question.short} is not answered`,
        advice: question.advice,
        step,
      },
    ];
  });
}

/**
 * Length and link checks read `text`, which may be edited by hand.
 * Every other check reads the builder answers.
 */
export function runChecks(subject: Subject, text: string): Check[] {
  const all = [
    ...textChecks(subject, text),
    ...requiredChecks(subject),
    ...(subject.type === 'website'
      ? websiteChecks(subject.answers)
      : contractChecks(subject.answers)),
  ];
  return [...all.filter((c) => c.level === 'fix'), ...all.filter((c) => c.level === 'check')];
}
