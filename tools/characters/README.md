# Character build tools

Scripts that build the Studio GCT characters as rigged, animated GLB files, check them in a headless browser and shrink them for the web. Written in Phase 2B.

Nothing here is used by the site at run time. The site only loads the finished `.glb` files.

## What is here

| File | What it does |
| --- | --- |
| `sdf.py` | Soft shapes as smooth unions of simple solids, turned into a mesh with marching cubes |
| `sculpt.py` | Founder mesh pieces: solids from soft shapes with even triangles and exact normals, thin strands, flat discs laid on a surface, raised panels, and the step that joins pieces into one skinned object |
| `rig.py` | Blender helpers: materials, mesh clean-up, armature, skin weights, keyframes, GLB export |
| `props.py`, `eyewear.py` | Glasses and sunglasses as separate meshes that the site shows or hides |
| `build_rooster.py` | The rooster, modelled by hand from the approved sheet. Clips: Idle, Run, Peek, Wave, Karate_Chop, Karate_Kick, Karate_Punch, Karate_Bow |
| `founder_base.py` | The shared founder body: head, face, hands, hoodie or jacket, trousers, shoes, skin weights and a Mixamo-named skeleton. Every size and colour comes from a settings table |
| `founder_styles.py` | The three founders as settings: build, hair, beard, clothes, colours and eyewear |
| `build_founder.py` | Builds one founder with its eyewear and seven clips and writes a GLB |
| `founder_anims.py` | Founder clips as readable poses: Sit_Idle, Sit_Work, Stand_Up, Run, Peek, Wave, Idle |
| `anim_tools.py` | Smooth clips: a monotone spline through key poses, keyed on every frame, with a per-bone lag so each bone trails its parent |
| `sheet_paint.py` | Colours a founder from its concept sheet: projects the front, side and back views onto the mesh as vertex colours, paints out the sheet's own eyes and glasses first, and keeps each node to its own colours |
| `build_founder_free.py` | The old entry point. It now calls `build_founder.py` |
| `preview/` | The interactive check page: pick a character and a clip, turn it, read the frame rate. Bundle `main.js` with esbuild and pack each GLB with `pack_model.mjs` |
| `compress.mjs` | glTF-Transform pass: prune, resample, quantise, meshopt, WebP textures |
| `viewer/` | A plain three.js page and a Playwright script that screenshots a GLB from set angles and clip frames |

## Running it

Blender is used as a Python module, so no desktop app is needed.

```bash
python3 -m venv venv
./venv/bin/pip install bpy numpy scikit-image pillow        # bpy 5.3.1 was used
./venv/bin/python tools/characters/build_rooster.py out/rooster.raw.glb
node tools/characters/compress.mjs out/rooster.raw.glb out/rooster.glb
node tools/characters/viewer/shoot.mjs out/rooster.glb out/rooster --bg "#C40042"

./venv/bin/python tools/characters/build_founder.py founder1 out/founder1.raw.glb   # founder1, founder2 or founder3
node tools/characters/compress.mjs out/founder1.raw.glb out/founder1.glb
```

`build_founder.py` also takes `--sheets <folder>/<name>` to paint the founder from sheet crops named `<name>-front.png`, `<name>-side.png` and `<name>-back.png` (1296 px squares). The crops are private and are not in this repo. Without `--sheets` the founder is built in flat colours. It also takes `--only Skin,Face,Hair` to build some parts and `--no-clips` to skip the animation, which is quicker while shaping. `compress.mjs --no-meshopt` writes a file that loads without the meshopt decoder; the check page uses those.

### From scratch (round 3)

`sheet_founder.py` builds a founder from the sheet itself rather than from hand-placed shapes:

```bash
./venv/bin/python tools/characters/sheet_founder.py founder1 <inputs>/<name> out/founder1.raw.glb   # about 45 s, 2.3 GB memory
node tools/characters/compress.mjs out/founder1.raw.glb out/founder1.glb --texture-size 2048
```

