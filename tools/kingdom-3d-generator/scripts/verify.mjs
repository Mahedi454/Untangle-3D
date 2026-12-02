/**
 * Verifies the exported GLB files from disk: header, length, then loads every file back with the official
 * GLTFLoader and counts what is really inside. Writes assets/kingdom/models/verification.json.   npm run verify
 */
import '../src/export/node-shims.js';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { allEntries } from '../src/models/registry.js';

// building ids that were checked by eye on their contact sheet, e.g. VISUAL_VERIFIED=town_hall,windmill
const visual = new Set((process.env.VISUAL_VERIFIED ?? '').split(',').filter(Boolean));

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const dir = path.join(root, 'assets', 'kingdom', 'models');
const report = [];
let failed = 0;

for (const { id, level, file } of allEntries()) {
  const full = path.join(dir, file);
  const entry = { building: id, level, file, ok: false, problems: [] };
  report.push(entry);
  if (!fs.existsSync(full)) {
    entry.problems.push('file missing');
    failed++;
    continue;
  }
  const buf = fs.readFileSync(full);
  entry.bytes = buf.length;
  const magic = buf.toString('ascii', 0, 4);
  const version = buf.readUInt32LE(4);
  const declared = buf.readUInt32LE(8);
  if (magic !== 'glTF') entry.problems.push(`bad magic "${magic}"`);
  if (version !== 2) entry.problems.push(`glTF version ${version}`);
  if (declared !== buf.length) entry.problems.push(`length ${declared} != file ${buf.length}`);

  try {
    const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
    const gltf = await new GLTFLoader().parseAsync(ab, '');
    let meshes = 0;
    let vertices = 0;
    let triangles = 0;
    const materials = new Set();
    const names = [];
    gltf.scene.traverse((o) => {
      names.push(o.name);
      if (!o.isMesh) return;
      meshes++;
      const pos = o.geometry.getAttribute('position');
      vertices += pos.count;
      triangles += o.geometry.index ? o.geometry.index.count / 3 : pos.count / 3;
      materials.add(o.material);
    });
    const box = new THREE.Box3().setFromObject(gltf.scene);
    const size = box.getSize(new THREE.Vector3());
    entry.meshes = meshes;
    entry.materials = materials.size;
    entry.vertices = vertices;
    entry.triangles = triangles;
    entry.size = { x: +size.x.toFixed(3), y: +size.y.toFixed(3), z: +size.z.toFixed(3) };
    entry.hierarchy = names.filter(Boolean);
    entry.materialNames = [...materials].map((m) => m.name);
    entry.colors = [...materials].map((m) => `#${m.color.getHexString()}`);
    if (meshes === 0) entry.problems.push('no meshes');
    if (materials.size === 0) entry.problems.push('no materials');
    if (vertices === 0 || triangles === 0) entry.problems.push('empty geometry');
    if (size.x < 0.3 || size.z < 0.3 || size.y < 0.1) entry.problems.push('model has an implausible size');
  } catch (err) {
    entry.problems.push(`GLTFLoader failed: ${err.message}`);
  }
  entry.ok = entry.problems.length === 0;
  if (!entry.ok) failed++;
}

const manifest = {
  total: report.length,
  loadedBackOk: report.filter((r) => r.ok).length,
  models: report.map((r) => ({
    building: r.building,
    level: r.level,
    file: `assets/kingdom/models/${r.file}`,
    reference: `assets/kingdom/references/${r.file.replace('.glb', '.png')}`,
    bytes: r.bytes,
    meshes: r.meshes,
    materials: r.materials,
    vertices: r.vertices,
    triangles: r.triangles,
    sizeTiles: r.size,
    glbVerified: r.ok,
    visuallyVerified: r.ok && visual.has(r.building),
  })),
};
fs.writeFileSync(path.join(dir, 'manifest.json'), JSON.stringify(manifest, null, 2));
fs.writeFileSync(path.join(dir, 'verification.json'), JSON.stringify({ allPassed: failed === 0, models: report }, null, 2));
for (const r of report) {
  console.log(
    `${r.ok ? 'PASS' : 'FAIL'}  ${r.file}  ${r.bytes ?? '-'} bytes  meshes ${r.meshes ?? '-'}  materials ${r.materials ?? '-'}  vertices ${r.vertices ?? '-'}  triangles ${r.triangles ?? '-'}  ${r.problems.join('; ')}`,
  );
}
console.log(failed === 0 ? 'ALL MODELS PASSED' : `${failed} MODEL(S) FAILED`);
process.exit(failed === 0 ? 0 : 1);
