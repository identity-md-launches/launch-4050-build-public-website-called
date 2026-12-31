# Validation

The first part covers the current version, with templates, inline warnings and shared links. The earlier results are kept below it.

## Templates, warnings and sharing

Checked on 31 December 2026 against the final export in `dist/`, served from a subpath the way an IPFS gateway does, in Playwright's headless Chromium on Linux with software rendering.

| Check | Command | Result |
| --- | --- | --- |
| Typecheck and production build | `npm run build` | Passed |
| Unit tests | `npm test` | 106 of 106 passed |
| Interactions, Chromium | `BROWSERS=chromium npm run check:interactions` | 26 of 26 passed: the 16 earlier checks and 10 new ones |
| Interactions, WebKit | `npm run check:interactions` | **Not run.** WebKit was not installed on the machine used for this version |
| Text contrast from pixels | `npm run check:contrast` | Passed on 10 pages at 390 and 1440 wide. Lowest pair 5.21:1, the footer on a phone |
| Design probe (taste@1), Home at 320, 390 and 1440 wide | pinned `taste.mjs` | 16 of 16 passed |

The new checks cover:

- Every template: preview, use, notice, refresh, a clean checklist, and a brief that matches its preview and does not contain the notice.
- The question before a draft is replaced, from a card, a preview and the Builder, over answers and over a hand edit. Keep, Escape and Replace. The other draft staying as it was.
- Template links: the copied address, the opened preview, closing it, an unknown name, and copying by hand.
- Warnings after leaving a field, after Next, Enter and "Review brief", and on return. None on a blank start, on optional questions, while an option is being pressed, or in the Home preview. The link through `aria-describedby`.
- Both bug links and the unchanged footer lines.
- Sharing answers and hand-edited text with accents, Chinese, Arabic, emoji and markup. The visitor's drafts staying the same. Cut, damaged, empty and oversized links, and a small link that unpacks to 20 MB.
- Drafts in the format of the previous version, with a hand edit.
- All new screens at 360 and 320 wide for sideways scrolling and 44px targets, keyboard use, focus rings and reduced motion.
- No console errors, failed files, or requests outside the site's own files, in every check.

No existing assertion was changed. The test file gained a ten-second time limit and the `ONLY` filter. The contrast script gained pages, and now skips lines that are scrolled out of view.

### Better Interface review

Reviewed on screenshots at 320, 390, 800 and 1440 wide: Home, preview, Builder with the list closed and open, both kinds of warning, the replace dialog, Review, a shared brief and a bad link.

| Domain | Severity | Finding | Where | Fix |
| --- | --- | --- | --- | --- |
| Layout | High | The buttons of a preview fell below a 640px tall phone screen | `src/styles/components.css:420` | The text takes the height that is left and scrolls |
| Colors | Medium | The template intro sat on the brightest light on phones | `src/styles/pages.css:42` | A soft shade behind it. Now at least 5.61:1 |
| Layout | Medium | New lines above the Builder would push Back and Next off a laptop screen | `src/styles/pages.css:304` | Their height is taken from the Builder |
| Layout | Medium | The shared page spread its parts over the whole window | `src/styles/pages.css:667` | Parts start at the top |
| Accessibility | Medium | Pressing an option showed a warning for a moment, because the group loses focus first | `src/components/QuestionFields.tsx:215` | No warning while an option is pressed |
| Accessibility | Low | Closing a preview that a link had opened left focus nowhere | `src/components/Dialog.tsx:27` | Focus goes to the page heading |
| UI details | Low | A divider between templates started in mid-air | `src/styles/components.css:464` | A line under the group name |
| Writing | Low | "Choose yes or no." was wrong advice for empty withdrawal details | `src/lib/questions.ts:228` | The checklist's own sentence for that case |
| Typography | None | No defect found. No new sizes or weights | | None needed |

### Choices

- The group names and lines keep the templates on one panel, as `DESIGN.md` asks, instead of boxes inside boxes.
- Square brackets, such as "[your phone number]", mark what only the owner knows. The templates ask the builder to show that text and never invent a number.
- A shared link has to hold the answers, so a detail removed only from the edited text is still in it. Review adds a sentence about that once the text is edited by hand.
- "Starting from scratch" is hidden when the browser blocks storage, because it says that answers are saved. The existing storage notice takes its place.
- Warnings are remembered while the site is open, and not after a refresh.
- The shared page adds "Briefsmith has not checked it.", because anyone can write such a link.

### Limits of this version

