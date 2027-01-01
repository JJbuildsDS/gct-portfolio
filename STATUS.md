# STATUS.md

Studio GCT portfolio website. Read this, `CREDITS.md` and `GAPS.md` at the start of every phase.

## Test address: studiogct.com/testweb (31 December 2026)

- The live domain still builds from `main` (the earlier Vite site). This site is
  copied there as static files in `static/testweb/`, made with
  `node tools/site/export-testweb.mjs <checkout of main>/static/testweb`.
- Open to anyone since 1 January 2027, marked noindex. A server password check
  was built first and is kept on `main` in `archive/`, see `DEPLOY.md` there.
- Checked on the live domain in headless Chromium at 1366x768 and 390x844: the
  page loads with no errors and no broken images. Not tested: real devices,
  Safari, Firefox.
- To update it: move the old `static/testweb` files away, run the export, push
  to `main`. File addresses inside the site go through `lib/asset.ts`.

## Where things stand

| Phase | State |
| --- | --- |
| 1. Study and direction | Done and approved by Jasraaj on 10 Dec 2026 |
| 2A. Avatar sheets | Done and approved by Jasraaj on 14 Dec 2026, at 152 of 300 credits |
| 2B. 3D characters | Round 2 was not accepted on 15 Dec 2026. Founder 1 rebuilt from scratch the same day (round 3), then again with only the Blender skills plugin's workflow (round 4), alone, for Jasraaj to check before the other two are made. Rooster kept. No cost so far. Round 4 was not accepted on 16 Dec 2026; founder 1 rebuilt again in code (round 5). Waiting for Jasraaj's check of the round 5 founder 1 |
| 3. Hero | Rooster-only version built on this branch, 21 and 22 Dec 2026. Founders are left out for now, as Jasraaj asked on 21 Dec. Waiting for his review |
| 4. Portfolio | Built on this branch with the media that exists (crops of the portfolio deck). Waiting for his review |
| 5. Mobile and launch | Mobile hero, sprites and fallbacks built on this branch. Not promoted to production. Real devices not tested |

## Rooster-only site, "cluttered studio desk" version

Branch `claude/project-thread-0payg3`. One of five versions built side by side after Jasraaj's message of 21 Dec 2026: founders out, the rooster is the only character, it goes around the hero and follows the visitor as they scroll. No paid tool was used.

What is on the branch:
- Next.js 16 (App Router), React Three Fiber, GSAP, Lenis and Tailwind at the repo root. Old Vite site still builds, by `scripts/build-legacy.mjs`, into `public/legacy` (not committed) and is served at `/legacy`. `/avantus`, `/avantus_v2`, `/avantus_v3`, `/pdf`, `/peppermint_insta_dec26` and `/pepperpods_insta_dec26` keep their addresses through rewrites in `next.config.mjs`. Nothing was deleted.
- Hero (`components/hero/`): one long table built in code, covered in studio and kitchen clutter, on a round Tikka Red rug. The rooster does a lap: idle, karate chop, along the table, down, around the back, up over the top of the pinboard, a peek from the side, back up, a wave. Its head follows the pointer. The clock shows Delhi time.
- Exit and follow (`components/rooster/`): on the first scroll the rooster hops and runs off the nearest edge. It then leans in from the right edge beside each section heading, and runs along the rule above each project and the top edge of each media strip as the page scrolls. To change place it ducks behind the edge it stands on and turns up at the next one, so it never crosses copy or images (the first version leapt across them, changed on 22 Dec). Popping up behind a strip gives the strip a shove. It never catches clicks or holds the scroll.
- Project blocks (`components/work/`, copy in `content/`): tags, title, two columns, sideways strip, results only where the deck gives them.
- 22 Dec 2026, at Jasraaj's request: Gully Labs and the four Chaar Diwaari videos came off the site (images kept in `archive/`, which is not served), and product design and events joined the services. The rooster overlap check was run again on this layout and is clear at the same 8 sizes.
- 22 Dec 2026, at Jasraaj's request: the line naming the production arm came off the music videos block. No page of the new site names it. Live and Campaigns came off the services, which are now branding, product design, social media, film and events.
- 22 Dec 2026, at Jasraaj's request: the rooster's run from the desk to behind it was made again. The model's own Run clip leaned back and cycled the feet the wrong way, so the run is now posed in code (`components/rooster/runCycle.ts`), with the step rate tied to ground speed. The route in `lib/roam.ts` turns before it runs, speeds up and slows down, jumps clear of the auto and goes round the light stand. The page follower uses the same run. Sprites and both loops were rendered again.
- Phones, tablets and weak graphics get the same scene as a poster and a short silent loop, and a sprite sheet of the same rooster model. Reduced motion gets the poster, no travelling rooster, no drifting strips.
- `tools/site/capture.mjs` renders the posters, loops and sprite sheet from the live scene. `tools/site/crop_deck.py` cuts the project tiles from the deck.

