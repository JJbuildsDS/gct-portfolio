# GAPS.md

Missing facts, conflicts and things only Jasraaj can supply or run. Nothing listed here goes on the site until it is closed. Last updated 22 Dec 2026, with the rooster-only site, "cluttered studio desk" version (section H).

This repo is public. Items that involve personal details are described without names here. The named version is in the Phase 1 report to Jasraaj.

## A. Decisions

Closed on 10 Dec 2026 by Jasraaj. Full wording is in docs/phase-1/DIRECTION.md, section 6.

| # | Was | Decided |
| --- | --- | --- |
| A1 | Three versions of the tagline | Hero uses "The masala your brand needs." The line "Your CMO, on hand." goes in About and the footer |
| A2 | Whether the full name behind GCT may be written out | Never, anywhere on the site, including as a label for the dish. The plate stays in the scene |
| A3 | Rooster's shades against a sunglasses control | The rooster always has its sunglasses on. The control changes the founders only |
| A5 | Space Grotesk | Kept for tags, dates and units only |
| A7 | Cream or black page | Cream throughout. Black for the Film section only |
| A8 | One sticker per tile against five in the hero | The hero is a stated exception |
| A10 | Domain and email | studiogct.com and hello@studiogct.com |
| A11 | Load target | Matters for the mobile site only: LCP under 2.5 s on 4G there. Everything kept reasonably light. The brand book's 1 s figure is not used |

Still open:

| # | Gap | Input needed |
| --- | --- | --- |
| A9 | Launch stickers. Jasraaj: coffee and F1 are in, and the stickers should be for all founders. Proposed set: coffee, F1, football, archery, music. They are icon stickers, not word pills | A yes, or the names to swap |
| A12 | Real brand marks on props (clubs, car makers, bands, software). This now includes the maker logos on the three computers in the hero: a MacBook, a Windows PC and a black Windows laptop | Written confirmation per mark. Until then the computers are drawn without logos |
| A13 | Manan's "Windows PC": a desktop with a monitor, or a laptop | One word. Working assumption: a desktop, since the other two were named as laptops |
| A14 | The site that moves to /legacy writes the full name out in its title, metadata and copy (`sources/index.html`, `package.json`). `static/avantus/index.html` does not contain it | Whether the "never written out" rule covers /legacy too. Nothing was changed |
| A15 | Decision A2 is read as covering visible copy, labels, alt text, page titles and metadata on the new site | Say if that reading is too strict |

Typefaces: Jasraaj said on 10 Dec 2026 that the site need not stick to the current fonts. All three brand book faces are kept, with the reasons in docs/phase-1/DIRECTION.md section 6.

Followed from the brief without a separate answer: the shades glyph is not placed on founders' faces (they wear their own modelled pairs), and no small label sits above any headline.

## B. Repo and build conflicts (must be settled before Phase 3)

| # | Gap | Input needed |
| --- | --- | --- |
| B1 | This repo is a Vite and Three.js fork of brunosimon/folio-2025. Its `CLAUDE.md` and `PRD.md` forbid React and Next.js, set Amatic SC and Nunito as fonts and a red, white and beige palette. The new brief asks for Next.js App Router, React Three Fiber and the brand book fonts | A yes to update `CLAUDE.md` and `PRD.md` to the new brief, or a different plan |
| B2 | The current site must move to /legacy and /avantus and /pdf must keep working. `vercel.json` is set to the Vite framework | Approval of a migration plan at the start of Phase 3. Nothing was moved in Phase 1 |
| B3 | `lib/brand.js` holds placeholder hex values that differ from the brand book | Replace with the brand book values in Phase 3. Not changed in Phase 1 |
| B4 | The repo is public. Founder photos, reference screenshots, pricing and unconfirmed client figures were kept out of it | Say if the repo should become private, or confirm this split |
| B5 | Skills named in the brief: `ui-ux-pro-max` is available. `greensock/gsap-skills`, `CloudAI-X/threejs-skills` and `frontend-design` could not be installed from this environment, and `wass08/r3f-ultimate-character-configurator` could not be opened, because GitHub access here is limited to this repo | Install the skills in the project, or allow those repos, before Phase 3 |
| B6 | The cloud environment's network allowlist was widened in Phase 1, with approval, so the two reference sites and their asset hosts could load. In Phase 2A `cdn.openart.ai` was added, with approval, so generated images can be downloaded | Nothing needed. Listed for the record |