- WebKit, Firefox, physical phones and screen readers were not tested. Shared links need `CompressionStream` with "deflate": Chrome 80, Safari 16.4, Firefox 113 or later. An older browser is told so when it makes a link, and cannot open one.
- Copying was simulated, both working and failing.
- `https://x.com/BriefSmithIMD` was checked as an address only. The page was not opened.
- Copied links point to https://briefsmith.imd.site, so they work there only once this version is published.

## First version

Checked on 30 December 2026 against the export in `dist/`, served from a subpath the way an IPFS gateway does. Browsers: Playwright's headless Chromium 161 and WebKit 27.2 on Linux with software rendering.

### Results

| Check | Command | Result |
| --- | --- | --- |
| Typecheck and production build | `npm run build` | Passed |
| Unit tests | `npm test` | 78 of 78 passed |
| Interactions, Chromium | `npm run check:interactions` | 16 of 16 passed |
| Interactions, WebKit | `npm run check:interactions` | 16 of 16 passed |
| Text contrast from pixels | `npm run check:contrast` | Passed. Lowest pair 5.70:1. Home with the "Nothing to review yet" line, measured once with a temporary copy of the script: 5.32:1 |
| Design probe (taste@1), Home at 320, 390 and 1440 wide | pinned `taste.mjs` | 16 of 16 passed |

The interaction checks cover:

- Both flows at 360px wide, measuring every step for sideways scrolling and for controls under 44px. The guide, brief sheet and Review are measured the same way.
- Every checklist rule triggering and clearing after the fix. "No token" raises nothing.
- A custom constructor type surviving a refresh and reaching the brief as typed, and a half-filled row being flagged until it is completed.
- A warning that clears several times within one fade showing as one row.
- HTML and script tags in every field staying plain text.
- Refresh keeping answers and edited text. Review without a draft going to Home.
- Home saying why when Review has nothing to show, and staying quiet after a draft is deleted.
- The live brief scrolling to the changed line, the step list scrolling to the current step, and the brief staying put under the pointer.
- Asking before edited text is replaced, with both answers.
- Copy, failed copy, download, the IMD link and Start over.
- A browser that blocks localStorage.
- Keyboard use, focus movement and focus rings.
- Reduced motion showing lit ribbons that stay still, read from a screenshot pixel. The ribbons stopping while the tab is hidden.
- No console warnings or errors, failed files, or requests outside the site's own files, in every check above.

With the processor slowed four times and a 4,560-character answer, 60 keystrokes took a median of 6 to 7 ms and at most 24 ms over three runs, with no long tasks. The ribbons were off for this measurement.

### Better Interface review of the first version

Line numbers in this and the next two sections refer to the version they describe.

All six domains of the pinned guide were applied while building and reviewed on the rendered pages: Home, Builder, Review and Guide, at 390 and 1440 wide, plus the Builder at 800 wide and at 640 and 740 wide on its side. Home and one Builder step were also inspected in WebKit.

| Domain | Finding | Where | Fix |
| --- | --- | --- | --- |
| Accessibility | A constructor row and its field had the same name, "Value 1" | `src/components/QuestionFields.tsx`, `Arguments` | The row is now "Constructor value 1" |
| Accessibility | Above 720px wide, a phone on its side lost the fixed Back and Next | `src/styles/pages.css:193` | Windows under 520px tall keep the phone layout |
| Colors | Notes under the home buttons fell to 2.3:1 on the brightest light | `src/styles/pages.css:35` | Off-white text over a soft shadow |
| Colors | The footer fell to 3.8:1 over a coral ribbon on phones | `src/App.tsx:152` | Off-white text |
| Layout | The guide left a tall empty column beside the good example | `src/styles/pages.css:579` | The weak example stays in view while scrolling |
| Layout | The Review editor stopped short of a long checklist | `src/styles/pages.css:511` | The editor fills the panel |
| Layout | The page below the home preview jumped between questions on phones | `src/styles/pages.css:196` | A minimum height for the question |
| Typography | One step label wrapped to two lines | `src/lib/questions.ts`, `purpose` | Shortened to "Purpose" |
| UI details | Content faded in on load, so a slow first paint showed an empty panel | `src/lib/useNewcomers.ts`, `src/components/Workspace.tsx:133` | Only content added later animates |
| UI details | Unselected radio buttons looked filled | `src/styles/components.css:290` | Drawn as open rings |
| UI details | Step dots showed "answered" for a wrong format | `src/components/Workspace.tsx:47` | Dots follow the same rules as the checklist |
| UI details | WebKit logged an unknown viewport key | `src/main.tsx:11` | The key is set only in Chromium |
| Writing | No defect found | All interface text | None needed |

