# Briefsmith

A static site that helps people write a clear build request for IMD before they pay for one. It asks plain questions, assembles a brief from fixed templates, warns about common problems, and lets people copy the text and open IMD. They submit and pay on IMD.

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
npm test                      # 73 tests: every checklist rule, the brief, drafts
npm run check:interactions    # both flows and all states in Chromium and WebKit
npm run check:contrast        # text contrast from rendered pixels
```

The last two drive the export in `dist/` and need Playwright, which is not a dependency of this project. Install it anywhere and point to it:

```sh
npm install --prefix ~/pw playwright
npx --prefix ~/pw playwright install chromium webkit
export IMD_PLAYWRIGHT=~/pw/node_modules/playwright/index.mjs
```

Results, the design review and known limits are in [docs/validation.md](docs/validation.md).

## Where things are

| Path | What it holds |
| --- | --- |
| `src/lib/questions.ts` | Every question, its example and when it counts as answered |
| `src/lib/brief.ts` | The templates that turn answers into the brief |
| `src/lib/checks.ts` | Every checklist rule |
| `src/lib/samples.ts` | The example projects on Home and in the guide |
| `src/lib/storage.ts` | Reading and writing drafts |
| `src/lib/useFollowBrief.ts`, `src/lib/reveal.ts` | Keeping the changed line and the current step in view |
| `src/lib/ribbons.ts` | The moving light behind the pages |
| `src/pages/`, `src/components/` | Pages and shared parts |
| `src/styles/` | Tokens, base type, components and page layout |
| `scripts/render-assets.mjs` | Redraws the share image, still background and grain |

The design system is described in [DESIGN.md](DESIGN.md).

To change a character limit, edit `LIMITS` in `src/lib/types.ts`. The home headline also appears in `index.html` and in `public/og.jpg`; after changing it, build, run `scripts/render-assets.mjs` and build again.

## Font license

Geist and Geist Mono are bundled under the SIL Open Font License 1.1. The license ships with the site as `geist-license.txt`.
