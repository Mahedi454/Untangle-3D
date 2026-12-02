/**
 * Headless export: builds every registered model, exports GLB with the official GLTFExporter and writes the files
 * (plus one ZIP of all of them) to assets/kingdom/models/.   npm run export
 */
import '../src/export/node-shims.js';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import JSZip from 'jszip';
import { groupToGlb, measure } from '../src/export/glb.js';
import { allEntries, buildModel } from '../src/models/registry.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const outDir = path.join(root, 'assets', 'kingdom', 'models');
fs.mkdirSync(outDir, { recursive: true });

const zip = new JSZip();
const rows = [];
for (const { id, level, file } of allEntries()) {
  const { group } = buildModel(id, level);
  const stats = measure(group);
  const glb = await groupToGlb(group);
  fs.writeFileSync(path.join(outDir, file), Buffer.from(glb));
  zip.file(file, glb);
  rows.push({ file, bytes: glb.byteLength, ...stats });
  console.log(`exported ${file}  ${glb.byteLength} bytes  ${stats.vertices} vertices  ${stats.triangles} triangles`);
}
const zipData = await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
fs.writeFileSync(path.join(outDir, 'kingdom_all_models.zip'), zipData);
console.log(`zip: kingdom_all_models.zip  ${zipData.length} bytes (${rows.length} models)`);