- `sheet_shape.py` reads the outlines. Each height of the figure is a set of rounded cross-sections: width from the front view, depth from the side view. The head is two layers (hair and face) read from hair-coloured and skin-coloured pixels, plus ears, nose and neck. The stack becomes a volume that is blurred and meshed (marching cubes). `Shape.arm_share` says how much a point belongs to an arm, from the same cross-sections, and drives the skin weights.
- `sheet_texture.py` paints a 2048 px texture: every texel finds its 3D point and takes a weighted colour from the front, back and side views, checked against depth maps so hidden views do not count. Texels no view sees take the colour of the nearest seen points of the same part. Clothes refuse colours that belong to another part, and nothing takes the backdrop colour.
- `sheet_founder.py` labels faces into parts (skin, hair, top, bottom, shoes), places the joints from the sheet, weights the whole surface at once and smooths the weights, adds the eyes and the rooster's shades, and adds the seven clips.
- Traps: just above the crotch the legs are still two separate runs, and one of them would count as an arm; `arm_share` only takes runs out past the torso. The sleeve on founder 1 is pushed up, so the cuff is not the wrist: the wrist is the narrowest point of the bare forearm.

### Blender skills plugin route (round 4)

`plugin_route/founder1.py` builds founder 1 using only the workflows of the `blender-skills` plugin, run as Blender Python (`bpy`) because no Blender MCP or Blender window is reachable from the cloud container:

```bash
./venv/bin/python tools/characters/plugin_route/founder1.py out/founder1.raw.glb [--no-clips] [--blend out/founder1.blend]   # about 2 to 3 min
node tools/characters/compress.mjs out/founder1.raw.glb out/founder1.glb
./venv/bin/python tools/characters/plugin_route/validate.py out/founder1.blend   # plugin validation checklist numbers
```

- Order follows the plugin: blockout from primitives (character-artist), voxel remesh to fuse (sculpting), QuadriFlow and shrinkwrap (retopology; voxel quad remesh when QuadriFlow refuses), solid hair mass plus curl clumps (hair-groom, stylised), smart UV per mesh (uv-workflow), flat `MAT_` palette materials with painted stubble (materials, stylized-style), humanoid rig with auto weights, smooth, limit 4, normalise (rigging), Bezier key poses pushed to NLA (animation, `founder1_clips.py`), GLB +Y up (export-pipeline).
- Names follow the plugin: meshes `SM_Char_Founder1_*`, materials `MAT_*`, collections `COL_Founder1_*`, armature `ARM_Founder1`, clips `AN_Founder1_<Clip>`. Bones use the plugin's humanoid names, not the Mixamo-style names of rounds 1 to 3.
- Poses in `founder1_clips.py` are degrees about the armature axes, carried by the parent bone, plus an optional `twist` about the bone's own length.
- Traps: QuadriFlow needs doubles merged and normals recalculated first, and can still refuse a clean mesh; booleans go before the voxel fuse, not after; scale a thin part about its own centre, not the world origin. Blender's renderers need a display library the container lacks, so checks render through `viewer/shoot.mjs` (cells take `ortho` height and `target` for a sheet-matched orthographic camera).

### Code route (round 5)

`code_route/` sculpts founder 1 in code and finishes him in Blender. Every form is a signed distance field (smooth unions of ellipsoids, cones and tori in numpy), so cheeks, nose, lips, ears and the neck melt into one surface with no seams or gaps. Landmarks are measured off the approved sheet. Blender's Cycles renderer runs on the CPU in the cloud container, so the comparison pictures are real soft-light renders, not the web viewer.

```bash
HAIR_CACHE=out/hair.npz ./venv/bin/python tools/characters/code_route/head_preview.py out/head    # head, eyes, lids, brows, hair; renders front, side, face. About 5 min the first time, then the hair is cached
HEAD_BLEND=out/head.blend ./venv/bin/python tools/characters/code_route/body_preview.py out/body   # adds the clothes and hands; renders front, side, back
./venv/bin/python tools/characters/code_route/build_founder1.py out/body.blend out/founder1.raw.glb [--blend out/founder1.blend]
node tools/characters/compress.mjs out/founder1.raw.glb out/founder1.glb
```

