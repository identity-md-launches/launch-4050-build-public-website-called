# Briefsmith design system

This describes what the source implements. Tokens live in `src/styles/tokens.css`, type and motion in `src/styles/base.css`, shared parts in `src/styles/components.css`, and page layout in `src/styles/pages.css`.

## Overview

Briefsmith is for people who want to order a website or a smart contract from IMD and may not be technical. The site has one visual idea: silky ribbons of light behind dark glass. Everything on the glass is plain and precise, so the light carries the atmosphere and the text carries the work.

- One glass panel per task. Parts inside it are divided by thin lines, never by more cards.
- Home gets the light at full strength. Builder, Review, Guide and a shared brief get it dimmed.
- The orange fill marks the next step. On Home, Website and Smart contract share it because they are equal choices, and the preview shows its own Next.

## Colors

Primitives are named by hue and used only by the role tokens. Components use role tokens.

| Role token | Value | Use |
| --- | --- | --- |
| `--color-bg` | `#06161a` | Page |
| `--color-glass` | `rgb(8 27 32 / 0.84)` | `.panel`. From 1080px it is `0.74` with a 24px backdrop blur |
| `--color-solid` | `#0b2026` | Dialogs, the phone dock, notices |
| `--color-field` | `rgb(3 14 17 / 0.62)` | Inputs and choices |
| `--color-hover` | `rgb(243 246 241 / 0.08)` | Hover, current step |
| `--color-border` | `rgb(224 244 244 / 0.16)` | Panel edge and dividers |
| `--color-border-control` | `rgb(224 244 244 / 0.44)` | Edges of anything you can operate |
| `--color-text` | `#f3f6f1` | Text |
| `--color-text-muted` | `#b3c6c7` | Examples, help, brief body |
| `--color-action`, `--color-action-hover` | `#ff9d57`, `#ffb47e` | Main button fill only |
| `--color-on-action` | `#1f0f04` | Text on the main button |
| `--color-fix` | `#ff9483` | Needs fixing, field errors, over the limit |
| `--color-check` | `#f0ca74` | Worth checking, storage notice edge |
| `--color-passed` | `#7fe0a3` | "No common problems found" only |
| `--color-focus` | `#92ebf2` | Focus ring, text selection |

State never depends on color alone. Needs fixing is a filled diamond, Worth checking is an open circle, and both have a written heading.

Measured contrast is in `docs/validation.md`. The lowest pair found is 5.21:1, for the footer over the light on a phone.

## Typography

Geist Variable for the interface and Geist Mono Variable for brief text, both self-hosted from the `@fontsource-variable` packages. Fallbacks are `system-ui` and `ui-monospace`. Weights in use: 400, 500 and 600.

| Class | Size | Line height | Tracking | Use |
| --- | --- | --- | --- | --- |
| `.display` | 40px, 72px from 720px | 1.04 | -0.045em | Home headline |
| `.headline` | 28px, 40px from 720px | 1.1 | -0.035em | Page titles, Home section |
| `.title` | 28px | 1.16 | -0.03em | Questions, dialogs, guide sections |
| `.title-small` | 20px | 1.3 | -0.015em | Headings inside a panel |
| `.lead` | 20px | 1.5 | normal | One line under a page title, up to 60 characters wide |
| body, `.label` | 16px | 1.5 | normal | Text, fields. `.label` is weight 500 |
| `.small` | 14px | 1.5 | normal | Help, counts, footer |
| `.brief` | 14px mono | 1.6 | normal | Brief text |

Headings balance their lines. Paragraphs avoid a single last word. Changing numbers use tabular figures. The Review editor is 16px on phones so iOS does not zoom, and 14px from 1080px.

## Layout

Spacing follows an 8px grid: `--space-1` 8, `--space-2` 16, `--space-3` 24, `--space-4` 32, `--space-6` 48, `--space-8` 64, `--space-12` 96. `--space-half` (4px) and 10 to 12px insets appear only inside controls and text pairs. Content is at most 1280px wide with a 16px gutter, 32px from 720px.

| Width | Builder (`.workspace`) | Review | Guide |
| --- | --- | --- | --- |
| Under 720px | One question. "Your brief", Back and Next fixed at the bottom. The brief opens as a sheet | Checklist above editor | Examples stacked |
| 720px and up | Question and live brief side by side, each scrolling on its own | Checklist above editor | Weak beside good. The weak one stays in view |
| 1080px and up | Step list, question, live brief | Editor beside a 416px checklist | Same |

The templates on Home are one panel. Under 720px they are a single column. From 720px each group has two columns, and from 1080px Websites takes two columns and Contracts the third, with rows that line up.

What sits above the Builder (the template button and one line about the draft) is subtracted from its height through `--picker` and `--note` on `.work-page`, so Back and Next stay on the first screen of a laptop.

A window shorter than 520px, such as a phone on its side or a keyboard that takes half the screen, keeps the phone layout with a one-row dock. In Chromium the dock stays above the on-screen keyboard. In Safari the keyboard covers it.

