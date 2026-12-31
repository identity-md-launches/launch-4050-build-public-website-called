# Briefsmith

A static site that helps people write a clear build request for IMD before they pay for one. It asks plain questions, assembles a brief from fixed templates, warns about common problems, and lets people copy the text, share it as a link and open IMD. Six fictional templates give a filled-in place to start. They submit and pay on IMD.

There is no backend, account, analytics, wallet or IMD API call. Drafts stay in the browser's localStorage. The finished site is in `dist/`.

## Install, preview and rebuild

You need Node 22.12 or later.

```sh
npm ci            # install the exact versions in package-lock.json
npm run dev       # work on the source with live reload
npm run build     # typecheck, then write the static export to dist/
npm run preview   # serve dist/ locally
```

To host the site, upload the contents of `dist/` to any static host. Asset URLs are relative and routes live in the hash (`#/build/website/3`), so it works at a subpath, an IPFS gateway or an ENS name without server rules.

`npm run dev` writes nothing to `dist/`. Run `npm run build` after every source change and commit `dist/` with it. Do not commit `node_modules`.

## Checks

```sh
npm run typecheck
npm test                      # 106 tests: checklist rules, the brief, drafts, templates, shared links
npm run check:interactions    # both flows and all states in Chromium and WebKit
npm run check:contrast        # text contrast from rendered pixels
```

The last two drive the export in `dist/` and need Playwright, which is not a dependency of this project. Install it anywhere and point to it:

```sh
npm install --prefix ~/pw playwright
npx --prefix ~/pw playwright install chromium webkit
export IMD_PLAYWRIGHT=~/pw/node_modules/playwright/index.mjs
```

`BROWSERS=chromium` runs one engine, and `ONLY="template"` runs the interaction checks whose name has that text.

Results, the design review and known limits are in [docs/validation.md](docs/validation.md).

## Where things are

| Path | What it holds |
| --- | --- |
| `src/lib/questions.ts` | Every question, its example and when it counts as answered |
| `src/lib/brief.ts` | The templates that turn answers into the brief |
| `src/lib/checks.ts` | Every checklist rule |
| `src/lib/samples.ts` | The example projects in the Home preview and in the guide |
| `src/lib/templates.ts` | The six templates. An `id` is used in links and saved drafts, so keep it |
| `src/lib/share.ts` | Packing a brief into a link and reading it back, with the size limits |
| `src/lib/router.ts` | Every address, and `SITE_URL`, where copied links point |
| `src/lib/storage.ts` | Reading and writing drafts |
| `src/lib/useFollowBrief.ts`, `src/lib/reveal.ts` | Keeping the changed line and the current step in view |
| `src/lib/ribbons.ts` | The moving light behind the pages |
| `src/pages/`, `src/components/` | Pages and shared parts |
| `src/styles/` | Tokens, base type, components and page layout |
| `scripts/render-assets.mjs` | Redraws the share image, still background and grain |

The design system is described in [DESIGN.md](DESIGN.md).

To change a character limit, edit `LIMITS` in `src/lib/types.ts`. The home headline also appears in `index.html` and in `public/og.jpg`; after changing it, build, run `scripts/render-assets.mjs` and build again.

## Links

| Address | Opens |
| --- | --- |
| `#/template/portfolio` | Home with that template's preview open. Also `product`, `event`, `community`, `escrow` and `registry`. An unknown name goes to Home |
| `#/shared/...` | A read-only page with a shared brief |

Copied links always start with `https://briefsmith.imd.site/`, also when the site runs somewhere else. To move the site, change `SITE_URL`.

A shared link holds the brief type, the answers and any hand-edited text, compressed by the browser. There is no server, so a link cannot be withdrawn, and anyone who has it can read all three. Text removed only by hand on Review is still in the answers, and the page says so. The part of an address after `#` is not sent to the web server. A link holds at most 32,000 characters of data. A template's link is under 5,000, but some chat apps cut long addresses, and a cut link shows "This shared link could not be opened."

## Font license

Geist and Geist Mono are bundled under the SIL Open Font License 1.1. The license ships with the site as `geist-license.txt`.
