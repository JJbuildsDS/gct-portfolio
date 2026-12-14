# Character build tools

Scripts that build the Studio GCT characters as rigged, animated GLB files, check them in a headless browser and shrink them for the web. Written in Phase 2B.

Nothing here is used by the site at run time. The site only loads the finished `.glb` files.

## What is here

| File | What it does |
| --- | --- |
| `sdf.py` | Soft shapes as smooth unions of simple solids, turned into a mesh with marching cubes |
| `rig.py` | Blender helpers: materials, mesh clean-up, armature, skin weights, keyframes, GLB export |
| `props.py`, `eyewear.py` | Glasses and sunglasses as separate meshes that the site shows or hides |
| `build_rooster.py` | The rooster, modelled by hand from the approved sheet. Clips: Idle, Run, Peek, Wave |
| `founder_base.py` | A hand-built chunky human base with a Mixamo-named skeleton |
| `founder_anims.py` | Founder clips as readable poses: Sit_Idle, Sit_Work, Stand_Up, Run, Peek, Wave, Idle |
| `build_founder_free.py` | Builds a figure from the hand-built base. Not used for the real founders. Kept as a stand-in for writing and testing clips and eyewear |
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
```

The Node scripts need `three`, `@gltf-transform/core`, `@gltf-transform/extensions`, `@gltf-transform/functions`, `meshoptimizer`, `sharp` and `playwright`. The first six are already in this repo's `package.json` or come with it.

## Conventions the site code can rely on

- Units are metres. Characters face +Z in the GLB and stand on Y = 0, feet on the origin.
- Founders are 1.25 m tall and the rooster 0.5 m, so they sit in one scene without rescaling.
- Every clip plays in place. The scene moves the character along its path.
- In the seated clips the feet stay on the origin and the hips sit 0.19 m behind it and 0.19 m lower. `Stand_Up` ends exactly where `Idle` and `Run` begin.
- `Peek` leans to the character's own left. Turn the character to peek from the other side.
- Eyewear is a node named `<Character>_Sunglasses` or `<Character>_Glasses`. Hide the sunglasses node by default. The rooster's sunglasses stay on.
- Colours are flat materials, one mesh per material, so an outfit can change by swapping a material or adding a prop.
- Do not call `skeleton.pose()` on the compressed files. Compression folds a de-quantising matrix into the skin, so restore saved bone transforms instead.

## Known limits

- The check page runs on software graphics. It proves that a file loads, skins and animates. It says nothing about frame rate.
- The rooster sheet shows the three lobe comb fanned left to right in the front view and again in the side view. One solid shape cannot do both, so the model follows the front view and the logo.
- `compress.mjs` writes WebP textures. KTX2 needs the `ktx` command line tool and should replace WebP once textures are final.
