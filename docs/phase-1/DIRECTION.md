# DIRECTION.md

Phase 1 direction for the Studio GCT portfolio website. Written 10 Dec 2026.

This is the text version of the direction board. The board itself (with brand imagery, reference screenshots and a scene diagram) is a private page shared with Jasraaj and its source is in the private project files at `phase-1/board/index.html`. Nothing here is built yet. Jasraaj approved this direction on 10 Dec 2026.

Sources: `Studio-GCT-Brand-Book.pdf` (91 slides), `Studio-GCT-Portfolio-Deck.pdf` (30 slides), the supplied logo files, and the reference study in `REFERENCES.md`. Slide numbers are given so every value can be checked.

Honest limits:
- The brand book was read from the PDF export, not from Figma. The Figma file is a Slides file and the Figma tools available here could not list its layers or variables. Pages in the PDF are soft images 1,268 px wide, so small hex print was cross-checked against the colour of each swatch.
- No 3D, no image generation and no paid tool was used. Materials and the hero are described in words and a flat diagram.

## 1. Moodboard

One line: a Delhi dinner table that doubles as a studio desk. Flat, loud brand shapes around soft, matte people.

### 1.1 Colours from the real logo

Read from brand book slide 19 and confirmed by counting pixels in `gct-mark-full-colour.png`, which holds #C40042, #FAF1E0 and #000000.

| Name | Hex | RGB | Share |
| --- | --- | --- | --- |
| Tikka Red | #C40042 | 196 0 66 | about 30 percent |
| Malai Cream | #FAF1E0 | 250 241 224 | about 60 percent |
| Tandoor Black | #0A0A0A | 10 10 10 | about 10 percent |

The 60, 30, 10 balance is from slide 20.

Accents (slide 22). Rule on that slide: one accent colour per layout, never more than 10 percent of the surface, never on the logo.

| Name | Hex | Brand book use |
| --- | --- | --- |
| Ghee | #F2B705 | Highlights, stickers |
| Chutney | #1F7A4D | Growth numbers |
| Tandoor | #FF5A1F | Urgency |
| Lassi | #F6C8D4 | Quote grounds |
| Masala | #7A2E1A | Deep tone |

Scales (slide 21):

| Step | Red | Warm grey | Cream |
| --- | --- | --- | --- |
| 50 | #FDEEF3 | #F4F1EB | #FFFCF5 |
| 100 | #F9D1DD | #E8E2D6 | #FAF1E0 |
| 200 | #F3A8BC | #D3CDC2 | #F2E6CF |
| 300 | #EE7A9B | #B8B4AC | #E8D9BC |
| 400 | #DB3D6F | #8E8A83 | #D9C7A6 |
| 500 | #C40042 | #6B6B6B | |
| 600 | #A80039 | #4F4F4F | |
| 700 | #8F0030 | #3A3A3A | |
| 800 | #700026 | #242424 | |
| 900 | #5A001E | #121212 | |

Twelve of these values also appear in the token table on slide 24 and match. Red 100, Red 200, Grey 50, Grey 100, Grey 400 and Cream 400 could be one step off in the last digit. Confirm them in Figma before they go into code.

### 1.2 Brand imagery to build from

| Element | Slide | Use on the site |
| --- | --- | --- |
| The Rooster, large and cropped by the frame | 1 | Section openers, the 3D mascot |
| Three allowed crops: full, half, peek | 40 | Peek is the basis for pop-ins from screen edges |
| Shades patterns: tight brick repeat on red, loose scatter on cream | 39 | Section grounds, loading poster |
| Stickers: pills with a 3 px black outline and a 6 px hard shadow, tilted 4 to 8 degrees | 38 | The interest stickers in the hero, tags |
| The Curtain: two red curves around a cream centre | 37 | Reveals and section changes |
| Logo animation, 1.8 seconds, six steps, ends on the shades | 52 | The brand book names the website loader as one of its uses |
| 26 outline icons, 24 px grid, 2 px stroke. The shades are the only filled glyph | 43 | Interface icons |
| Studio GCT's own food photography | Deck slide 10 | Warm, close, a little messy. The tone for media |

### 1.3 Textures and surfaces

- Flat Malai Cream. The backdrop.
- Flat Tikka Red. Never a gradient.
- Shades pattern on red and on cream.
- Sticker pills with hard shadows.
- Flat Tandoor Black for film and night.