What was tested, all in headless Chromium with software graphics:
- Clean clone, `npm ci`, `npm run build`: passes. The Vercel preview builds since commit 5f06bb7 (`outputDirectory` had to be named, the project default was not `.next`). The preview page itself could not be opened from the build container, because its network blocks vercel.app.
- Page at 1440 x 900, 1200 x 760, 820 x 1180, 390 x 844, 360 x 740 and 844 x 390: no sideways overflow, no console errors. Hero alone also at 1920 x 1080, 1366 x 768, 2560 x 1300, 1024 x 768 and 1024 x 1366.
- Exit, follow and return to the top on the live hero. Tab order, focus rings, arrow keys, buttons and dragging on a strip, the Contact link. Reduced motion.
- Overlap: `tools/site/overlap.mjs` scrolls the page down and up and compares the rooster's outline with every text line, button and image on every frame. Clear at 1440 x 900, 1280 x 800, 1280 x 720, 1024 x 768, 820 x 1180, 844 x 390, 390 x 844 and 360 x 740. The same check on the earlier version reports overlaps, so it does detect them. It measures the pre-rendered version of the rooster; the live one was looked at in screenshots.
- Old routes opened in a browser: `/legacy` (starts and draws its first scene), `/avantus`, `/avantus_v2`, `/pdf`, `/pepperpods_insta_dec26`. The other two answer with their pages.
- Load, production build served locally: phone emulation with 4G-like throttling and a 4x slower processor, largest paint 0.65 s, layout shift 0, about 740 KB in the first 7 seconds. Desktop with the live hero, about 940 KB. These are local numbers, not measurements of the real site.

Not tested: frame rate (software graphics cannot give one), any real phone or laptop, Safari, Firefox, the feel of the motion at full speed. `/legacy` was not driven beyond its first scene.

This branch goes against the repo's own `CLAUDE.md` and `PRD.md`, which forbid Next.js and React. The project instructions were followed instead and both files were left as they are (`GAPS.md` B1).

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

## Phase 2B outputs

Branch `claude/project-thread-8nf37o`, based on the Phase 2A branch. Build scripts and notes are in `tools/characters/` (start with its `README.md`).

How the route was chosen, all on 14 Dec 2026 with nothing spent:
- OpenArt cannot make 3D. Its model list holds image and video models only.
- Blender runs headless in the cloud container as the `bpy` Python module (5.3.1), so modelling, rigging and export need nothing on Jasraaj's Mac.
- Three routes were put to Jasraaj: Meshy Pro for one month at US$20, Figma Weave credits, or a free hand-built route. He asked for Blender, turned down a first rough hand-built founder, and then asked for the founders to be made the way the rooster was made. The founders were rebuilt by hand to the rooster's finish. No paid tool was used.

Round 1 (commit b71fdbb) was shown to Jasraaj on 14 Dec 2026. He kept the rooster and asked for these changes: the founders must look like the approved sheets, their motion must be smoother, all founders wear the same sunglasses as the rooster, and the rooster gets a few karate moves. He chose to stay free and in Blender, with the sheet images painted onto the models, and said Figma could be tried if it gives better results.

