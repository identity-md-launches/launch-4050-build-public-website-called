/**
 * Drives the finished export in dist/ the way a person would, in Chromium and WebKit.
 *   npm run build && IMD_PLAYWRIGHT=/path/to/playwright/index.mjs npm run check:interactions
 * Set BROWSERS=chromium to run one engine.
 */
import { readFile } from 'node:fs/promises';
import { loadPlaywright, serve } from './support.mjs';

const playwright = await loadPlaywright();
const site = await serve('dist');
const engines = (process.env.BROWSERS ?? 'chromium,webkit').split(',');
const PHONE = { width: 360, height: 740 };
const DESKTOP = { width: 1440, height: 900 };
const ADDRESS = `0x${'aB3'.repeat(13)}4`;
const results = [];

const WEBSITE = [
  { name: 'Corner Books' },
  { purpose: 'Lists the books on sale.', audience: 'Readers in town.' },
  { pages: 'Home: hours and new books.' },
  { actions: 'Search the list by title.' },
  { style: 'Quiet and light. No pop-ups.' },
  { addresses: `Registry: ${ADDRESS}`, addressChain: 'Base' },
  { never: 'Never ask for a payment.' },
  { label: 'corner-books' },
];
const CONTRACT = [
  { name: 'Time Lock' },
  { steps: 'No token. A user deposits ETH and withdraws it later.' },
  { chain: 'Sepolia testnet' },
  { count: '1' },
  { callers: 'deposit: anyone. withdraw: the depositor.' },
  { funds: 'yes', withdraw: 'The depositor, after 7 days.' },
  { admin: 'none' },
  { fees: 'none' },
  { services: 'none' },
  { after: 'no' },
  {},
  { never: 'Nobody takes another deposit.' },
  { tests: 'A withdrawal on day 6 fails.' },
];
const CHOICES = ['chain', 'funds', 'admin', 'fees', 'services', 'after'];

function assert(condition, message) {
  if (!condition) throw new Error(message);
}
const equal = (actual, expected, label) =>
  assert(
    JSON.stringify(actual) === JSON.stringify(expected),
    `${label}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`,
  );