The page never scrolls sideways. Brief text wraps anywhere, so long addresses fit.

## Elevation and depth

There are no drop shadows. Depth comes from the light, the translucent glass over it and a 1px edge. Dialogs use the solid surface over a dark backdrop.

`Backdrop` (`src/components/Backdrop.tsx`) has three layers: a still image of the ribbons, a WebGL canvas over it, and a grain tile.

- `mode="bright"` is as tall as the first screen, fades out at its lower edge and scrolls away.
- `mode="dim"` is fixed behind the page at 38% strength.
- The canvas draws at half size or less, 30 frames a second on Home and 15 elsewhere. On a device that cannot keep up it draws a quarter of the pixels, 10 times a second.
- It stops when the tab is hidden, when it is scrolled away, and with reduced motion. Without WebGL the still image remains.

Text placed straight on the bright light needs `--color-text` and a soft shadow: `.hero-notes::before` for centered lines, `.template-intro::before` for a block at the left edge.

## Shapes

`--radius` is 12px for panels, buttons, fields, rows and dialogs. Sheets round only their top corners. Dots and radio buttons are circles. There is no icon set: the few marks are CSS shapes, one check path in `Checklist.tsx` and one arrow in `src/assets/select.svg`.

## Components

| Component | Source | Notes |
| --- | --- | --- |
| Button | `.button` with `.button-primary`, `.button-secondary` or `.button-quiet` | 48px tall. Scales to 0.96 when pressed. Works on `a` and `button` |
| Text link | `.text-link` | Underlined, 44px target. Works on `a` and `button` |
| Field | `TextField` in `QuestionFields.tsx`, `.input` | Visible label or the question as label. Format errors replace the hint below the field and set `aria-invalid`. In the Builder, a required field left empty shows its question's advice in the same place |
| Constructor row | `Arguments` in `QuestionFields.tsx`, `.arg` | Type list, value and Remove. "Custom type" adds a labeled field under the list for any other type, such as uint24. Stacked under 560px, one line above it. A new row takes focus at once |
| Choice | `Choices` in `QuestionFields.tsx`, `.choice` | Native radio or checkbox. The whole 48px row is the target. Nothing is preselected |
| Workspace | `Workspace.tsx` | The builder. `embedded` is the preview on Home |
| Step | `.step` | Filled dot: answered. Open dot: needs an answer or a fix. Short line: optional and empty. The list scrolls to the current step |
| Brief | `BriefView.tsx` | Plain text in a `pre`. Only new lines fade in. In the Workspace panel, a change scrolls into view at once unless the pointer or focus is in the panel (`useFollowBrief.ts`) |
| Checklist | `Checklist.tsx` | Two groups, each item with a fix and an Edit link when an answer causes it. A cleared item fades out once, even if it clears again during the fade |
| Dialog | `Dialog.tsx` | Native modal. `shape` is `card`, `sheet` or `wide`. In `wide` the text scrolls and the buttons stay in view. Focus returns to the opener, or to the page heading when a link opened it. Escape and a click outside choose the option that changes nothing |
| Templates | `Templates.tsx`, `.template` | Cells in one panel, divided by lines, with the preview and the "Replace your current draft?" dialog. `types` with two entries shows group names. Used on Home and in the Builder |
| Template button | `.picker` in `Build.tsx` | First question only. A button with `aria-expanded` that opens the list below it |
| Copy link | `CopyLink.tsx` | Button, note and result. If the browser refuses to copy, the link appears selected in a field |
| Page note | `.page-note`, `TemplateNotice.tsx` | One small line straight on the dimmed light, in `--color-text` |
| Bug link | `BugLink.tsx` | In the footer and at the end of Review |

Focus is a 2px `--color-focus` outline. A new page puts focus on its heading. A new question puts focus on its field with a mouse, or on its heading on a touch screen so the keyboard stays closed. Enter in a one-line field and Control or Command with Enter in a longer one go to the next question.

New content uses `.enter` or `.enter-side`: 200ms, 8px or 16px of travel. Cleared checklist items use `.leave`. Content that is present when a page opens does not animate (`src/lib/useNewcomers.ts`). Reduced motion turns all of it off.

## Do's and don'ts

- Start a page with `<main id="main">` and one `h1` that has `data-page-title` and `tabIndex={-1}`, so route changes can focus it. Use the `.work-page` or `.guide` frame.
- Put work on one `.panel` and divide it with `--color-border` lines.
- Use `--color-border-control` on anything a person operates and `--color-border` on anything they do not.
- Give repeated cells secondary buttons. Orange marks one next step, such as "Use template" inside a preview.
- Use orange only as a button fill, and green only for a passed check.
- Do not use the words "safe", "approved" or "guaranteed" as a verdict.
- Do not add shadows, a second radius, purple, stock icons or illustrations.
- Render user text as React children only.

To add a page: add its shape to `Route` and `parseHash` in `src/lib/router.ts`, create it in `src/pages/`, and render it in `src/App.tsx` with a title in `pageTitle`.
