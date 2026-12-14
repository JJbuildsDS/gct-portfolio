// Shrinks a character GLB for the web: removes unused data, thins animation
// keys, quantises attributes and packs everything with meshopt.
// Usage: node compress.mjs <in.glb> <out.glb> [--texture-size 1024] [--no-meshopt]
// --no-meshopt keeps the file readable without the meshopt WASM decoder.
import fs from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, prune, resample, weld, quantize, reorder, meshopt, textureCompress } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';

const args = process.argv.slice(2);
const sizeFlag = args.indexOf('--texture-size');
const textureSize = sizeFlag >= 0 ? Number(args.splice(sizeFlag, 2)[1]) : 1024;
const noMeshopt = args.includes('--no-meshopt');
if (noMeshopt) args.splice(args.indexOf('--no-meshopt'), 1);
const [input, output] = args;

await MeshoptEncoder.ready;
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  'meshopt.encoder': MeshoptEncoder,
  'meshopt.decoder': MeshoptDecoder,
});
const doc = await io.read(input);
const steps = [dedup(), prune(), weld(), resample({ tolerance: 1e-4 })];
if (doc.getRoot().listTextures().length) {
  // WebP keeps this script free of native tools. KTX2 needs the `ktx` binary
  // and is the better choice once textures are final (see README).
  const sharp = (await import('sharp')).default;
  steps.push(textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [textureSize, textureSize], quality: 82 }));
}
steps.push(reorder({ encoder: MeshoptEncoder }), quantize({ quantizeWeight: 8 }));
if (!noMeshopt) steps.push(meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
await doc.transform(...steps);
await io.write(output, doc);
const before = fs.statSync(input).size, after = fs.statSync(output).size;
console.log(`${input}: ${(before / 1024).toFixed(1)} KB -> ${output}: ${(after / 1024).toFixed(1)} KB`);