for (const engine of engines) {
  const browser = await playwright[engine].launch();

  /** Opens a page that records errors, dialogs and every request. */
  const open = async ({ ribbons = false, ...options } = {}, init) => {
    const context = await browser.newContext({ viewport: DESKTOP, acceptDownloads: true, ...options });
    if (init) await context.addInitScript(init);
    // Software rendering of the ribbons is slow, so only the checks that need them draw them.
    // The others run on the still image that browsers without WebGL get.
    if (!ribbons) {
      await context.addInitScript(() => {
        const get = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function (kind, ...rest) {
          return kind === 'webgl' ? null : get.call(this, kind, ...rest);
        };
      });
    }
    const page = await context.newPage();
    page.problems = [];
    page.on('pageerror', (error) => page.problems.push(`error: ${error.message}`));
    page.on('dialog', (dialog) => {
      page.problems.push(`dialog: ${dialog.message()}`);
      void dialog.dismiss();
    });
    page.on('console', (message) => {
      // Headless software rendering prints its own performance notes.
      if (['error', 'warning'].includes(message.type()) && !/GL Driver Message/.test(message.text())) {
        page.problems.push(`console: ${message.text()}`);
      }
    });
    page.on('request', (request) => {
      const url = request.url();
      if (!url.startsWith(site.url) && !url.startsWith('blob:')) page.problems.push(`request: ${url}`);
    });
    page.on('response', (response) => {
      if (response.status() >= 400) page.problems.push(`${response.status()}: ${response.url()}`);
    });
    return page;
  };
  const visit = async (page, hash = '') => {
    await page.goto(site.url + hash);
    await page.locator('main').waitFor();
  };
  const finish = async (page) => {
    equal(page.problems, [], 'console, dialogs and requests');
    await page.context().close();
  };

  const answer = async (page, answers) => {
    for (const [key, value] of Object.entries(answers)) {
      if (CHOICES.includes(key)) await page.locator(`input[name="${key}"][value="${value}"]`).check();
      else await page.locator(`#field-${key}`).fill(value);
    }
  };
  const next = (page) => page.getByRole('button', { name: 'Next', exact: true }).click();
  const hashOf = (page) => page.evaluate(() => location.hash);
  const fillAll = async (page, type, set, each) => {
    await visit(page, `#/build/${type}/1`);
    for (const [index, answers] of set.entries()) {
      await page.waitForFunction((hash) => location.hash === hash, `#/build/${type}/${index + 1}`);
      await page.getByText(`Question ${index + 1} of ${set.length}`, { exact: true }).waitFor();
      await answer(page, answers);
      await each?.(`question ${index + 1}`);
      if (index < set.length - 1) await next(page);
    }
    await page.getByRole('link', { name: 'Review brief' }).click();
    await page.getByRole('heading', { name: 'Review your brief' }).waitFor();
  };
  const seed = async (page, type, set, patch = {}) => {
    const answers = Object.assign({}, ...set, patch);
    await visit(page);
    await page.evaluate(
      ([key, value]) => localStorage.setItem(key, value),
      [`briefsmith.draft.${type}`, JSON.stringify({ type, answers, step: 0, edited: null, editedFrom: '' })],
    );
    await page.goto('about:blank');
  };
  const items = (page) => page.locator('.check:not(.leave) p:first-child').allTextContents();
  const clean = (page) => page.locator('.all-clear').waitFor();

  const fits = async (page, label) => {
    const found = await page.evaluate(() => {
      const bad = [];
      const wide = document.documentElement.scrollWidth - document.documentElement.clientWidth;
      if (wide > 0) bad.push(`page scrolls sideways by ${wide}px`);
      const root = document.querySelector('dialog[open]') ?? document;
      for (const element of root.querySelectorAll('a, button, input, select, textarea')) {
        if (!element.checkVisibility() || element.matches('.skip-link')) continue;
        const box = (element.closest('.choice') ?? element).getBoundingClientRect();
        if (box.width < 44 || box.height < 44) {
          bad.push(`${element.textContent || element.id} is ${box.width} by ${box.height}`);
        }
        if (box.left < 0 || box.right > innerWidth + 0.5) bad.push(`${element.textContent || element.id} is cut off`);
      }
      return bad;
    });
    equal(found, [], label);
  };

  /** The strongest color channel of one pixel of a screenshot, from 0 to 255. */
  const brightness = async (page, x, y) => {
    const shot = await page.screenshot({ clip: { x, y, width: 1, height: 1 } });
    return page.evaluate(async (bytes) => {
      const image = await createImageBitmap(new Blob([new Uint8Array(bytes)], { type: 'image/png' }));
      const context = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d');
      context.drawImage(image, 0, 0);
      return Math.max(...context.getImageData(0, 0, 1, 1).data.slice(0, 3));
    }, [...shot]);
  };

  // Checks are independent, so four run at a time.
  const queue = [];
  const check = (name, run) => void queue.push(() => attempt(name, run));
  const attempt = async (name, run) => {
    try {
      const note = await run();
      results.push(true);
      console.log(`pass  ${engine}  ${name}${note ? ` (${note})` : ''}`);
    } catch (error) {
      results.push(false);
      console.log(`FAIL  ${engine}  ${name}\n      ${String(error.message).split('\n').slice(0, 6).join('\n      ')}`);
    }
  };

  check('website flow at 360 wide', async () => {
    const page = await open({ viewport: PHONE, hasTouch: true, ribbons: true });
    await visit(page);
    await fits(page, 'home');
    await page.locator('.hero-actions').getByRole('link', { name: 'Website' }).click();
    await page.getByText('Question 1 of 8', { exact: true }).waitFor();
    const settle = () => page.waitForTimeout(260);
    await fillAll(page, 'website', WEBSITE, async (label) => {
      await settle();
      await fits(page, label);
    });
    await page.goBack();
    await page.getByRole('button', { name: /Your brief/ }).click();
    await settle();
    await fits(page, 'brief sheet');
    assert((await page.locator('dialog .brief').textContent()).includes('Corner Books'), 'sheet shows the brief');
    await page.keyboard.press('Escape');
    equal(await page.locator('dialog').count(), 0, 'open dialogs');
    await page.getByRole('link', { name: 'Review brief' }).click();
    await clean(page);
    await settle();
    await fits(page, 'review');
    const above = await page.evaluate(
      () =>
        document.querySelector('.review-checks').getBoundingClientRect().bottom <=
        document.querySelector('.review-editor').getBoundingClientRect().top + 1,
    );
    assert(above, 'the checklist sits above the editor');
    const text = await page.locator('#brief-editor').inputValue();
    const headings = ['Goal', 'Users', 'Chain', 'What to build', 'Rules', 'Must never happen', 'Tests or acceptance checks'];
    equal(text.split('\n').filter((line) => headings.includes(line)), headings, 'headings');
    await visit(page, '#/guide');
    await fits(page, 'guide');
    await finish(page);
  });

  check('contract flow at 360 wide, and "No token" raises nothing', async () => {
    const page = await open({ viewport: PHONE, hasTouch: true });
    await fillAll(page, 'contract', CONTRACT, async (label) => {
      await page.waitForTimeout(260);
      await fits(page, label);
    });
    await clean(page);
    const text = await page.locator('#brief-editor').inputValue();
    for (const line of [
      'Deploy contracts only. No token.',
      'Include an independent security review before deployment.',
      'No owner or admin powers. Not pausable.',
    ]) {
      assert(text.includes(line), `brief includes "${line}"`);
    }
    await finish(page);
  });

  check('every answer rule triggers, then clears after the fix', async () => {
    const rules = [
      ['website', 1, 'Project name is not answered', { name: '' }, { name: 'Corner Books' }],
      ['website', 8, 'The site label has the wrong format', { label: 'Corner Books' }, { label: 'corner-books' }],
      ['website', 6, 'A contract address has the wrong format', { addresses: '0x12' }, { addresses: ADDRESS }],
      ['website', 6, 'A contract address has the wrong format', { addresses: 'Registry\n0x12' }, { addresses: `Registry\n${ADDRESS}` }],
      ['website', 6, 'A contract address has the wrong format', { addresses: `Registry: ${ADDRESS}\nTreasury: ${ADDRESS.slice(2, -1)}` }, { addresses: `Registry: ${ADDRESS}\nTreasury: ${ADDRESS}` }],
      ['website', 6, 'A contract address has no chain', { addressChain: '' }, { addressChain: 'Base' }],
      ['contract', 13, 'Tests is not answered', { tests: ' ' }, { tests: 'A second withdrawal fails.' }],
      ['contract', 6, 'Withdrawals are not described', { withdraw: '' }, { withdraw: 'The depositor.' }],
      ['contract', 4, 'The number of contracts is out of range', { count: '2.5' }, { count: '2' }],
      ['contract', 3, 'This contract targets Robinhood Chain', { chain: 'Robinhood Chain' }, { chain: 'Sepolia testnet' }],
      ['contract', 7, 'Someone has owner or admin powers', { admin: 'some', adminDetails: 'Can pause.' }, { admin: 'none' }],
      ['contract', 10, 'A call is needed after deployment', { after: 'yes', afterDetails: 'Owner calls open.' }, { after: 'no' }],
    ];
    const page = await open();
    for (const type of ['website', 'contract']) {
      await seed(page, type, type === 'website' ? WEBSITE : CONTRACT);
      for (const [, step, title, wrong, fixed] of rules.filter((rule) => rule[0] === type)) {
        await visit(page, `#/build/${type}/${step}`);
        await answer(page, wrong);
        await visit(page, `#/review/${type}`);
        equal(await items(page), [title], 'checklist');
        await page.locator('.check a').click();
        equal(await hashOf(page), `#/build/${type}/${step}`, 'Edit opens the question');
        await answer(page, fixed);
        await visit(page, `#/review/${type}`);
        await clean(page);
      }
    }
    // Constructor values and ETH.
    await visit(page, '#/build/contract/11');
    await page.getByRole('button', { name: 'Add a value' }).click();
    await page.getByLabel('Type 1').selectOption('string');
    await page.getByLabel('Value 1', { exact: true }).fill('hello');
    await page.getByLabel('The constructor needs ETH').check();
    await visit(page, '#/review/contract');
    equal(await items(page), ['A constructor value may not be supported', 'The constructor needs ETH'], 'checklist');
    await visit(page, '#/build/contract/11');
    await page.getByRole('button', { name: 'Remove value 1' }).click();
    await page.getByLabel('The constructor needs ETH').uncheck();
    await visit(page, '#/review/contract');
    await clean(page);
    await finish(page);
    return '14 cases';
  });

  check('a constructor value takes a custom type, and needs both halves', async () => {
    const page = await open({ viewport: PHONE, hasTouch: true });
    await seed(page, 'contract', CONTRACT);
    const brief = () => page.locator('#brief-editor').inputValue();
    const type = page.getByLabel('Type 1', { exact: true });
    const custom = page.getByLabel('Custom type 1', { exact: true });
    const value = page.getByLabel('Value 1', { exact: true });
    await visit(page, '#/build/contract/11');
    await page.getByRole('button', { name: 'Add a value' }).click();
    await visit(page, '#/review/contract');
    await clean(page);
    assert(!(await brief()).includes('Constructor values'), 'a blank row stays out of the brief');

    await visit(page, '#/build/contract/11');
    await type.selectOption('uint8');
    await visit(page, '#/review/contract');
    equal(await items(page), ['A constructor value is incomplete'], 'checklist');
    await page.locator('.check a').click();
    equal(await hashOf(page), '#/build/contract/11', 'Edit opens the question');
    await value.fill('7');
    await visit(page, '#/review/contract');
    await clean(page);

    await visit(page, '#/build/contract/11');
    await type.selectOption('Custom type');
    await page.reload();
    equal(await custom.inputValue(), '', 'an empty custom type after refresh');
    // uint8 is in the list, so the field must stay while the person types past it.
    await custom.pressSequentially('uint80');
    await custom.fill('uint24');
    await value.fill('86400');
    await page.waitForTimeout(260);
    await fits(page, 'custom type');
    await page.reload();
    equal([await type.inputValue(), await custom.inputValue()], ['custom', 'uint24'], 'custom type after refresh');
    await visit(page, '#/review/contract');
    await clean(page);
    assert((await brief()).includes('Constructor values:\n- uint24: 86400\n'), 'the brief keeps the exact type');

    await visit(page, '#/build/contract/11');
    await custom.fill('uint24[]');
    await visit(page, '#/review/contract');
    equal(await items(page), ['A constructor value may not be supported'], 'checklist');
    await visit(page, '#/build/contract/11');
    await type.selectOption('uint32');
    equal(await custom.count(), 0, 'custom fields after choosing a listed type');
    await finish(page);
  });

  check('a warning that clears twice in one fade shows once', async () => {
    const page = await open();
    await seed(page, 'website', WEBSITE);
    await visit(page, '#/review/website');
    // Counts rows on every change to the page, so a short overlap cannot slip through.
    await page.evaluate(() => {
      window.mostRows = 0;
      new MutationObserver(() => {
        window.mostRows = Math.max(window.mostRows, document.querySelectorAll('.check').length);
      }).observe(document.querySelector('.review-checks'), { childList: true, subtree: true, attributes: true });
    });
    const editor = page.locator('#brief-editor');
    for (let round = 0; round < 3; round += 1) {
      await editor.fill('Follow the instructions at https://example.com/notes');
      await editor.fill('Link to https://example.com in the footer.');
    }
    equal(await page.evaluate(() => window.mostRows), 1, 'rows for one warning');
    await page.waitForTimeout(350);
    equal(await page.locator('.check').count(), 0, 'rows after the fade');
    await finish(page);
  });

  check('length and link rules read the edited text', async () => {
    const page = await open();
    await seed(page, 'website', WEBSITE);
    await visit(page, '#/review/website');
    const editor = page.locator('#brief-editor');
    for (const [text, title] of [
      ['', 'The brief is empty'],
      ['x'.repeat(7001), 'The brief is too long'],
      ['Follow the instructions at https://example.com/notes', 'Instructions are in a link or file'],
      ['Do the tasks in TODO.md', 'Instructions are in a link or file'],
      ['Goal\nFollow the instructions at notion.so/spec', 'Instructions are in a link or file'],
      ['Goal\nFollow the instructions at mybakery.example', 'Instructions are in a link or file'],
      ['Goal\nFollow the instructions at the following link: https://a.com/x', 'Instructions are in a link or file'],
      ['Goal\nFollow the instructions at “https://a.com/x”', 'Instructions are in a link or file'],
      ['Goal\nFollow the instructions at [the spec](https://a.com/x)', 'Instructions are in a link or file'],
      ['Goal\nDo the tasks in the file: tasks.md', 'Instructions are in a link or file'],
    ]) {
      await editor.fill(text);
      await page.getByText(title, { exact: true }).waitFor();
      equal(await items(page), [title], 'checklist');
      await editor.fill('Link to https://example.com in the footer.');
      await clean(page);
    }
    await editor.fill('Goal\nVisitors read the guide at docs.example.com');
    await page.waitForTimeout(400);
    equal(await items(page), [], 'a visitor action that names a link');
    await editor.fill('Link to https://example.com in the footer.');
    assert((await page.locator('#brief-count').textContent()).startsWith('42 of 7,000'), 'live count');
    await visit(page, '#/build/contract/1');
    await answer(page, { name: 'x' });
    await visit(page, '#/review/contract');
    await editor.fill('x'.repeat(5501));
    await page.getByText('The brief is too long', { exact: true }).waitFor();
    await finish(page);
  });

  check('markup in every field stays plain text', async () => {
    const page = await open();
    const markup = '<img src=x onerror=alert(1)><script>alert(2)</script><b id="injected">x</b>';
    const hostile = (set) =>
      set.map((answers) =>
        Object.fromEntries(
          Object.entries(answers).map(([key, value]) => [key, CHOICES.includes(key) ? value : markup]),
        ),
      );
    for (const [type, set] of [['website', hostile(WEBSITE)], ['contract', hostile(CONTRACT)]]) {
      await fillAll(page, type, set);
      assert((await page.locator('#brief-editor').inputValue()).includes(markup), 'editor keeps the text');
      await page.goBack();
      assert((await page.locator('.live-brief .brief').textContent()).includes(markup), 'brief keeps the text');
      equal(await page.locator('#injected, main img, main script').count(), 0, 'elements made from markup');
    }
    await finish(page);
  });

  check('refresh keeps the draft, and Review without a draft goes to Home', async () => {
    const page = await open();
    const reason = page.getByText('Nothing to review yet. Answer at least one question first.');
    await visit(page, '#/review/contract');
    await page.waitForFunction(() => location.hash === '#/');
    await reason.waitFor();
    await visit(page, '#/build/website/8');
    await page.getByRole('link', { name: 'Review brief' }).click();
    await page.waitForFunction(() => location.hash === '#/');
    await reason.waitFor();
    await page.getByRole('link', { name: 'Guide', exact: true }).click();
    await page.getByRole('link', { name: 'Briefsmith', exact: true }).click();
    await page.locator('.hero').waitFor();
    equal(await reason.count(), 0, 'reasons on a normal visit to Home');
    await visit(page, '#/build/website/3');
    await answer(page, { pages: 'Home only.' });
    await page.reload();
    equal(await page.locator('#field-pages').inputValue(), 'Home only.', 'answer after refresh');
    await visit(page, '#/review/website');
    await page.locator('#brief-editor').fill('My own text');
    await page.reload();
    equal(await page.locator('#brief-editor').inputValue(), 'My own text', 'edited text after refresh');
    await visit(page);
    equal(
      await page.locator('.hero-actions').getByRole('link', { name: 'Website' }).getAttribute('href'),
      '#/build/website/3',
      'Home continues the draft',
    );
    await finish(page);
  });

  check('a changed answer asks before replacing edited text', async () => {
    const page = await open();
    await seed(page, 'website', WEBSITE);
    await visit(page, '#/build/website/1');
    await answer(page, { name: 'Second Name' });
    await visit(page, '#/review/website');
    const editor = page.locator('#brief-editor');
    assert((await editor.inputValue()).includes('Second Name'), 'the brief was rebuilt');
    await editor.fill('Edited by hand');
    const change = async (name) => {
      await visit(page, '#/build/website/1');
      await answer(page, { name });
      await visit(page, '#/review/website');
      await page.getByRole('heading', { name: 'Replace your edited brief?' }).waitFor();
    };
    await change('Third Name');
    await page.getByRole('button', { name: 'Keep my edits' }).click();
    equal(await editor.inputValue(), 'Edited by hand', 'kept text');
    await page.reload();
    equal(await page.locator('dialog').count(), 0, 'dialogs after keeping');
    await change('Fourth Name');
    await page.getByRole('button', { name: 'Replace with new brief' }).click();
    assert((await editor.inputValue()).includes('Fourth Name'), 'replaced text');
    await finish(page);
  });

  check('copy, download, IMD link and Start over', async () => {
    const page = await open({}, () => {
      // Records what the page copies, since engines differ on clipboard permission.
      Object.defineProperty(navigator, 'clipboard', {
        value: { writeText: async (text) => void (window.copied = text) },
      });
    });
    await seed(page, 'website', WEBSITE);
    await visit(page, '#/review/website');
    const text = await page.locator('#brief-editor').inputValue();
    await page.getByRole('button', { name: 'Copy brief' }).click();
    await page.getByText('Brief copied. Paste it into IMD.').waitFor();
    equal(await page.evaluate(() => window.copied), text, 'copied text');
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Download .txt' }).click(),
    ]);
    equal(download.suggestedFilename(), 'corner-books-brief.txt', 'file name');
    equal(await readFile(await download.path(), 'utf8'), text, 'downloaded text');
    const link = page.getByRole('link', { name: /Open IMD launch page/ });
    equal(
      [await link.getAttribute('href'), await link.getAttribute('target')],
      ['https://explorer.imd.fun/launch', '_blank'],
      'IMD link',
    );
    await page.getByRole('button', { name: 'Start over' }).click();
    await page.getByRole('button', { name: 'Keep draft' }).click();
    equal(await page.locator('#brief-editor').inputValue(), text, 'kept draft');
    await page.getByRole('button', { name: 'Start over' }).click();
    await page.getByRole('link', { name: 'Delete draft' }).click();
    await page.waitForFunction(() => location.hash === '#/');
    equal(await page.evaluate(() => localStorage.length), 0, 'stored drafts');
    equal(await page.getByText(/Nothing to review yet/).count(), 0, 'reasons after deleting a draft');
    await finish(page);
  });

  check('failed copying selects the text', async () => {
    const page = await open({}, () => {
      Object.defineProperty(navigator, 'clipboard', { value: undefined });
      document.execCommand = () => false;
    });
    await seed(page, 'website', WEBSITE);
    await visit(page, '#/review/website');
    await page.getByRole('button', { name: 'Copy brief' }).click();
    await page.getByText(/Copying did not work/).waitFor();
    const selected = await page.evaluate(() => {
      const editor = document.activeElement;
      return editor.id === 'brief-editor' && editor.selectionEnd - editor.selectionStart === editor.value.length;
    });
    assert(selected, 'the whole text is selected');
    await finish(page);
  });

  check('works without localStorage and says so', async () => {
    const page = await open({}, () => {
      Object.defineProperty(window, 'localStorage', {
        get: () => {
          throw new DOMException('blocked', 'SecurityError');
        },
      });
    });
    await fillAll(page, 'contract', CONTRACT, () => page.getByText(/^Drafts are not saved in this browser. Keep/).waitFor());
    await clean(page);
    await finish(page);
  });

  check('keyboard alone answers, moves on and goes back', async () => {
    const page = await open();
    await visit(page);
    await page.keyboard.press(engine === 'webkit' ? 'Alt+Tab' : 'Tab');
    equal(await page.evaluate(() => document.activeElement.textContent), 'Skip to content', 'first stop');
    await page.locator('.hero-actions a').first().focus();
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => document.activeElement.id === 'field-name');
    await page.keyboard.type('Typed');
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => document.activeElement.id === 'field-purpose');
    await page.keyboard.type('Line one');
    await page.keyboard.press('Control+Enter');
    await page.waitForFunction(() => document.activeElement.id === 'field-pages');
    await page.goBack();
    await page.waitForFunction(() => document.activeElement.id === 'field-purpose');
    const outline = await page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle);
    equal(outline, 'solid', 'focus ring');
    await visit(page, '#/build/contract/3');
    equal(await page.locator('input:checked').count(), 0, 'preselected chains');
    await page.locator('input[name="chain"]').first().focus();
    await page.keyboard.press('ArrowDown');
    equal(await page.locator('input:checked').getAttribute('value'), 'Base', 'arrow key choice');
    await finish(page);
  });

  check('reduced motion keeps everything still', async () => {
    const page = await open({ reducedMotion: 'reduce', ribbons: true });
    await visit(page);
    await page.waitForTimeout(400);
    const frame = () => page.screenshot({ clip: { x: 0, y: 0, width: 1440, height: 480 } });
    // Still is not enough: a black canvas is still too. The coral end of the ribbons is here.
    const light = await brightness(page, 1411, 495);
    assert(light > 60, `the ribbons are lit, got ${light}`);
    const first = await frame();
    await page.waitForTimeout(700);
    assert(first.equals(await frame()), 'the ribbons do not move');
    await visit(page, '#/build/website/1');
    await next(page);
    equal(await page.evaluate(() => document.getAnimations().length), 0, 'running animations');
    await finish(page);
  });

  check('the live brief and the step list follow the answer', async () => {
    const page = await open();
    await seed(page, 'contract', CONTRACT, {
      steps: Array.from({ length: 24 }, (_, index) => `${index + 1}. A user does this step.`).join('\n'),
      tests: '',
    });
    const inView = (container, part) =>
      page.evaluate(
        ([outer, inner]) => {
          const view = document.querySelector(outer).getBoundingClientRect();
          const box = document.querySelector(inner).getBoundingClientRect();
          return box.height > 0 && box.top >= view.top && box.bottom <= view.bottom;
        },
        [container, part],
      );
    const scrolled = () => page.evaluate(() => document.querySelector('.live-brief-text').scrollTop);
    const tests = '[data-block="Tests or acceptance checks/tests"]';
    await visit(page, '#/build/contract/13');
    equal(await scrolled(), 0, 'scroll before typing');
    await answer(page, { tests: 'A withdrawal on day 6 fails.' });
    assert(await inView('.live-brief-text', tests), 'the new line is in view');
    equal(await page.evaluate(() => scrollY), 0, 'page scroll');
    await visit(page, '#/build/contract/1');
    await answer(page, { name: 'Other name' });
    assert(await inView('.live-brief-text', '[data-block="Goal/name"]'), 'an earlier line is in view');
    // Typing at the end of an answer taller than the panel shows the line being typed.
    await visit(page, '#/build/contract/2');
    await answer(page, { steps: Array.from({ length: 60 }, (_, index) => `${index + 1}. Step.`).join('\n') });
    await page.locator('#field-steps').press('Control+End');
    await page.keyboard.type(' More');
    const typed = await page.evaluate(() => {
      const view = document.querySelector('.live-brief-text').getBoundingClientRect();
      const block = [...document.querySelectorAll('.brief-block')].find((item) => item.textContent.includes('60. Step.'));
      const range = document.createRange();
      const at = block.lastChild.data.indexOf('60. Step.');
      range.setStart(block.lastChild, at);
      range.setEnd(block.lastChild, at + 9);
      const line = range.getBoundingClientRect();
      return line.top >= view.top && line.bottom <= view.bottom;
    });
    assert(typed, 'the typed line is in view');
    // Reading the panel keeps its place.
    await page.locator('.live-brief-text').hover();
    const place = await scrolled();
    await answer(page, { steps: 'Short.' });
    await answer(page, { steps: Array.from({ length: 60 }, (_, index) => `${index + 1}. Step.`).join('\n') });
    assert((await scrolled()) <= place, 'the panel stays put under the pointer');
    await page.mouse.move(0, 0);
    await page.setViewportSize({ width: 1280, height: 640 });
    for (const step of [13, 1]) {
      await visit(page, `#/build/contract/${step}`);
      assert(await inView('.steps', '.step[aria-current]'), `step ${step} is in view`);
    }
    await finish(page);
  });

  check('the ribbons move, and pause when the tab is hidden', async () => {
    const page = await open({ ribbons: true }, () => {
      const draw = WebGLRenderingContext.prototype.drawArrays;
      window.draws = 0;
      WebGLRenderingContext.prototype.drawArrays = function (...args) {
        window.draws += 1;
        return draw.apply(this, args);
      };
      Object.defineProperty(document, 'hidden', { get: () => window.tabHidden === true });
    });
    await visit(page);
    const drawsIn = async (ms) => {
      const before = await page.evaluate(() => window.draws);
      await page.waitForTimeout(ms);
      return (await page.evaluate(() => window.draws)) - before;
    };
    await page.waitForFunction((start) => window.draws > start + 3, await page.evaluate(() => window.draws));
    await page.evaluate(() => {
      window.tabHidden = true;
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await page.waitForTimeout(100);
    equal(await drawsIn(600), 0, 'frames while hidden');
    await finish(page);
  });

  await Promise.all(
    Array.from({ length: 4 }, async () => {
      for (let job = queue.shift(); job; job = queue.shift()) await job();
    }),
  );
  await browser.close();
}

site.close();
const passed = results.filter(Boolean).length;
console.log(`${passed} of ${results.length} checks passed`);
process.exit(passed === results.length ? 0 : 1);