Where the brief and the guide or probe differ, the brief wins. The home headline has ten words, and Home has two filled buttons because the brief asks for two equal choices.

### Revision after an independent review

| Report | Reproduced | Result |
| --- | --- | --- |
| Black hero in WebKit with reduced motion | No | No change to the ribbons. See below |
| Missed links and wording in the instruction-link check | Yes | `src/lib/checks.ts:77`: any domain with a path, more bare endings, a colon before the link, curly quotes, "@" and Markdown links |
| Visitor actions that mention a link were marked Needs fixing | Yes | `src/lib/checks.ts:107`: a phrase with a visitor as its subject is skipped |
| A contract name above its address was called a wrong format | Yes | `src/lib/checks.ts:45`: the whole answer is judged, and a link's ending is not part of the address |
| The live brief did not follow the answer | Yes | `src/lib/useFollowBrief.ts` |
| The current step could sit below the edge of the list | Yes | `src/components/Workspace.tsx:70` |
| Review without answers went to Home without a reason | Yes | `src/App.tsx:42`, `src/pages/Home.tsx:45` |
| The first step said the brief is "beside" the question | Yes | `src/pages/Home.tsx:10` |

The black hero did not appear in more than 100 loads, with and without reduced motion, in WebKit builds 2388, 2405 and 2413 from Playwright 1.65.0, 1.66.0 and 1.66.1, at 1440 and 390 wide, with one processor core, and with several rendering settings. With the still image blocked, the single frame stayed visible, so the canvas itself was painting. The interaction checks now read a screenshot pixel in both engines. They fail when the canvas is made black on purpose.

### Second revision

Each report was first reproduced against the previous export, in both engines.

| Report | Reproduced | Result |
| --- | --- | --- |
| The constructor form could not record uint24 | Yes | `src/components/QuestionFields.tsx:227`: "Custom type" opens a labeled field in the same row. `src/lib/checks.ts:54` accepts only real unsigned widths, 8 to 256 in steps of 8, now that any type can be typed |
| A valid address hid a malformed one without 0x | Yes | `src/lib/checks.ts:33`: a run of 16 or more hexadecimal characters, or 8 or more mixed letters and digits after "Name:", must be a full address |
| A constructor type without a value got an all-clear | Yes | `src/lib/checks.ts:62`: a row with only a type or only a value is Needs fixing. Blank rows are ignored |
| One cleared warning could show twice | Yes | `src/components/Checklist.tsx:20`: only the newest copy fades |
| Text typed right after "Add a value" could be lost (found while testing, 4 of 40 fast runs in WebKit) | Yes | `src/components/QuestionFields.tsx:218`: focus moves with the click instead of one frame later |

The changed row was reviewed against the guide on screenshots at 390 and 1280 wide: visible labels, the shared field style and focus ring, 48px controls and no sideways scrolling. No further defect was found.

### Choices made where the brief was open

- "What does the site do, and for whom?" is one question with two fields, so the brief can fill Goal and Users without guessing.
- Website and contract drafts are stored separately, so starting one does not erase the other.
- Next is never blocked by an empty answer. The step list and Review show what is missing.
- The "Needs fixing" rule for contract addresses also covers addresses given as a constructor value or under outside services.
- A website brief ends with "Every visitor action listed under What to build works.", because the questions ask for no separate tests.
- Escape on "Replace your edited brief?" keeps the edits.

### Limits

- No physical phone was used, so the ribbons were not seen in Safari on an iPhone. Smoothness on a mid-range Android phone, VoiceOver, TalkBack and the iOS keyboard are not verified. In Safari the on-screen keyboard covers Back and Next until it is closed.
- Clipboard access was simulated, both working and failing. The system clipboard was not read back.
- The IMD launch link was checked for its address and new-tab behavior. The page itself was not opened.
- The checklist finds patterns, not meaning. An unusual phrase that points to outside instructions can be missed. A line such as "Read the guide at docs.example.com" is flagged, because it could speak to the builder. "Visitors read the guide at docs.example.com" is not.
- A malformed address is not noticed when it has no 0x, sits beside a valid address and also contains a character that is not hexadecimal, or is a very short fragment.
- `og:image` is a relative path. Some services need a full URL to show the image. Change it in `index.html` to https://briefsmith.imd.site/og.jpg if previews lack the image.
