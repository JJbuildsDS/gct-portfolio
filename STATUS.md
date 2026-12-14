# STATUS.md

Studio GCT portfolio website. Read this, `CREDITS.md` and `GAPS.md` at the start of every phase.

## Where things stand

| Phase | State |
| --- | --- |
| 1. Study and direction | Done and approved by Jasraaj on 10 Dec 2026 |
| 2A. Avatar sheets | Done and approved by Jasraaj on 14 Dec 2026, at 152 of 300 credits |
| 2B. 3D characters | In progress since 14 Dec 2026. Rooster built. Founders wait on Jasraaj's choice of tool |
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

## Phase 2A outputs

Branch `claude/project-thread-10clci`, based on the final Phase 1 commit. Method, settings and checks are in `docs/phase-2a/AVATAR_SHEETS.md`.

In the private project files, folder `phase-2a/` (not in this repo, which is public):
- `phase-2a-overview.jpg`: all seven current images on one page.
- `sheets/`: three founder sheets (front, side, back, eyes visible), one rooster sheet (sunglasses on), three sunglasses-on checks, plus two superseded versions kept for the record.
- `PROMPTS.md`: every prompt, reference and history id. `refs/`: the photo crops used as references.

Spend: 152 of 300 credits, eleven generations. On 14 Dec founder 2's sheet was redone with straighter hair, as Jasraaj chose. See `CREDITS.md`.

Decided by Jasraaj during the phase: the test sheet direction was accepted with about 10% less face detail, and founder 2 wears a hoodie and cargos, not a kurta. Hero stickers are icon stickers (a picture of the interest), not word pills; recorded in `docs/phase-1/DIRECTION.md`, section 6, for Phase 3.

## What was tested

Every image was downloaded and looked at in full and in close crops. Checked: three matching views per sheet, same clothes and colours in each view, eyes modelled and visible on the default sheets, sunglasses as one separate pair on the checks, no text, no logos, no voxel or farm styling, flat backdrop. Backdrop and rooster colours were measured by pixel. Not tested: whether a 3D tool can build models from these sheets. That is Phase 2B's first question.

## Phase 2B so far

Branch `claude/project-thread-8nf37o`, based on the Phase 2A branch. Build scripts and notes are in `tools/characters/` (start with its `README.md`).

First step, done on 14 Dec 2026 with nothing spent: which tool can turn the sheets into 3D.
- OpenArt cannot. Its model list holds image and video models only.
- Blender runs headless in the cloud container as the `bpy` Python module (5.3.1), so rigging, props and export need nothing on Jasraaj's Mac.
- Three routes were put to Jasraaj on a decision card: Meshy Pro for one month at US$20 (recommended), Figma Weave credits, or a free hand-built route. The numbers are in `GAPS.md` section G.
- Jasraaj saw a hand-built founder next to its sheet and said on 14 Dec 2026 not to make the founders that way. Work on hand-built founder models stopped there. The choice between the two paid routes is open.

Built at no cost while that is open:
- The rooster, modelled by hand from the approved sheet in brand colours, sunglasses always on. Twelve bones, four clips (Idle, Run, Peek, Wave), 15,124 triangles, 162 KB after compression.
- A hand-built founder base with a Mixamo-named skeleton and seven clips: Sit_Idle, Sit_Work, Stand_Up, Run, Peek, Wave and a standing Idle. Jasraaj turned it down as a founder model. It stays in the tools only as a stand-in for writing and testing clips, which are meant to move onto the final models.
- Four eyewear designs as separate meshes: three sunglasses, one per founder, and one everyday pair. The site shows or hides a node; nothing is baked into a face.
- A check page and screenshot script, and a compression script.
- An interactive check page for Jasraaj's own devices, private to him, with the rooster, its clips and a frame rate readout. Source in `tools/characters/preview/`.

In the private project files, folder `phase-2b/`: `models/rooster.glb`, `inputs/` (front, side and back crops of each sheet, ready for a 3D tool) and `checks/` (screenshots).

## What was tested in Phase 2B

- Every GLB named above was loaded in headless Chromium (three.js, software graphics, 1600 px wide) through `tools/characters/viewer/shoot.mjs`. The rooster was looked at from four angles and at eight frames of each clip, before and after compression. The stand-in founder was looked at the same way, with sunglasses on and off.
- The interactive check page was run from a local server at 1440 x 900 and 390 x 844: fonts loaded, no console errors, no sideways overflow, clip and backdrop buttons worked. It was not opened inside claude.ai, so its behaviour there is unconfirmed.
- Not tested: frame rate (software graphics cannot give one), any real browser or phone, the models inside the hero scene, and any AI-made founder model, since none exists yet.

## Next step

Jasraaj picks a route for the three founder models (`GAPS.md` G1). Then: build the founders, fit the eyewear and clips to them, compress, check the total against the 5 MB hero budget and stop for approval.