- `head_sdf.py`: skull, face, cheeks, nose, lips and smile line, eye sockets, ears (bowl, antihelix, tragus, lobe) blended into the head, eyelid shells, lash line, brows laid on the forehead, the hair mass cut along a measured hairline.
- `hair_sdf.py`: a few hundred spiral curl locks rooted on the hair mass, lying along the head, fused to it and to each other into one mesh.
- `head_tex.py`: the skin texture, painted from 3D positions on the head: stubble along the jaw and over the lip, lips, cheek colour.
- `body_sdf.py`: hoodie with hood, kangaroo pocket, ribbed hem and pushed-up sleeve rolls, drawstrings, straight trousers with a break over the shoe, sneakers with soles and laces, hands.
- `build_founder1.py`: cuts each mesh to a web budget (about 110k triangles in all), names meshes `SM_Char_Founder1_*`, adds the rooster-style sunglasses, builds the plugin humanoid rig plus `L_eye`, `R_eye`, `L_lid_up`, `R_lid_up`, weights the meshes (head by height, sleeves and trousers by distance to the bones, hands by bone heat), keys the seven clips from `plugin_route/founder1_clips.py`, then keys eye moves and blinks into every clip.
- Eyes: each eyeball turns on its own bone. In every clip the eyes make short eased glances (3 to 4 frames) with holds in between, and blink (closed in 3 frames, open in 5). The upper lid is a full cap over the ball that swings shut about the eye centre, and it follows the eyes down a little when they look down.
- Traps: remove a UV sphere's default UV map before adding a planar one, or the iris lands on the wrong map; marching cubes on the full hair takes minutes, so keep `HAIR_CACHE`; heat weights let the arm bones pull the chest of a fused hoodie, so the hoodie is weighted by distance instead.

The Node scripts need `three`, `@gltf-transform/core`, `@gltf-transform/extensions`, `@gltf-transform/functions`, `meshoptimizer`, `sharp` and `playwright`. The first six are already in this repo's `package.json` or come with it.

## Conventions the site code can rely on

- Units are metres. Characters face +Z in the GLB and stand on Y = 0, feet on the origin.
- Founders are 1.30 m to the top of the hair and the rooster 0.5 m, so they sit in one scene without rescaling.
- Every clip plays in place. The scene moves the character along its path.
- In the seated clips the feet stay on the origin and the hips sit 0.19 m behind it and 0.19 m lower. `Stand_Up` ends exactly where `Idle` and `Run` begin.
- `Peek` leans to the character's own left. Turn the character to peek from the other side.
- Each founder is a set of skinned nodes on one skeleton: `<Character>_Skin`, `_Face`, `_Hair`, `_Top`, `_Bottom`, `_Shoes` and `_Sunglasses`. Founder 3 also has `_Inner` and `_Glasses`. An outfit swap hides or replaces `_Top`, `_Bottom` and `_Shoes` and leaves the rest.
- Eyewear is a node named `<Character>_Sunglasses` or `<Character>_Glasses`. Both are visible in the file, so the site must hide the sunglasses node on load. With sunglasses on, hide `_Glasses`. The rooster's sunglasses stay on.
- When built with `--sheets`, `_Skin`, `_Hair`, `_Top`, `_Bottom`, `_Inner` and `_Shoes` carry their colours per vertex (`COLOR_0`) under one material each, so changing those colours means rebuilding, not swapping a material. An outfit swap replaces the node. Compression may merge identical materials, so a node's material name can belong to another node. Read nodes by node name, not material name.
- All sunglasses use the rooster's design: flat-top black shades. When a founder is built with `--sheets`, the shades move with the eyes to the sheet's eye line.
- All three founders share bone names and clip names, so one piece of site code drives them all.
- Do not call `skeleton.pose()` on the compressed files. Compression folds a de-quantising matrix into the skin, so restore saved bone transforms instead.

## Known limits

- The check page runs on software graphics. It proves that a file loads, skins and animates. It says nothing about frame rate.
- The rooster sheet shows the three lobe comb fanned left to right in the front view and again in the side view. One solid shape cannot do both, so the model follows the front view and the logo.
- `compress.mjs` writes WebP textures. KTX2 needs the `ktx` command line tool and should replace WebP once textures are final.
- The founders are built by hand in code from the approved sheets, at Jasraaj's request, and coloured from the sheets. They are close in colour and detail but not an exact match: vertex colour softens faces, head shapes are rounder than the sheets, and hair is still built from rounded strands and lobes.
- The face has no bones. Eyes, brows and mouth do not move, so there is no blinking or talking. Hands are mitten shaped with no finger bones.
- A small crease can show on the front of a thigh in the seated clips.
- The sticker outfits are not built. Only the everyday outfit exists for each founder.