3D materials to build later, described and not rendered:
- Skin and hair: matte clay, no shine, soft contact shadows. From reference B.
- Clothes: woven cotton with visible weave at close range, as worn in the supplied photos.
- Table: one long slab in warm wood or laminate, rounded edges, a single block of colour.
- Kitchen metal: brushed steel for the plate and small bowls. The only reflective surface in the scene, kept soft.
- Rooster: flat cream body, Tikka Red wattle, black shades. The same three colours as the mark, with no extra shading colours.
- Backdrop: flat Malai Cream with no floor line, like a studio sweep.

### 1.4 UI references

Full notes are in `REFERENCES.md`. GCT copies no assets, layout or copy from either site.

| Reference | Take | Leave |
| --- | --- | --- |
| B, hero | Flat backdrop, chunky matte characters, clutter that tells you who sits there, a second character who walks in on a timer | Lilac, the cubicle, the pandas |
| B, exit | The exit is one quick clip. After 100 px of scroll both characters are already leaving and by 200 px the desk is empty | The long camera push into a monitor |
| B, clutter | Every object readable and personal. The desk clock shows the current time | |
| B, weak-machine fallback | Swap to one still image when graphics are weak | The blocky loading effect |
| B, tumbled pills | One place where tag pills tumble | |
| A, project block | Tags, then title with two text columns, then a sideways media strip that drifts and drags | The black page and the 12 px text |
| A, pill nav | Fixed at the bottom centre, a dot under the hovered link, one loud action pill | |

## 2. Visual guideline

The brand book already sets the rules. This section says how the website applies them and where the website brief overrides them.

### 2.1 Palette roles

Token names and values follow slide 24 (GCT Semantic, light mode). Contrast ratios were calculated for this document with the WCAG formula and match the figures printed on slide 23.

| Role | Colour | Where | Contrast |
| --- | --- | --- | --- |
| Page and hero backdrop | Malai Cream #FAF1E0 | Every section except Film | |
| Card | #FFFFFF | Result tiles, forms | |
| Card, quiet | Cream 200 #F2E6CF | Media placeholders, tag grounds | |
| Text | Tandoor Black #0A0A0A | All body copy | 17.65 : 1 on cream |
| Text, secondary | Grey 600 #4F4F4F | Captions, dates, sources | 7.30 : 1 on cream |
| Headline and action | Tikka Red #C40042 | Hero line, section heads, primary pill | 5.47 : 1 on cream |
| Action, hover | Red 600 #A80039 | Primary pill hover | |
| Hairline | Grey 200 #D3CDC2 | Rules between projects | |
| Film ground | Tandoor Black | Film section only, cream text | 17.65 : 1 |
| Never | Red text on black | Fails for body text | 3.23 : 1 |

Client colours stay inside client media and are never used for GCT's own interface.

### 2.2 Type hierarchy

Three typefaces, all from brand book slide 27 and all on Google Fonts: Unbounded for headlines, Instrument Sans for reading, Space Grotesk for tags and figures. Sizes come from the brand book type scale on slide 31.

| Role | Face | Size / line height | Notes |
| --- | --- | --- | --- |
| Hero line | Unbounded Black | 112 / 96% on wide screens, 80 / 100% desktop, 40 / 110% phone | Tracking -2% |
| Section head | Unbounded Black | 56 / 104% | Tracking -1% |
| Project name | Unbounded Bold | 32 / 115% | |
| Project line | Instrument Sans Regular | 24 / 140% | |
| Body | Instrument Sans Regular | 16 / 150% | 45 to 75 characters per line |
| Result figure | Unbounded Black 40, unit in Space Grotesk | | |
| Tag | Space Grotesk Medium | 12 / 130%, caps, 8% tracking | |
| Button | Instrument Sans SemiBold | 14, 16 or 18. Heights 36, 48, 60 | |
| Caption | Instrument Sans Regular | 12 / 140% | |

Rules:
- Headlines in sentence case. At most 8 words and 3 lines (slide 33).
- Unbounded never below 18 px and never for paragraphs (slide 28).
- No small label sits above any headline. The brand book does this on every slide, but the website brief bans it, so the site drops it.
- Space Grotesk appears only in tags, dates and units. Confirmed by Jasraaj on 10 Dec 2026.
- No Inter, no mono, no slab, no pixel faces in GCT's own interface.

### 2.3 Layout