## C. Brand assets missing or unusable

| # | Gap | Input needed |
| --- | --- | --- |
| C1 | The brand book Figma file is a Slides file. The Figma tools available could not list its layers or variables, so all values were read from the PDF export | Either an export of the colour and type variables, or a check of the six uncertain values below |
| C2 | Six scale colours could be one step off in the last digit: Red 100 #F9D1DD, Red 200 #F3A8BC, Grey 50 #F4F1EB, Grey 100 #E8E2D6, Grey 400 #8E8A83, Cream 400 #D9C7A6 | Confirm or correct from Figma |
| C3 | `gct-logo-vector-8.svg` and `-9.svg` use live text in Monument Extended, which is not embedded, so they render in a fallback font | SVG exports with text outlined |
| C4 | No vector files for the rooster illustration, the shades mark, the Curtain, the two shades patterns or the 26 icons. The logo PNGs are small (the main mark is 562 px) | SVG exports from Figma |
| C5 | The 1.8 second logo animation exists only as six frames on slide 52 | The animation file, if one exists |
| C6 | Client logos are low resolution (about 230 to 330 px wide) | Vector or larger versions |
| C7 | The portfolio deck is set in a face that looks like Inter | Nothing needed. The site will not copy the deck's type |

## D. Project content missing

| # | Gap | Input needed |
| --- | --- | --- |
| D1 | The `6-project-media` folder and the videos zip described in `7-CONTENT-NOTES.txt` were not uploaded. This is the largest content gap. Without them every project block would be built from small crops of deck slides | Upload both |
| D2 | German Embassy Christmas Carnival: no photos, video, dates or text supplied | Media and a short description |
| D3 | OMNIYAT: figures are in the deck, but no post images | Post images from April 2025 to April 2026 only |
| D4 | Gully Labs x Royal Enfield: no film file or link. The brief calls it "Keep Hunting", the deck calls it a Hunter 350 collaboration | The film or a link, and the correct title |
| D5 | Music video credits: the six view counts on the deck add up to 30.3M, the headline says 30.6M. Counts were "checked 21 Sep 2026" and could not be re-checked because YouTube is not reachable from this environment | The correct total, the links, and the banner each was produced under |
| D6 | One track is written two ways in the supplied files (with and without a featured artist) | The correct credit line |
| D7 | Pepper Pods client quote has no name, role or permission | Name, role and a yes from the client, or the quote stays off |
| D8 | The deck says "Four brands. One address." for the hotel group in one place and three brands elsewhere | The correct count and names |
| D9 | Pepper Mint: illustrated walls and neon sign are not GCT work. The deck's Pepper Mint cover and one "logo in the world" tile show them | Confirm which Pepper Mint images are safe to show |
| D10 | Quratr and the live events work are in the deck but not in the brief | In or out |
| D11 | Ekaya, Avantus and AHS need a yes before they are shown. AHS has no files at all | Yes or no for each, plus files |
| D12 | "50+ projects" on the deck is labelled as the combined experience of the team | Whether to show it, with that label, or leave it out |
| D13 | Brand guideline PDFs for the three hotel brands and a showreel are named as not available | Upload if they exist |

## E. Founder photos and avatar sheets (names in the phase report)

