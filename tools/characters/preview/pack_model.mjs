// Wraps a GLB as a script the check page can import.
// Usage: node pack_model.mjs <in.glb> <out.js>
import fs from 'node:fs';
const [input, output] = process.argv.slice(2);
fs.writeFileSync(output, `export default "${fs.readFileSync(input).toString('base64')}";\n`);