Grid values from slide 83. The hero column is from the website brief.

| Breakpoint | Width | Columns | Margin | Gutter | Hero |
| --- | --- | --- | --- | --- | --- |
| Mobile | under 768 | 4 | 20 | 16 | Pre-rendered loop and poster |
| Tablet | 768 to 1023 | 8 | 40 | 20 | Pre-rendered loop and poster |
| Desktop | 1024 to 1439 | 12 | 64 | 24 | Live 3D, or fallback on weak graphics |
| Wide | 1440 and up | 12 | 80 | 24, max width 1280 | Live 3D, or fallback on weak graphics |

Whether tablets get live 3D is a Phase 5 call after real frame-rate tests.

- Corner radius 24 px on cards and media tiles. Buttons and tags are full pills (slides 76 and 79).
- Spacing on a 4 px base: 4, 8, 12, 16, 24, 32, 48, 64, 96.
- One project per screen on desktop, the rhythm seen on reference A.
- A pill nav fixed at the bottom centre: roundel, Work, About, and one red Contact pill.

### 2.4 The project block

- Row 1: tags on the left, one link pill on the right only when a real link exists.
- Row 2: name and one-line description on the left, context and approach as two columns on the right.
- Row 3: a sideways strip that runs past both edges. Tiles share one height and keep each medium's true shape (4:5 posts, 9:16 reels, 16:9 film stills). It drifts slowly, pauses on hover and focus, drags with a pointer, and has previous and next buttons for keyboards. On phones it is a plain swipe row with snap.
- Row 4: result tiles, only where a figure traces to a supplied file, each with its date range. No row at all when there is nothing verified.

### 2.5 Visual style

Do:
- Flat red, cream and black shapes around the 3D scene.
- The Rooster cropped large by the edge of the frame.
- Stickers with hard shadows, tilted, one message each.
- The Curtain as the frame for reveals and section changes.
- Food words for everything: colour names, sticker lines, the plate on the table.
- Matte, rounded, soft-lit characters.

Do not:
- Voxel, pixel-block or farm styling anywhere.
- Gradients of red, glass, glow or drop shadows on the logo.
- The shades glyph on a human face. Founders wear their own modelled sunglasses.
- The Rooster without its shades.
- The dish written out in words anywhere on the site. The plate is shown, not named (decided 10 Dec 2026).
- Two accent colours in one section.
- Stock photography or filters. Client photos are shown as shot.

Sources: brand book slides 16, 25, 41, 50 and 90, plus rule 9 of the website brief.

### 2.6 Iconography

- Use the brand book's 26 outline icons: 24 px grid, 2 px stroke, round caps and joins. They inherit the text colour and turn Tikka Red only when active.
- The shades are the only filled glyph. On the site they do one special job: the sunglasses control in the hero.
- No emoji as interface icons and no icon in the nav without a text label (slide 44).
- The icon files themselves were not supplied. They need exporting from Figma before Phase 3.

### 2.7 Motion

From brand book slide 51.

| Name | Time | Curve | Use on the site |
| --- | --- | --- | --- |
| Micro | 120 ms | cubic-bezier(0, 0, 0.2, 1) | Hover, the sunglasses control |
| Standard | 240 ms | cubic-bezier(0.2, 0, 0, 1) | Pills, cards, nav |
| Expressive | 480 ms | cubic-bezier(0.4, 0, 0.2, 1) | Hero settle, outfit swap |
| Entrance | 600 ms | cubic-bezier(0.34, 1.56, 0.64, 1) | Stickers landing, one highlight per view |

Stagger 40 ms between siblings, at most 6 items. With reduced motion on: no autoplay, no parallax, no pop-ins, transitions set to zero (slide 83).

### 2.8 UX focus

1. The work is reachable in one scroll from any state of the hero. Nothing blocks or hijacks scrolling.
2. Text is always readable: 16 px body, AA contrast, no animation over a paragraph being read.
3. Phones get a normal, fast page. The live 3D scene is a desktop extra.
4. Every control works from the keyboard and shows a 2 px black focus ring with a 4 px offset. Touch targets are at least 44 px.
5. One clear way to get in touch, visible at all times in the nav.
6. Every number on the page can be traced to a supplied file and shows its dates.

## 3. Hero vibe chart

One line: warm, busy, familiar and a little cheeky. Three friends at one long table, each lost in their own thing, with a plate of garlic chicken tikka between them and a rooster on the loose.