| # | Gap | Input needed |
| --- | --- | --- |
| E1 | No founder has a side or back view | Closed 10 Dec 2026: design those views from the existing photos |
| E2 | One founder has no photo with sunglasses | Closed 10 Dec 2026: design the pair from the existing photos. It will be shown in the Phase 2A sunglasses check for approval |
| E3 | One founder's default eyewear was an open question from the brief | Closed 10 Dec 2026. The answer is in the private project notes |
| E4 | Two photos are very small | Larger versions if they exist |
| E5 | No photo shows any founder's shoes clearly, except one founder's trainers. Shoes on the other two sheets are designed | Say what each founder usually wears on their feet, or accept the designed pairs |
| E6 | Default outfits were picked from the photos: founder 1 a black hoodie and khaki trousers, founder 2 an olive hoodie and black cargos (Jasraaj's instruction, colours picked by the thread), founder 3 a black jacket over an off-white hoodie with jeans | Confirm, or name other outfits or colours |
| E7 | Founder 2's hair was redone on 14 Dec as straight and swept up. Jasraaj approved the set as is. The sunglasses check still shows the earlier hair; the 3D model follows sheet v2 | Nothing needed |
| E8 | Reference photos for the sheets were uploaded to the studio's own OpenArt account, because the image model works from them. Results sit in that account's default project, uncategorised | Say if they should be filed elsewhere or removed |
| E9 | Founder 1 has no photo in sunglasses. The pair on that check (brown tortoiseshell, dark green lenses) is designed | A yes, or a description of the pair |
| E10 | The sunglasses checks are close-ups, so faces there read a little more detailed than on the full-body sheets. The 3D models will follow the sheets | Nothing needed unless the close-ups look off |
| E11 | The rooster sheet uses a Tikka Red backdrop instead of cream so the cream body shows. Measured on the image: backdrop #B8023C, body #F2E2C8, wattle #D01145. The 3D build will use the exact brand values | Nothing needed |

## F. Reference study: parts not seen, and checks only Jasraaj can run

Both sites were viewed in a headless browser at 1440 x 900 and in phone emulation, with software graphics. Details are in `REFERENCES.md`.

Not seen:
- poch.studio: the Vimeo hero video and the Vimeo tiles in the project strips never loaded. One hover state did not trigger.
- digitalpanda.com: case study hover videos did not load. Two hover panels, the team arrows and the open phone menu did not respond in the capture.
- No frame rate was measured and no sound was heard on either site. Software graphics cannot give a real number.
- Touch gestures were not tested on a real phone.

Checks for Jasraaj, on his own laptop and phone. The full steps are the seven items at the end of `REFERENCES.md`:
1. Poch hero video: what it shows and whether it loops.
2. Poch video tiles: whether they play on their own or on hover.
3. Digital Panda at full quality: the idle walk-in and any reaction to the mouse.
4. Digital Panda exit feel: how smooth the stand-up and walk-off look.
5. Digital Panda sound.
6. Digital Panda case study hover videos.
7. Both sites on a real phone.

## G. 3D characters (Phase 2B)

| # | Gap | Input needed |
| --- | --- | --- |
| G1 | The route for the three founder models | 14 Dec 2026: Jasraaj chose to stay free in Blender with the sheets painted on, and said Figma could be tried if it gives better results. A Figma Weave test of one founder is prepared but waits on Jasraaj accepting the model provider's terms in the Weave app; its credit cost will be shown for approval before it runs |
| G2 | Round 1 founders were rejected ("look nothing like the approved sheets"). Round 2 paints each sheet onto its founder and reshapes faces and hair against the sheets. It is closer but not exact: faces are softer and a little smudged, heads rounder, founder 2's hair helmet-like, founder 3's curls lobed, some trouser smudges. The faces have no bones, so eyes and mouths do not move | Jasraaj's approval of round 2, or a list of changes, or a yes to the Figma Weave test (G1) |
| G12 | Founder 1 rebuilt from scratch (round 3, 15 Dec 2026). Closest so far from the front. Still differs from the sheet: hair lower and smoother than the tall curls, softer side profile, light temple edges, colour seams at the neck, trouser hems and shoes, no shoe laces | Jasraaj checks founder 1. Founders 2 and 3 are built only after his yes |
| G13 | Founder 1 rebuilt with only the Blender skills plugin (round 4, 15 Dec 2026). Reads as founder 1 in colours, clothes, curls, brows, eyes and smile, but is a simpler, rounder toy than the sheet: wider, boxier hoodie without sleeve rolls, flared trousers, flat shoes, a wider hair mass, smoother face with a heavier jaw. Typing hands hang over the keys. Bone and clip names differ from rounds 1 to 3 (plugin names, `AN_` clips), so the check page and site code need the new names if this route is kept | Jasraaj checks founder 1. Founders 2 and 3 are built only after his yes |
| G14 | Founder 1 rebuilt in code (round 5, 16 Dec 2026), the closest so far, but not an exact match: smaller, busier curls than the sheet's ringlets, nose reads larger at full size, fuller sleeves with softer rolls, broader shoulders, trouser legs join higher. The browser shows flatter skin and hair than the Blender render. No ChatGPT or other image-to-3D tool was used; the paid routes (Meshy, Figma Weave) are still open and need Jasraaj's yes | Jasraaj checks founder 1. Founders 2 and 3 are built only after his yes |
| G3 | The rooster sheet fans the comb left to right in both the front and the side view. The model follows the front view and the logo, so from the side the comb reads as one lobe | Say if the comb should run front to back instead |
| G4 | `Peek` leans one way only, to the character's own left | Nothing needed. The scene can turn the character |
| G5 | The founder clips are hand-keyed poses, not captured motion. Round 2 made them smoother (splines, every frame keyed, bones trailing each other), judged from stills only. A small crease can show on the front of a thigh in the seated clips | Jasraaj watches the clips on the check page and says if any should be redone |
| G6 | The scale is a working value: founders 1.30 m to the top of the hair, rooster 0.5 m | Check in the hero scene in Phase 3 |
| G7 | No frame rate exists for any model. The check page was run on software graphics only and was not opened inside claude.ai | Jasraaj opens the check page on his laptop and phone and reads the frame rate shown there. A full check follows once the hero is built |
| G8 | The sticker outfits (coffee, F1, football, archery, music) are not built. Each founder has only the everyday outfit. Top, bottom and shoes are separate nodes on the rig so outfits can swap | Built in Phase 3 with the sticker system, once the sticker set (A9) is confirmed |
| G9 | In each founder file the sunglasses node is visible, and founder 3's everyday pair is too. From a three-quarter angle a thin edge of eye white can show beside the shades on founders 1 and 3 | Nothing needed for the nodes: the site hides the sunglasses on load and swaps the two pairs. Say if the sliver matters |
| G10 | The rooster's four karate clips (chop, kick, punch, bow) are new and not yet placed in any scene. Where they play (hero, pop-ins) is not decided | Decide in Phase 3 or 4 |
| G11 | Round 2 raised the four models from 1,715 KB to 2,474 KB, still under the 5 MB hero budget before the table and props | Check the full hero payload in Phase 3 |

## H. Rooster-only site, "cluttered studio desk" version

| # | Gap | What would close it |
| --- | --- | --- |
| H1 | Every project tile is a crop of the portfolio deck, so images are small and soft on large screens. The media folder and the videos (D1) are still missing | Upload both |
| H2 | Ekaya Decors shows its logo only | Post images or the calendar |
| H3 | OMNIYAT shows one reel cover from the deck. The other tiles are drawn from the deck's figures | Post images, April 2025 to April 2026 only |
| H4 | German Embassy Christmas Carnival is not on the page, because nothing was supplied (D2) | Media and a short description |
| H5 | Music video view counts are left off: they could not be re-checked (D5). Two credits remain since 22 Dec: Shut Up and Je Tu Hundi Naal | The correct counts and links for those two |
| H6 | Settled 22 Dec 2026: Jasraaj asked for Gully Labs and Chaar Diwaari to come off the site. Images moved to `archive/`, not served | Nothing needed |
| H7 | Sharper Pepper Pods and Pepper Mint posts exist in this repo as December previews, not used here because they were not approved for the portfolio | Yes or no |
| H8 | Avantus and Ekaya are shown "for now", as Jasraaj said on 21 Dec. AHS stays off | A final yes or no before launch |
| H9 | `/legacy` writes the full name out in its title and copy (A14) | Say if `/legacy` should change |
| H10 | No real frame rate, no real device, no Safari or Firefox | Jasraaj opens the preview on his laptop and phone |
| H11 | The client logo row from the deck is not on the page: the logos are low resolution (C6) | Vector logos and a yes for each |
| H12 | Product design is listed as a service (Jasraaj, 22 Dec 2026) by name only, and no project shows it | One short line on what it covers, and any project to show |
| H13 | Events is listed as a service (Jasraaj, 22 Dec 2026). Its line, "Run and captured", is from deck slide 24. No event project is on the page (H4, D10) | Which event to show, with media |

## Recommended next step

Jasraaj looks at the rooster site preview on his own laptop and phone (H10), then uploads the media folder (D1, H1). Earlier note, kept for the record:

Jasraaj's check of the from-scratch founder 1 (G12). Earlier: Jasraaj's approval of the round 2 founders and the rooster's karate clips (G2), or a yes to the Figma Weave test (G1). E5, E6, E8 and E9 can be answered at the same time. A9 (sticker set), D1 (media upload) and B1 (the `CLAUDE.md` conflict) are still needed before Phases 3 and 4.
