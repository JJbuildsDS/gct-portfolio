# STATUS.md

Studio GCT portfolio website. Read this, `CREDITS.md` and `GAPS.md` at the start of every phase.

## Where things stand

| Phase | State |
| --- | --- |
| 1. Study and direction | Done and approved by Jasraaj on 10 Dec 2026 |
| 2A. Avatar sheets | Next. Runs in its own thread, branching from `claude/project-thread-qxazqk` |
| 2B. 3D characters | Not started |
| 3. Hero | Not started |
| 4. Portfolio | Not started |
| 5. Mobile and launch | Not started |

## Phase 1 outputs

In this repo, on branch `claude/project-thread-qxazqk`:
- `REFERENCES.md`: notes per section and state for poch.studio (A) and digitalpanda.com (B), with what was and was not seen.
- `CONTENT_AUDIT.md`: what exists per project, with slide numbers for every figure. Public-safe copy.
- `docs/phase-1/DIRECTION.md`: moodboard values, visual guideline, hero vibe chart, site map, Kano table, decisions, library versions.
- `STATUS.md`, `CREDITS.md`, `GAPS.md`.

In the private project files, folder `phase-1/`:
- `board/index.html` and `board/img/`: the direction board, also published as a private page for Jasraaj.
- `references/`: 19 contact sheets of screenshots from both reference sites.
- `CONTENT_AUDIT-full.md`: the audit with the founder photo table, the client quote wording and figures for unconfirmed work.

## What changed in the code

Nothing. Phase 1 added markdown files only. The live site, /avantus and /pdf are untouched, so the Vercel preview for this branch shows the existing site.

## What was tested

- Both reference sites were opened in headless Chromium at 1440 x 900 and in iPhone 13 emulation, with software graphics. Limits are listed in `REFERENCES.md` and `GAPS.md` section F.
- The direction board was rendered at 1440 px and 390 px wide: all three brand fonts loaded, no broken images, no sideways overflow, no console errors.
- No site code was built or run. No frame rate or load time was measured.

## Facts the next phase needs

- Brand values: Tikka Red #C40042, Malai Cream #FAF1E0, Tandoor Black #0A0A0A. Typefaces: Unbounded, Instrument Sans, Space Grotesk. Full tokens in `docs/phase-1/DIRECTION.md`.
- The brand book Figma file is a Slides file. Work from the PDF export unless Jasraaj supplies variable exports.
- This repo is public. Keep founder photos, personal descriptions, pricing and unconfirmed client material out of it.
- This repo's own `CLAUDE.md` and `PRD.md` describe the older Vite build and conflict with the new brief. See `GAPS.md` B1 before writing any code.
- Decided by Jasraaj on 10 Dec 2026 (full table in `docs/phase-1/DIRECTION.md` section 6): hero line "The masala your brand needs."; the full name behind GCT is never written out anywhere on the site, including for the dish; the rooster always wears its sunglasses; Space Grotesk for tags, dates and units only; cream pages with a black Film section; the hero may carry five stickers; domain studiogct.com and email hello@studiogct.com; the load target (LCP under 2.5 s on 4G) applies to the mobile site, with everything kept reasonably light.
- Hero computers: Jasraaj a MacBook, Manan a Windows PC, Shantanu a black Windows laptop. No maker logos without written confirmation.
- Stickers: Jasraaj wants them to cover all founders. Proposed launch set, not yet confirmed: coffee, F1, football, archery, music.
- Avatars: side and back views, and sunglasses with no photo to copy, are designed from the existing photos. The eyewear answer is in the private project notes.
- Typefaces: Jasraaj asked that the font fit the site and allows a change. All three brand book faces are kept. Unbounded's wide, rounded, heavy letters suit the chunky rounded avatars and the wordmark. No other typeface was tested.
- Still open: confirmation of the sticker set, the media upload and the `CLAUDE.md` conflict. See `GAPS.md`.

## Next step

Phase 2A: one test concept sheet for one founder, with the OpenArt price checked first, and stop for approval.