### 3.1 Where the hero sits on each scale

These positions are a proposal to react to, not a measurement. Scale runs 0 (left word) to 10 (right word).

| Left | Right | The 3D scene | Backdrop and interface |
| --- | --- | --- | --- |
| Calm | Lively | 7 | |
| Cool | Warm | 9 | |
| Serious | Playful | 8 | |
| Polished | Handmade | 4 | |
| Flat | Dimensional | 8 | 1 |
| Bare | Cluttered | 8 | 0.5 |
| Quiet colour | Loud colour | 6 | |

The gap between the scene and its surroundings is the point. A dense, dimensional table sits on a bare, flat page.

### 3.2 Scene blockout

Positions are indicative and will be set in Phase 3. No avatar is designed here.

- Headline top left in Tikka Red, clear of the faces.
- One long table across the middle. Jasraaj on the left, Manan in the middle, Shantanu on the right.
- A steel plate of the dish at dead centre. It is shown and never named in words on the site.
- A zone of personal objects in front of each seat.
- The rooster laps the table on an oval path.
- Five stickers float around the top right and far left. Proposed set: coffee, F1, football, archery, music.
- The sunglasses control sits bottom left and uses the supplied shades mark.
- The pill nav sits bottom centre.
- Exits: Jasraaj runs off the left edge, Shantanu off the right edge, Manan toward the viewer and out of the bottom, and the rooster follows.

### 3.3 What each part brings

| Part | Look | Job in the mood |
| --- | --- | --- |
| Backdrop | Flat Malai Cream, no floor line | Calm. Lets the table be busy |
| Light | Soft, from above and in front, gentle contact shadows | Warm and friendly, never dramatic |
| Table | One long slab, rounded edges | Shared ground. Three people, one studio |
| Founders | Chunky, rounded, big heads, short limbs, matte, real clothes, modelled eyes | Likeable at a glance, recognisable to people who know them |
| The plate | Steel plate, dead centre | The one shared interest. Shown on the table and never named in words anywhere on the site |
| Props | Each founder's interests from the brief, readable at thumbnail size | Personality without a word of copy |
| Rooster | The mascot in 3D, shades always on, three brand colours only | Mischief. The thing that will not sit still |
| Stickers | Five, floating, tilted, hard shadow | An invitation to play |
| Hero line | Unbounded Black, Tikka Red, top left | The loud voice in a soft room |

### 3.4 Props at each seat

Copied from the interests list in the brief, plus the three computers Jasraaj named on 10 Dec 2026. Nothing else added. Which few items make the launch scene is a Phase 3 choice within the 5 MB limit.

- Jasraaj, left: two beagle brothers, politics, indie band posters, F1 in red, an AI assistant on his MacBook, books.
- Manan, middle: a Windows PC, coffee, a white football kit and football, F1, cricket in a blue jersey, golden retriever, paintbrushes and art, camera, a cute monkey.
- Shantanu, right: a black Windows laptop, archery, coffee, headphones and music, highland cow and sheep, duck, cars, road trips.
- All: the plate in the middle of the table.

Real brand marks (clubs, car makers, bands, software, computer makers) appear only with Jasraaj's written confirmation. Otherwise the props are unbranded. The three computers are recognisable by shape and colour and carry no maker logo until that confirmation arrives.

### 3.5 States, in order

1. Poster. A finished still of the scene paints first, so the page is never empty.
2. Settle. The live scene fades in over the poster and props land with a small overshoot.
3. Idle. Each founder loops a seated activity. The rooster laps the room. Now and then it stops at the plate.
4. Sticker. A click re-dresses all three and swaps matching props. The sunglasses control works on top of any outfit.
5. Exit. On the first scroll each founder stands and runs off the nearest edge. The rooster follows. One short clip, as on reference B.
6. Work. The table scrolls away and the first project arrives. Scrolling back to the top seats everyone again.

## 4. Site map

One long home page for version 1, plus the routes that already exist and must keep working.

