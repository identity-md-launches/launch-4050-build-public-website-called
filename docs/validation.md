# Validation

Checked on 30 December 2026 against the export in `dist/`, served from a subpath the way an IPFS gateway does. Browsers: Playwright's headless Chromium 161 and WebKit 27.2 on Linux with software rendering.

## Results

| Check | Command | Result |
| --- | --- | --- |
| Typecheck and production build | `npm run build` | Passed |
| Unit tests | `npm test` | 49 of 49 passed |
| Interactions, Chromium | `npm run check:interactions` | 13 of 13 passed |
| Interactions, WebKit | `npm run check:interactions` | 13 of 13 passed |
| Text contrast from pixels | `npm run check:contrast` | Passed. Lowest pair 5.70:1 |
| Design probe (taste@1), Home at 320, 390 and 1440 wide | pinned `taste.mjs` | 16 of 16 passed |

The interaction checks cover:

- Both flows at 360px wide, measuring every step for sideways scrolling and for controls under 44px. The guide, brief sheet and Review are measured the same way.
- Every checklist rule triggering and clearing after the fix. "No token" raises nothing.
- HTML and script tags in every field staying plain text.
- Refresh keeping answers and edited text. Review without a draft going to Home.
- Asking before edited text is replaced, with both answers.
- Copy, failed copy, download, the IMD link and Start over.
- A browser that blocks localStorage.
- Keyboard use, focus movement and focus rings.
- Reduced motion, and the ribbons stopping while the tab is hidden.
- No console warnings or errors, failed files, or requests outside the site's own files, in every check above.

With the processor slowed four times and a 4,560-character answer, 60 keystrokes took a median of 6 to 7 ms and at most 24 ms over three runs, with no long tasks. The ribbons were off for this measurement.

## Better Interface review

All six domains of the pinned guide were applied while building and reviewed on the rendered pages: Home, Builder, Review and Guide, at 390 and 1440 wide, plus the Builder at 800 wide and at 640 and 740 wide on its side. Home and one Builder step were also inspected in WebKit.

| Domain | Finding | Where | Fix |
| --- | --- | --- | --- |
| Accessibility | A constructor row and its field had the same name, "Value 1" | `src/components/QuestionFields.tsx`, `Arguments` | The row is now "Constructor value 1" |
| Accessibility | Above 720px wide, a phone on its side lost the fixed Back and Next | `src/styles/pages.css:193` | Windows under 520px tall keep the phone layout |
| Colors | Notes under the home buttons fell to 2.3:1 on the brightest light | `src/styles/pages.css:35` | Off-white text over a soft shadow |
| Colors | The footer fell to 3.8:1 over a coral ribbon on phones | `src/App.tsx:135` | Off-white text |
| Layout | The guide left a tall empty column beside the good example | `src/styles/pages.css:579` | The weak example stays in view while scrolling |
| Layout | The Review editor stopped short of a long checklist | `src/styles/pages.css:511` | The editor fills the panel |
| Layout | The page below the home preview jumped between questions on phones | `src/styles/pages.css:196` | A minimum height for the question |
| Typography | One step label wrapped to two lines | `src/lib/questions.ts`, `purpose` | Shortened to "Purpose" |
| UI details | Content faded in on load, so a slow first paint showed an empty panel | `src/lib/useNewcomers.ts`, `src/components/Workspace.tsx:123` | Only content added later animates |
| UI details | Unselected radio buttons looked filled | `src/styles/components.css:290` | Drawn as open rings |
| UI details | Step dots showed "answered" for a wrong format | `src/components/Workspace.tsx:45` | Dots follow the same rules as the checklist |
| UI details | WebKit logged an unknown viewport key | `src/main.tsx:11` | The key is set only in Chromium |
| Writing | No defect found | All interface text | None needed |

Where the brief and the guide or probe differ, the brief wins. The home headline has ten words, and Home has two filled buttons because the brief asks for two equal choices.

## Choices made where the brief was open

- "What does the site do, and for whom?" is one question with two fields, so the brief can fill Goal and Users without guessing.
- Website and contract drafts are stored separately, so starting one does not erase the other.
- Next is never blocked by an empty answer. The step list and Review show what is missing.
- The "Needs fixing" rule for contract addresses also covers addresses given as a constructor value or under outside services.
- A website brief ends with "Every visitor action listed under What to build works.", because the questions ask for no separate tests.
- Escape on "Replace your edited brief?" keeps the edits.

## Limits

- No physical phone was used. Smoothness on a mid-range Android phone, VoiceOver, TalkBack and the iOS keyboard are not verified. In Safari the on-screen keyboard covers Back and Next until it is closed.
- Clipboard access was simulated, both working and failing. The system clipboard was not read back.
- The IMD launch link was checked for its address and new-tab behavior. The page itself was not opened.
- The checklist finds patterns, not meaning. An unusual phrase that points to outside instructions can be missed.
- `og:image` is a relative path because the final address is not known. Some services need a full URL to show the image. Change it in `index.html` once the address is fixed.