Built in round 2:
- The rooster, modelled by hand from the approved sheet in brand colours, sunglasses always on. Twelve bones, eight clips: Idle, Run, Peek, Wave, Karate_Chop, Karate_Kick, Karate_Punch, Karate_Bow. 16,516 triangles.
- Three founders, modelled by hand from the approved sheets, then coloured from the sheets themselves: each vertex takes its colour from the front, side or back view of its sheet, so brows, stubble, beard pattern, hair fade, fabric shading and shoe colours come from the sheet. Faces and hair were reshaped against the sheets (nose, jaw, cheeks, chin, hair thickness), and the modelled eyes sit where the sheet's eyes are. Each has a Mixamo-named skeleton of 22 bones shared by all three and seven clips: Sit_Idle, Sit_Work, Stand_Up, Run, Peek, Wave and a standing Idle.
- Smoother clips: every clip is now a spline through key poses, keyed on every frame, with each bone trailing the one before it a little, so the body moves as a chain instead of all at once.
- Sunglasses: all three founders wear the rooster's design, flat-top black shades, as a separate node. Founder 3 also keeps his everyday pair as its own node.
- Body, face, hair, top, bottom and shoes are separate nodes on one rig, so Phase 3 can swap outfits.

| File | Size after compression | Triangles |
| --- | --- | --- |
| `founder1.glb` | 750 KB | 86,208 |
| `founder2.glb` | 708 KB | 80,574 |
| `founder3.glb` | 811 KB | 93,914 |
| `rooster.glb` | 206 KB | 16,516 |
| Total | 2,474 KB of the 5 MB hero budget, before the table and props | |

Round 1 was 1,715 KB. The painted faces need more triangles to hold the sheet detail.

- A check page and screenshot script, and a compression script.
- An interactive check page for Jasraaj's own devices, private to him: pick a character and a clip, turn it, switch the sunglasses, read the frame rate. Source in `tools/characters/preview/`. Updated with the round 2 models.