```
/  Home
   Hero            table scene, stickers, sunglasses control, scroll exit
   #brands         Hotel Tushar Elegant group: Pepper Pods, Pepper Mint, Brew Pods
                   Ekaya Decors          waiting: needs a yes and files
   #social         OMNIYAT, April 2025 to April 2026. Figures in hand, post images missing
                   Quratr                waiting: in the deck, not in the brief
   #film           Music video production credits. Gully Labs x Royal Enfield
   #events         German Embassy Christmas Carnival. No files yet
                   Live events           waiting: in the deck, not in the brief
   #about          The three founders. Roles from brand book slide 88
   #contact        hello@studiogct.com, one button. Footer with credits

/legacy            The current 3D chicken site, moved here
/avantus           Instagram grid preview. Stays live at its address
/pdf               PDF Toolkit. Stays live at its address

Avantus and AHS inside the portfolio: waiting, need a yes before they appear as work
```

- Nav pill: roundel (back to top), Work, About, Contact. Four items, all with text labels.
- Pop-ins live in the gaps between project blocks, never over text.
- No case study sub-pages, journal, services menu or pricing in version 1. The brand book's own website sketch (slide 68) lists Menu and Journal. They are parked as later options.
- Content lives in local typed data files, one per project, so more work can be added without touching layout code.

## 5. Kano table

| Group | Feature | How we will know it is done | Phase |
| --- | --- | --- | --- |
| Must-have | Fast first paint on phones | Largest Contentful Paint under 2.5 s on 4G on the mobile page, measured. Desktop is kept reasonably light | 5 |
| Must-have | A phone page that feels normal | No live 3D, pixel ratio capped at 1.5, no dropped scrolls on a real phone | 5 |
| Must-have | Readable project blocks | Tags, name, context, approach and media for every approved project | 4 |
| Must-have | Only verified results | Every figure matches a row in CONTENT_AUDIT.md and shows its dates | 4 |
| Must-have | A clear way to get in touch | Contact pill visible at every scroll position | 3 |
| Must-have | Keyboard and reduced motion support | Every control reachable by Tab with a visible ring. With reduced motion on, no pop-ins and no autoplay | 3 to 5 |
| Must-have | Weak graphics fallback on desktop | Weak machines get the pre-rendered hero | 5 |
| Must-have | Old addresses keep working | /avantus and /pdf load as before. The current site loads at /legacy | 3 |
| Must-have | On brand | Brand book colours and typefaces only. No em dashes in copy | All |
| Performance | Hero smoothness | Frame rate on a mid-range laptop, target 60. Needs Jasraaj's Mac | 3 |
| Performance | Hero weight | Total 3D payload, target under 5 MB | 3 |
| Performance | Avatar likeness | Each founder recognisable by hair, build and usual clothes | 2A, 2B |
| Performance | Media per project | Count and quality of real photos and clips in each strip | 4 |
| Performance | Strip feel | Drag and swipe follow the finger with no jumps | 4 |
| Performance | Number of verified results | Projects with at least one dated figure | 4 |
| Delighter | Sticker outfit swaps | Five stickers at launch (proposed: coffee, F1, football, archery, music), more through data | 3 |
| Delighter | Sunglasses control | One control, the shades mark, works with any outfit | 3 |
| Delighter | Run-off exit | Three founders and the rooster leave on the first scroll | 3 |
| Delighter | Pop-ins between projects | Peek, push, hold and chase, each under 1.5 s | 4 |
| Delighter, new idea | Rooster visits the plate | A timed idle beat, like the second panda's walk-in on reference B | 3 |
| Delighter, new idea | Rooster watches the pointer | Head turns toward the mouse, as the panda head does on reference B | 3 |
| Delighter, new idea | A clock on the table set to Delhi time | Shows the real time in Delhi, as the desk clock on reference B shows the real time | 3 |
| Delighter, new idea | Tags that tumble in | One section where tag pills drop and settle at angles | 4 |
| Leave out | Scroll hijacking | The page never holds the wheel for more than a short pop-in | |
| Leave out | A loading show | No blocky build-up as on reference B. The poster is the loader | |
| Leave out | Sound that starts by itself | No audio in version 1 | |
| Leave out | Pricing | Stays in the deck | |
| Leave out | A CMS or journal | Local data files in version 1 | |

The four rows marked "new idea" come from this study, not from the brief. They are cheap to drop.

## 6. Decisions

Nine places where the supplied material pulled in two directions. Jasraaj answered all nine on 10 Dec 2026. Number 7 carries a proposed set for Jasraaj to correct.

