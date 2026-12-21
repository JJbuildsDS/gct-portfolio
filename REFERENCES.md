# REFERENCES.md

Phase 1 study of the two reference sites. Written 10 Dec 2026.

Nothing here is copied into the GCT site. These notes record what each reference does so that GCT can build its own version in its own brand.

## How the references were viewed

| Item | Detail |
| --- | --- |
| Browser | Headless Chromium driven by Playwright, inside a cloud container |
| Desktop size | 1440 x 900 viewport |
| Mobile size | iPhone 13 emulation, 390 x 844 |
| Graphics | Software WebGL (SwiftShader). No real GPU |
| Input | Scripted mouse moves, hovers, clicks, drags and wheel scrolls |
| Evidence | 19 contact sheets of screenshots saved in the project files under `phase-1/references/` (kept out of this public repo because they show other studios' work) |

Limits of this viewing method, stated once so every note below can be read with them in mind:

1. No frame rates were measured. Software rendering makes any frame rate number meaningless, so none is quoted.
2. No sound was heard. Digital Panda shows a mute icon inside its monitor, so that site has audio that was not checked.
3. Screenshots are stills. Motion between stills is inferred from the sequence of frames and is marked "inferred" where that applies.
4. Timings during load were affected by blocked analytics hosts, so load times are not quoted.
5. Poch's Vimeo videos never loaded (details in section A). Digital Panda's case study hover videos never loaded (details in section B).
6. Touch gestures on mobile were not tested. Mobile notes come from scrolling an emulated phone viewport.

Steps for Jasraaj to check the parts that could not be seen are at the end of this file.

---

## A. poch.studio

Built with Framer. Page height at 1440 wide: 7,654 px. Black background throughout. Fonts loaded by the page: Season Sans and Season Mix (text), Lacquer and Fontdiner Swanky (handwritten labels and the call to action).

What GCT wants from this reference: scroll flow and project layout. That means items A2, A4 and A5 matter most.

### A1. Load

Seen: black screen, then the "poch" wordmark alone in the centre, then the hero text and the nav appear.

Not seen: the exact transition between wordmark and hero (stills only).

### A2. Floating pill nav

Seen:
- Fixed to the bottom centre of the window on every scroll position. 42 px tall, about 60 px above the bottom edge at 900 px height.
- Three pills side by side: a logo pill (90 px wide), a links pill holding Work, Services and Pricing (190 px wide), and a cream call to action pill reading GET STARTED in a marker face (111 px wide).
- The two dark pills are a translucent grey, `rgba(79, 79, 79, 0.3)`. Over white pricing cards the nav reads as frosted glass, so the content behind shows through softly.
- Link text is 12 px.
- Hover on a link: a small dot appears under the word and the word lifts slightly. Captured for Work, Services and Pricing.
- Click on Services: the page scrolls smoothly to the Services section. It had arrived within 2 seconds.
- On the phone viewport the same nav stays at the bottom and the call to action reads CONTACT.

Not seen: hover state of the call to action pill (the hover script could not target it). Keyboard focus styles.

Take for GCT: a bottom-centre pill nav that never leaves, with one loud action pill. GCT's version uses the brand book pill buttons and the roundel, not Poch's shapes or wording.

### A3. Hero

Seen:
- Centred headline, three lines, white on black: "We are Poch, a design studio of few friends with endless ( ) skills and ideas." A tiny looping animation sits inside the brackets.
- Below the headline sits one large video area, 1320 x 762 px.
- On the phone viewport a still key visual showed in that area: glossy 3D objects on black.

Not seen: the desktop hero video. It is a Vimeo embed and stayed on a loading spinner for the whole session. Mouse moves over the hero changed nothing visible, which may only be because the video never loaded.

GCT does not take its hero from this site, so this gap has low impact.

### A4. Project block (the main thing to learn from)

There are five project blocks, one after another, split by a thin horizontal rule. Each block has the same three rows.

Row 1, tags and link:
- Left: two or three tag pills. Each is 30 px tall, fully rounded, white at 20 percent opacity on black, 12 px text. Examples: Brand Identity, Web Design, Packaging.
- Right: one white pill reading "See Full Case" with an arrow. On hover it turns pink. It links out to Behance. The fifth project has no such link.

Row 2, title and two text columns:
- Left: the title, 25 px. The project name is semi-bold, then a colon, then a regular-weight line saying what the work was. Example pattern: "Name: one sentence on what was made and for whom."
- Right: two narrow columns of 12 px text, each about 265 px wide. The first column gives the context (who the client is and what they needed). The second gives the approach (what the studio did).
- The space between the title and the two columns is left empty.

Row 3, sideways media strip:
- A single row of tiles that runs past both edges of the window.
- Each tile is 320 x 350 px with a 10 px corner radius and about 10 px between tiles.
- Tiles mix photos, mockups, GIFs and videos.
- The strip drifts left on its own. Its position changed between two screenshots taken 3 seconds apart with no input.
- Dragging with the mouse moves the strip. A horizontal wheel gesture also moves it.
- The strip loops. The page holds each media set two or three times to make the loop seamless.
- Clicking a tile opened nothing. There is no lightbox.
- On the phone viewport the strip becomes a one-tile carousel with left and right arrows and a row of dots.

Not seen: tiles that are Vimeo videos showed a spinner. That affects roughly half the tiles in the Open Office, Trapeze and Crystal Car blocks and one in Modern Mayr. Whether videos start on hover or play on their own is unknown.

Take for GCT: the three-row block (tags, then title with context and approach columns, then a sideways strip) is the pattern for every GCT project. GCT adds a fourth optional row for verified results.

### A5. Scroll flow

Seen: hero, then Projects, Services, a call prompt, Pricing, FAQ, a closing line with a form, then the footer. Each section opens with a tiny handwritten label (PROJECTS, SERVICES, PRICING, FAQ) centred above it. Scrolling is plain vertical scrolling with no pinned or hijacked sections. One project block fills roughly three quarters of a 900 px window, so the reader meets about one project per screen.

Note for GCT: the tiny section labels are exactly the eyebrow labels that GCT's rules ban. GCT will not use them.

### A6. Services

Seen: a two-line centred heading, then two dark cards side by side (Branding, Digital). Each has a 3D or pixel illustration, a title, a one-line subhead and a two-column list of services. Hovering a card changed nothing visible.

### A7. Call prompt

Seen: two short numbered questions, then a very large pink "Call us!" in a display face, a sticker-style phone illustration, a starburst sticker reading "It's free!", and a pill button. The button turned from pink to white on hover.

### A8. Pricing

Seen: four cards in a row, three white and one pink. Each has a name, a one-line tagline, a list of inclusions and a large price. Add-ons sit in a muted list under some cards. Each card has a "Get This Package" pill. On hover that pill turned from white to cream. Hovering a card body changed nothing visible.

GCT will not show pricing, so this is recorded only for completeness.

### A9. FAQ

Seen: five questions with a plus icon. The first is open by default. Hovering a question dims its text. Clicking a question opened it and closed the one that was open.

### A10. Closing form and footer

Seen: a line illustration of a figure on a bicycle, a two-line closing headline, a four-field form (name, email, package, messenger contact) with a pink submit pill, then a huge cream "poch" wordmark filling the width, three social links in large type and a one-line copyright.

Not tested: submitting the form.

### A11. Mobile

Seen at 390 x 844: single column, same order. Project text stacks above a one-tile carousel. Service cards and pricing cards stack. The bottom pill nav stays. A chat-style card with a person's photo and an "Online" badge appears near the end.

---

## B. digitalpanda.com

Built in Webflow with custom scripts. Libraries the page loads: GSAP 3.15.0 with ScrollTrigger and SplitText, Lenis 1.3.25 for smooth scroll, Swiper 11.1.14, and a WebGL scene made with cables.gl that loads glTF models. Page height at 1440 wide: about 13,100 px. Fonts: PP Editorial New (thin serif, headlines), PP Mori (sans, body and labels), Kuniforma (wide caps, section heads) and a pixel face used in the transition.

What GCT wants from this reference: the hero and character style once the scene has fully loaded, and the exit. That means items B2 to B5 matter most. GCT ignores the blocky loading effect in B1.

Important: the site ships two heroes. It checks the graphics hardware and adds a class named `is-lite-3d` to weak machines. My container counted as weak, so by default it showed a still image. Adding `?lite3d=0` to the address forced the full 3D scene. Both were studied. This is direct evidence that the reference itself uses the weak-GPU fallback that the GCT brief asks for.

### B1. Load (to be ignored, recorded for completeness)

Seen in the full 3D version: pale lilac page, the headline fades in, then the desk scene arrives as large soft blocks that sharpen into the finished render. The wide DIGITAL PANDA wordmark fades in last, with a 3D panda head in a purple circle between the two words.

### B2. Hero layout

Seen:
- Background: one flat pale lilac. No gradient, no floor line, no horizon.
- Top: the wordmark spans the full width. Nav sits under it in 12 px caps: Work, About, Services, Blog on the left and Let's talk on the right.
- Headline: 30 px thin serif, two centred lines, directly under the wordmark.
- Scene: sits in the lower two thirds, about 1280 px wide. It floats on the flat colour with no ground plane, like a model on a seamless backdrop.
- Bottom: a "Trusted by" row of eight client logos.

### B3. Character and scene style

Seen:
- The scene is an L-shaped grey office cubicle viewed from a raised three-quarter angle. An orange office chair is the one strong colour.
- Characters are pandas with large round heads, short limbs and thick bodies. Head height is close to one third of total height.
- Surfaces are matte. No gloss, no hard speculars. Light is soft and even from above and in front, with gentle contact shadows.
- Clothes look like real fabric: a patterned hoodie on the seated panda in the still version, a multicolour striped top in the 3D version, a dark hooded jacket on the second panda.
- Faces are simple: black eye patches, small eyes, small nose, little or no mouth.
- The desk is full of personal clutter, all readable at a glance: three posters, a pinboard with sticky notes and photos, a desk lamp, file holders, a cactus and two succulents, a Rubik's cube, a green mug, a tiny panda figurine, a yellow digital clock showing the current time, a desk calendar, a spring toy, and a cream CRT monitor with stickers on the base.
- Detail density is high on the desk and zero on the backdrop. That contrast is what makes the scene read cleanly.

Take for GCT: chunky rounded humans with big heads and short limbs, matte materials, real-looking clothes, soft studio light, a flat backdrop, and clutter that tells you who each person is. GCT's backdrop is Malai Cream, not lilac.

### B4. Hero idle behaviour (before any scroll)

Seen over 21 seconds with no input, full 3D version:
- The seated panda types and shifts.
- A second panda in a dark jacket walks in from the right edge, stops beside the desk holding something green, then walks back out to the right. Frames at 3, 6, 9, 12 and 15 seconds show the walk in, the stop and the walk out. This is the "leans back in" beat from the brief. It happens on a timer, not on scroll.
- At another moment the seated panda throws both arms up in a stretch.
- Moving the mouse across the scene produced no clear camera move. The seated panda's pose differed between mouse positions, which may be the idle cycle and not a response to the mouse. Marked as not established.
- The panda head inside the wordmark turns to follow the pointer. Seen in the footer copy of the wordmark, where the head faced left and right as the pointer moved.

### B5. Scroll exit (the main thing to learn from)

Seen in 100 px scroll steps, full 3D version:
- Within the first 100 px of scroll the seated panda is already out of the chair and walking toward the viewer and right, and the second panda is leaving with its back turned. The chair is pushed aside.
- By 200 px the desk is empty. The exit takes roughly one flick of the wheel.
- From 200 px to about 1,100 px the camera pushes in toward the monitor. The wordmark and headline slide away. The nav shrinks to a slim bar with the panda head as a small centre mark.
- From about 1,200 px to 2,100 px the monitor's dark screen fills the window. A mute icon shows at the bottom. On the way back up, a showreel was playing inside the screen with the line "Living, Breathing, Digital Experiences".
- From about 2,300 px the window is near-black. Three small stat lines sit at the top. A three-line statement types on in a pixel face, then a ragged pixel edge wipes upward and the same statement is revealed in the thin serif on a white page.
- The whole hero is one tall pinned section, about 2,700 px of scroll, followed by a 900 px statement screen.
- Scrolling back to the top restored the scene with the seated panda back in the chair.

Inferred, not seen as motion: the stand-up and walk are short animation clips fired by the first scroll, not scrubbed frame by frame, because the pandas were mid-stride at 100 px and gone at 200 px.

Take for GCT: fire a short run-off clip on the first scroll, keep it under about one wheel flick, and let the page move on straight away. GCT sends the three founders to the nearest screen edges with the rooster following, and goes to the work, not into a monitor.

### B6. Still hero for weak machines

Seen: one 1280 x 720 image of the same scene in the same position. A single panda sits with its back to the viewer. Nothing moves. On scroll the image simply scrolls away and the page continues to the statement. The page stays fully usable.

Take for GCT: the fallback is a single finished frame of the same scene. GCT's brief asks for a pre-rendered loop plus poster, which is one step richer than this.

### B7. Nav

Seen: text links in small caps. Hover turns a link purple with an underline. Clicking Let's talk slides a contact panel in from the right over a dimmed page. The panel holds service chips, timeline chips, five fields and a Send message button. Escape closed it. On the phone viewport the links collapse behind a Menu button.

Not seen: the open state of the phone menu (the tap did not register in the capture). The Work and Services hover panels that the page's markup describes.

### B8. Statement screen

Seen: three stat lines across the top in tiny caps (years, time zones, languages), and one centred statement in 60 px thin serif with the last line in purple.

### B9. Featured case studies

Seen: a wide-caps section heading, then three projects stacked. Each has a 60 px thin serif title on the left, a column on the right holding a row of tiny caps tags, a 15 px paragraph and a "view project" link, then a row of three image cards at 452 x 254 px, then a thin rule. Ends with a black button and a square arrow button.

Not seen: each card holds a looping video that should play on hover. The video sources were empty in this session, so no hover video played.

Compared with Poch: same idea of title, tags, text and media per project, but fixed three-up media and no sideways movement. GCT follows Poch here.

### B10. What we do

Seen: three tall lilac cards (Design, Development, Motion), each with a serif title and one sentence. At the bottom of each card a pile of coloured pills (purple, green, black) lies tumbled at angles, as if dropped. Pill positions differed between two page loads, which points to a physics drop on entry. Hovering a pill changed nothing visible.

Take for GCT: tumbled pills are close to the brand book's tilted stickers. Worth using for tags in one place.

### B11. Team

Seen: black section, serif headline, then a sideways row of iridescent CD discs. The centre disc shows a team member's photo, name, role and a hobby line. Arrow buttons sit below. Dragging the row moved it to the next person. Under the row, one long serif paragraph lists every hobby, and the hobby of the person in the centre is highlighted in purple.

Take for GCT: personal interests are treated as content. GCT does the same through props and stickers.

### B12. Blog list

Seen: three rows, each with a date, a caps title, a short paragraph and outlined tag chips. A tilted illustration card appears over the row under the pointer. It showed on a different row in each of two captures, matching where the pointer was.

### B13. Footer

Seen: black. A two-line serif prompt, email and phone, then the huge wordmark in purple with the 3D head between the words, six link columns, partner badges and social links. The head turns toward the pointer.

### B14. Mobile

Seen at 390 x 844: the still hero image, cropped tight on the panda and chair. No live 3D. Stats and statement stack. Case study cards stack one per row. Service cards stack and keep their pill piles. The team row shows one disc at a time.

---

## What GCT takes from each

| From | Take | Leave |
| --- | --- | --- |
| Poch | Bottom pill nav. Project block with tags, title, context and approach columns, sideways media strip. One project per screen rhythm | Black-only page, tiny section labels, pricing cards, handwritten faces |
| Digital Panda | Hero scene on a flat backdrop. Chunky matte characters. Personal clutter. Timed walk-in. Run-off on first scroll. Still fallback for weak machines. Head that follows the pointer | Blocky load effect, zoom into a monitor, pixel wipe, lilac and purple, thin serif type |

---

## Checks only Jasraaj can run

These close the gaps listed above. Each takes a few minutes in Chrome on the Mac.

1. Poch hero video. Open https://poch.studio/ and wait for the area under the headline to play. Note what it shows, whether it loops, and whether it reacts to the mouse.
2. Poch video tiles. Scroll to the Crystal Car project. Note whether the video tiles play on their own or only on hover, and whether they have sound.
3. Digital Panda at full quality. Open https://www.digitalpanda.com/ and leave the mouse still for 30 seconds. Confirm a second panda walks in and out. Then move the mouse slowly across the scene and note whether the camera or the pandas react.
4. Digital Panda exit feel. Scroll one notch at a time from the top. Note how smooth the stand-up and walk-off look and whether scrolling back up plays them in reverse.
5. Digital Panda sound. Click the speaker icon inside the monitor and note what plays.
6. Digital Panda case study hover. Hover each image card under Featured case studies and note whether a video plays.
7. Real phone. Open both sites on the phone and note whether Digital Panda shows live 3D or the still image.
