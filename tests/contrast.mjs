/**
 * Measures text contrast from rendered pixels, because the text sits on glass over moving light.
 * It hides the text, reads the pixels behind each line, and takes the least favorable 1 percent.
 * The ribbons are sampled at several moments of their drift.
 *   npm run build && IMD_PLAYWRIGHT=/path/to/playwright/index.mjs npm run check:contrast
 */
import { loadPlaywright, serve } from './support.mjs';

const { chromium } = await loadPlaywright();
const site = await serve('dist');
const browser = await chromium.launch();
const MOMENTS = [0, 25, 60, 95, 140];
const PAGES = [
  ['#/'],
  // The templates without a draft, scrolled up to the brightest part of the light.
  ['#/', { drafts: {}, show: '#templates-title' }],
  ['#/template/escrow', { drafts: {} }],
  ['#/build/website/1', { drafts: {} }],
  ['#/build/website/6'],
  ['#/build/contract/1'],
  ['#/build/contract/6'],
  ['#/review/website'],
  ['#/shared/broken'],
  ['#/guide'],
];
const DRAFTS = {
  website: { answers: { name: 'Corner Books', label: 'Not Valid', addresses: '0x12' } },
  contract: { answers: { name: 'Time Lock', funds: 'yes', admin: 'some', adminDetails: 'Pause.' }, template: 'escrow' },
};

const measure = async (width, height, hash, { drafts = DRAFTS, show } = {}) => {
  const context = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce' });
  await context.addInitScript(([drafts]) => {
    for (const [type, draft] of Object.entries(drafts)) {
      localStorage.setItem(`briefsmith.draft.${type}`, JSON.stringify(draft));
    }
    const set = WebGLRenderingContext.prototype.uniform1f;
    WebGLRenderingContext.prototype.uniform1f = function (place, value) {
      return set.call(this, place, value + Number(sessionStorage.moment ?? 0));
    };
  }, [drafts]);
  const page = await context.newPage();
  const lowest = [];
  for (const moment of MOMENTS) {
    await page.goto(site.url + hash);
    await page.evaluate((value) => (sessionStorage.moment = value), moment);
    await page.reload();
    await page.evaluate(() => document.fonts.ready);
    if (show) await page.locator(show).evaluate((element) => window.scrollTo(0, element.getBoundingClientRect().top - 24));
    await page.waitForTimeout(150);
    const lines = await page.evaluate(() => {
      const found = [];
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      /** Lines scrolled out of a container are not on screen, though they still have a place. */
      const clipped = (element, y) => {
        for (let box = element.parentElement; box; box = box.parentElement) {
          if (getComputedStyle(box).overflowY !== 'auto') continue;
          const { top, bottom } = box.getBoundingClientRect();
          if (y < top || y > bottom) return true;
        }
        return false;
      };
      const add = (element, rects, text) => {
        const style = getComputedStyle(element);
        for (const { left, top, width: w, height: h } of rects) {
          const onTop = document.elementFromPoint(left + w / 2, top + h / 2);
          if (!onTop || !(element.contains(onTop) || onTop.contains(element))) continue;
          if (clipped(element, top) || clipped(element, top + h)) continue;
          if (w < 4 || h < 4 || left < 0 || top < 0 || left + w > innerWidth || top + h > innerHeight) continue;
          const large = parseFloat(style.fontSize) >= 24 || (parseFloat(style.fontSize) >= 18.66 && style.fontWeight >= 700);
          found.push({ left, top, w, h, color: style.color, large, text: text.trim().slice(0, 40) });
        }
      };
      while (walker.nextNode()) {
        const node = walker.currentNode;
        const element = node.parentElement;
        if (!node.data.trim() || !element.checkVisibility() || element.closest('.visually-hidden, .skip-link, option, :disabled')) continue;
        const range = document.createRange();
        range.selectNodeContents(node);
        add(element, range.getClientRects(), node.data);
      }
      for (const field of document.querySelectorAll('textarea, input[type=text]')) {
        // Inside the border, which is not text.
        const { left, top, width: w, height: h } = field.getBoundingClientRect();
        add(field, [{ left: left + 14, top: top + 8, width: w - 28, height: h - 16 }], `field ${field.id}`);
      }
      return found;
    });
    await page.addStyleTag({ content: '* { color: transparent !important; outline: none !important; text-decoration: none !important }' });
    const shot = (await page.screenshot()).toString('base64');
    const ratios = await page.evaluate(async ([data, items]) => {
      const image = new Image();
      image.src = `data:image/png;base64,${data}`;
      await image.decode();
      const canvas = Object.assign(document.createElement('canvas'), { width: image.width, height: image.height });
      const draw = canvas.getContext('2d', { willReadFrequently: true });
      draw.drawImage(image, 0, 0);
      const light = (rgb) => {
        const [r, g, b] = [...rgb].slice(0, 3).map((c) => ((c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      return items.map((item) => {
        const { data: pixels } = draw.getImageData(item.left, item.top, item.w, item.h);
        const values = [];
        for (let i = 0; i < pixels.length; i += 4) values.push(light([pixels[i], pixels[i + 1], pixels[i + 2]]));
        values.sort((a, b) => a - b);
        const text = light(item.color.match(/[\d.]+/g).map(Number));
        const at = (part) => values[Math.floor((values.length - 1) * part)];
        const behind = text > at(0.5) ? at(0.99) : at(0.01);
        return { ...item, ratio: (Math.max(text, behind) + 0.05) / (Math.min(text, behind) + 0.05) };
      });
    }, [shot, lines]);
    lowest.push(...ratios.map((line) => ({ ...line, moment })));
  }
  await context.close();
  const failing = lowest.filter(({ ratio, large }) => ratio < (large ? 3 : 4.5));
  const worst = lowest.sort((a, b) => a.ratio - b.ratio)[0];
  console.log(
    `${failing.length ? 'FAIL' : 'pass'}  ${width}  ${`${hash} ${show ?? ''}`.padEnd(24)} ${lowest.length} lines, lowest ${worst.ratio.toFixed(2)}:1 "${worst.text}" at ${worst.moment}s`,
  );
  return failing.length;
};

const jobs = PAGES.flatMap((page) => [[1440, 900, ...page], [390, 844, ...page]]);
let failures = 0;
await Promise.all(
  Array.from({ length: 4 }, async () => {
    for (let job = jobs.shift(); job; job = jobs.shift()) failures += await measure(...job);
  }),
);
await browser.close();
site.close();
process.exit(failures ? 1 : 0);