In the private project files, folder `phase-2b/`: `models/` (the four GLB files and a note on which founder is which), `checks/` (painted founders next to their sheets, faces next to the sheet faces, every founder clip, the rooster's karate clips) and `inputs/` (crops of the sheets, which the painting step reads; they stay out of this repo).

How close the founders are to the sheets, stated plainly: much closer than round 1 in colour and detail, but not an exact match. Faces are softer and a little smudged because colour is stored per vertex, head shapes are rounder than the sheets, founder 2's hair still reads as a helmet and founder 3's curls as rounded lobes, and a few smudges show on trousers. Figma Weave image-to-3D was prepared as a comparison test for one founder but has not run: Weave asks the account owner to accept the model provider's terms in the Weave app once. Nothing has been spent on it.

Round 3, 15 Dec 2026. Jasraaj did not accept round 2 and asked for the founders to be made from scratch so they look exactly like the approved sheets, and for one character to be made first and checked before the rest. Founder 1 was rebuilt alone with a new method (`sheet_founder.py`, see `tools/characters/README.md`):
- The body is not hand-modelled. Its shape is read straight off the sheet: every height of the figure takes its width from the front view and its depth from the side view, the head is built from separate hair and face layers read the same way, and the result is meshed and smoothed.
- The colour is a 2048 px texture painted from the front, back and side views, instead of colour per vertex, so the face keeps the sheet's detail. The modelled eyes take the sheet's drawn eyes; the sheet's eyes are painted out of the skin under them.
- Same 22-bone skeleton and seven clips as before, with the joints placed from the sheet (the wrist is found below the pushed-up sleeve). Arm weights now come from the same slices as the shape, so arms, hands and hoodie bend without tearing.
- The rooster's sunglasses, sized to the sheet's eyes and set clear of the face.
- `founder1.glb` from scratch: 1,087 KB after compression, 73,046 triangles with the sunglasses. The other two founders and the rooster are unchanged.

How close it is, stated plainly: from the front the face, brows, eyes, smile, hoodie, trousers and shoes follow the sheet closely. The main differences are the hair, which is lower and smoother than the sheet's tall curls (curls show in the colour, not in the shape), the side of the face, which is softer than the sheet's profile, a light edge at the temples and a few colour seams at the neck, the trouser hems and the shoes. Shoes have no modelled laces.

Round 4, 15 Dec 2026. Jasraaj asked for the founder to be made again using only the Blender skills plugin (the `blender-skills` pack: director, character-artist, sculpting, retopology, hair-groom, uv-workflow, materials, rigging, animation, export-pipeline, validation and visual-match checklists). Founder 1 was rebuilt alone in `tools/characters/plugin_route/`, with no sheet projection and no outline measuring:
- Blockout from primitives (ellipsoids, capsules, tori), with the clothes as separate meshes, fused with a voxel remesh and retopologised with QuadriFlow plus a shrinkwrap back to the high-res shape. Where QuadriFlow refused a mesh (the hoodie), the retopology skill's voxel quad remesh was used.
- Hair by the stylised hair-groom route: a solid hair mass with a few hundred curl clumps on top, fused into one mesh.
- Flat palette materials (`MAT_` names), stubble painted as vertex colour on the head. One smart UV unwrap per mesh so textures can be added later.
- The plugin's humanoid rig (`root`, `pelvis`, `spine_01` to `spine_03`, `neck`, `head`, `L_`/`R_` clavicle, arm, hand, leg, foot, toe), automatic weights, then smoothed, limited to four bones per vertex and normalised. Every vertex is weighted. Eyes, brows, mouth, hair and sunglasses follow the head bone.
- Seven clips keyed in Blender as Bezier key poses at 30 fps and pushed to NLA tracks: `AN_Founder1_Idle`, `_Sit_Idle`, `_Sit_Work`, `_Stand_Up`, `_Run`, `_Peek`, `_Wave`. All in place, no scale keys.
- The face was compared with the sheet in five passes (the plugin's screenshot compare loop). Blender's own renderer cannot run in this cloud container (no GPU display library), so the compare pictures come from the three.js viewer with an orthographic camera matched to the sheet.
- `founder1.glb` (round 4): 862 KB after compression, 100,868 triangles with the sunglasses, inside the plugin's 50k to 100k hero character budget only just. Silhouette overlap with the sheet (intersection over union): front 0.86, side 0.74, back 0.87.

How close it is, stated plainly: the colours, clothes, curly hair, brows, eyes and smile read as founder 1, and the hairline is clean. It is a simpler, rounder toy than the sheet. The hoodie is wider and boxier, the sleeve rolls do not show, the trousers flare more at the ankle, the shoes are flatter, the hair is a wider, rounder mass than the sheet's tall curls with short sides, and the face is smoother with a heavier jaw. In the typing clip the hands hang over the keys rather than lying flat.

Round 5, 16 Dec 2026. Jasraaj did not accept round 4. He asked for a finish closer to an animated film, matching the sheet in every detail: eyes that move smoothly, ears joined to the head, a beard that is not a flat shade, and screenshots checked against the sheet before showing him. He asked for code and Blender to both be tried. Founder 1 was rebuilt alone in `tools/characters/code_route/` (see `tools/characters/README.md`):
- Every form is sculpted in code as soft blended solids measured off the sheet: face, cheeks, nose, lips, smile line, eye sockets, ears with bowl, ridge and lobe blended into the head with no gap, the hood, sleeve rolls, pocket, ribbed hem, trousers with a break over the shoe, sneakers with laces.
- Hair is a few hundred spiral curl locks fused into the hair mass. Stubble, lips and cheek colour are painted into a skin texture from positions on the head.
- Finished in Blender: comparison pictures are Cycles renders with soft studio light, then the meshes are cut to a web budget, rigged with the plugin route's bone names plus eye and upper-lid bones, and keyed with the same seven clips.
- Eyes: each eye turns on its own bone. Every clip has short eased glances and blinks (closed in 3 frames, open in 5). The upper lids follow the eyes down a little.
- `founder1.glb` (round 5): 1,018 KB after compression, 118,434 triangles with the sunglasses.
- The check page now lists "Founder 1 (code sculpt, round 5)" first and uses softer studio light for every character.

How close it is, stated plainly: the closest round so far in the rendered comparison. Face shape, eyes with lids and lash line over the iris, brows, smile, stubble, ears, the hoodie with hood and pocket, trousers and sneakers all follow the sheet. Still different: the curls are smaller and busier than the sheet's big defined ringlets, the nose reads larger at full size, the sleeves are fuller with softer rolls, the shoulders are broader, and the trouser legs join higher than on the sheet. In the web viewer the skin and hair look flatter than in the Cycles render, because the browser has no subsurface skin; the hero scene lighting in Phase 3 decides how close the site gets to the render.

## What was tested in Phase 2B

- Round 5, founder 1 only: Cycles renders compared with the sheet from the front, side and back and in a face close-up. The compressed GLB was loaded in headless Chromium (three.js, software graphics): turnaround, face close-ups with and without sunglasses, eight frames of each of the seven clips, and eight close frames of the Idle clip showing glances and a full blink. The check page was run from a local server at 1440 x 900 with no console errors. Not tested: frame rate, any real browser or phone, the published check page inside claude.ai.

- Round 4, founder 1 only: the compressed file was loaded in headless Chromium (three.js, software graphics) and compared with the sheet from the front, right side and back with an orthographic camera, in face close-ups with and without sunglasses, and at eight frames of each of the seven clips, plus six close poses. The Blender file was checked with `plugin_route/validate.py` against the plugin's validation checklist: scale 1.26 m, standing on Z 0, transforms applied, no loose geometry, no unused material slots, 16 materials. Open tube ends on the brows, mouth and hoodie cords show as non-manifold edges; the hair is triangles after decimation. Not tested: frame rate, any real browser or phone, the check page with this model.

- Round 3, founder 1 only: the compressed file was loaded in headless Chromium and compared with the sheet from the front, right side and back, in face close-ups with and without sunglasses, and at three frames of each of the seven clips. The updated check page was published but was not opened in a browser after the update.
- Round 2: every GLB named above was loaded in headless Chromium through `viewer/shoot.mjs`. Each founder was compared with its sheet from the front, side and back and in a face close-up, and seven clips were checked at several frames each on the compressed files. The rooster's four karate clips were checked at key frames on the compressed file. The check page was run from a local server at 1440 x 900 with all four characters: no console errors, all clip buttons listed, including the karate clips. Smoothness was judged from stills only, not from watching the motion at full speed.
- Round 1: every GLB was loaded in headless Chromium (three.js, software graphics, up to 2400 px wide) through `tools/characters/viewer/shoot.mjs`. Each founder was looked at from the front, side and back, in close-ups of the head, with sunglasses on and off, and at eight frames of each of the seven clips on the compressed files. The rooster was looked at from four angles and at eight frames of each of its four clips.
- The interactive check page was run from a local server at 1440 x 900 and 390 x 844: fonts loaded, no console errors, no sideways overflow; switching between the four characters, the clip buttons, the backdrop buttons and the sunglasses control worked. It was not opened inside claude.ai, so its behaviour there is unconfirmed.
- Not tested: frame rate (software graphics cannot give one), any real browser or phone, and the models inside the hero scene.
- Not built: the sticker outfits. Only the everyday outfit exists for each founder. See `GAPS.md` G8.

## Next step

Jasraaj checks the round 5 founder 1 (code sculpt). With his yes, founders 2 and 3 are built the same way; with changes, founder 1 is reworked first. Earlier: Jasraaj checks the round 4 founder 1 (Blender skills plugin route) against his sheet. With his yes, founders 2 and 3 are built the same way; with changes, founder 1 is reworked first. Earlier: Jasraaj checks the new founder 1 against his sheet. With his yes, founders 2 and 3 are built the same way; with changes, founder 1 is reworked first. Earlier note, kept for the record: Jasraaj looks at the round 2 founders and the rooster's karate clips and approves or asks for changes. If he wants a closer likeness, the Figma Weave test needs him to accept the model terms in Weave first; its credit cost is shown for his approval before it runs. After approval: the typeface comparison Jasraaj agreed to, then Phase 3, which needs `GAPS.md` B1 settled first.
