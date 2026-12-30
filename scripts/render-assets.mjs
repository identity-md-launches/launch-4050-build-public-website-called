/**
 * Renders the three bitmap assets from the site's own code, so they never drift from it:
 *   src/assets/grain.png     film grain tile
 *   src/assets/ribbons.webp  still frame of the ribbons, for browsers without WebGL
 *   public/og.jpg            share image
 *
 * Run it only after changing src/lib/ribbons.ts, the headline or the palette, then rebuild.
 * It needs a finished build in dist/ and Playwright, which is not a dependency of this project:
 *   IMD_PLAYWRIGHT=/path/to/playwright/index.mjs node scripts/render-assets.mjs
 */
import { readFile, writeFile } from 'node:fs/promises';
import { serve, loadPlaywright } from '../tests/support.mjs';

const { chromium } = await loadPlaywright();
const site = await serve('dist');
const browser = await chromium.launch();
const page = await browser.newPage({ reducedMotion: 'reduce' });

const save = async (file, dataUrl) =>
  writeFile(file, Buffer.from(dataUrl.slice(dataUrl.indexOf(',') + 1), 'base64'));

// Grain: white and black specks on a transparent tile.
await page.goto(site.url);
await save(
  'src/assets/grain.png',
  await page.evaluate(() => {
    const canvas = Object.assign(document.createElement('canvas'), { width: 200, height: 200 });
    const context = canvas.getContext('2d');
    const tile = context.createImageData(200, 200);
    let seed = 7;
    // Six levels of strength keep the file small.
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < tile.data.length; i += 4) {
      const light = random() > 0.5 ? 255 : 0;
      tile.data.set([light, light, light, 51 * Math.floor(6 * random() ** 2)], i);
    }
    context.putImageData(tile, 0, 0);
    return canvas.toDataURL('image/png');
  }),
);

// Ribbons: the canvas alone, as WebP.
await page.setViewportSize({ width: 1440, height: 900 });
await page.addStyleTag({
  content: '#root > :not(.backdrop), .backdrop-grain { display: none !important } .backdrop { mask: none !important; max-height: none !important; }',
});
await page.waitForTimeout(500);
const still = (await page.screenshot({ type: 'png' })).toString('base64');
await save(
  'src/assets/ribbons.webp',
  await page.evaluate(async (data) => {
    const image = new Image();
    image.src = `data:image/png;base64,${data}`;
    await image.decode();
    const canvas = Object.assign(document.createElement('canvas'), { width: 960, height: 600 });
    canvas.getContext('2d').drawImage(image, 0, 0, 960, 600);
    return canvas.toDataURL('image/webp', 0.9);
  }, still),
);

// Share image: the same light with the wordmark and headline.
await page.setViewportSize({ width: 1200, height: 630 });
await page.goto(site.url);
await page.reload();
await page.addStyleTag({
  content: `
    .site-header { height: 112px; padding-inline: 64px; max-width: none }
    .site-header nav, main > :not(.hero), .hero > :not(.display, .lead), .site-footer { display: none !important }
    .wordmark { font-size: 32px }
    .backdrop { min-height: 0 !important; height: 630px !important; mask: none !important }
    .hero { justify-items: start !important; text-align: start !important; padding: 24px 64px !important }
    .hero .display { font-size: 84px !important; max-width: 14ch !important; color: var(--color-text) }
    .hero .lead { font-size: 28px; color: var(--color-text) }`,
});
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(500);
await page.screenshot({ path: 'public/og.jpg', type: 'jpeg', quality: 86 });

await browser.close();
site.close();
for (const file of ['src/assets/grain.png', 'src/assets/ribbons.webp', 'public/og.jpg']) {
  console.log(file, (await readFile(file)).length, 'bytes');
}