| # | Question | What the files say | Decided, 10 Dec 2026 |
| --- | --- | --- | --- |
| 1 | Which tagline leads the hero? | Brief: "The masala your brand needs." Deck cover: "Masala your brand needs." Brand book and deck last slide: "Your CMO, on hand." | The hero uses "The masala your brand needs." The line "Your CMO, on hand." goes in About and the footer |
| 2 | May the site spell out the full name behind GCT? | Brand book slides 5, 16 and 57 say never expand GCT outside legal documents | Never. The words are not written out anywhere on the site, including as a label for the dish. The plate stays in the scene, shown and not named |
| 3 | Does the 3D rooster ever lose its shades? | Brand book slide 16: do not remove the shades | No. The rooster always has its sunglasses on. The control changes the founders only |
| 4 | Is Space Grotesk allowed for tags? | Brand book makes it the label face. The brief bans mono and code faces. It is not mono, but it is drawn from one | Yes, for tags, dates and units only. Jasraaj later said the typefaces may change if another fits better. No change is proposed, see below |
| 5 | Cream page or black page for the work? | Reference A is all black. Brand book default is cream, with black for night and film | Cream throughout. Black for the Film section only |
| 6 | Five floating stickers against "one sticker per tile"? | Brand book slides 38 and 41 limit stickers to one per tile | The hero is a stated exception. One sticker per block everywhere else |
| 7 | Which five stickers launch? | The brief says Jasraaj chooses | Coffee and F1 are in, and the five must cover all three founders. Proposed set, to correct if wrong: coffee, F1, football, archery, music. Each founder is in at least two |
| 8 | Which domain and email? | Brief: studiogct.com. Brand book: studiogct.in. Deck: a .com address | studiogct.com and hello@studiogct.com |
| 9 | Load speed target? | Brief: under 2.5 s on 4G. Brand book slide 68: under 1 s, images under 200 KB | The load target matters for the mobile site only: under 2.5 s on 4G there. Everything is kept reasonably light so no page is heavy to load. The 1 s figure is not used |

Also decided on 10 Dec 2026:
- In the hero Jasraaj has a MacBook, Manan a Windows PC and Shantanu a black Windows laptop.
- Side and back views of each avatar, and any sunglasses with no photo to copy, are designed from the existing photos.
- The open eyewear question from the brief is answered. The answer is kept in the private project notes because this repo is public.

Sticker set, why these five: coffee and F1 each appear in two founders' lists in the brief. Football is the brief's own example of an outfit swap. Archery and music add interests from the remaining lists, and music also covers the indie band posters. Every one of the five can dress all three avatars: aprons, race suits, football kit, archery gear, band tees and headphones. This is a proposal. Jasraaj's words were "use stickers for all founders", which is read here as "the five should cover all three founders".

Typefaces: Jasraaj said the site need not stick to the current fonts and the best fit may be used. The choice is to keep all three brand book faces. Unbounded is wide, rounded and heavy, which suits the chunky rounded avatars and the wordmark. Instrument Sans reads cleanly at 16 px, and Space Grotesk stays limited to tags, dates and units. All three rendered correctly on the direction board at 1440 px and 390 px wide. No other typeface was tested, so this is a judgement and not a comparison. The bans on Inter, mono, slab and small labels above headlines still stand.

Added on 10 Dec 2026, after Phase 1 was approved: hero stickers are icon stickers. Each one is a small picture of the interest (a football, a coffee cup), not a pill with the word written on it. This replaces the word pills described for the hero in sections 2 and 5. The outline, hard shadow and tilt stay.

How decision 2 is applied, as a working reading to confirm: the rule covers visible copy, labels, alt text, page titles and metadata on the new site. The existing site that moves to /legacy spells the name out in its title, metadata and copy. Whether the rule also covers /legacy is logged in `GAPS.md`.

## 7. Library versions checked

Checked with `npm view` on 10 Dec 2026. To be checked again at the start of Phase 3.

| Package | Version |
| --- | --- |
| next | 16.5.1 |
| react | 19.3.1 |
| three | 0.187.0 |
| @react-three/fiber | 9.8.2 |
| @react-three/drei | 10.7.9 |
| gsap | 3.15.1 |
| lenis | 1.3.30 |
| tailwindcss | 4.3.5 |
| @gltf-transform/cli | 4.5.1 |
| meshoptimizer | 1.3.0 |
| detect-gpu | 5.0.70 |

Nothing was installed. The current repo is a Vite and Three.js project whose own `CLAUDE.md` forbids React and Next.js. That conflict is logged in `GAPS.md` and must be settled before Phase 3.
