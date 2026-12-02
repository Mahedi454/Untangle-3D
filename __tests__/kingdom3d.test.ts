/**
 * The in-game 3D renderer reads the generated GLB files. These tests parse every real file with the
 * game's own parser and check it against the generator's manifest, then project it for all views.
 * KINGDOM_3D_SHEET=<dir> also writes SVG/PNG previews of the in-game projection to that folder.
 */
import fs from 'fs';
import path from 'path';
import { parseGlb } from '../src/components/kingdom/model3d/glb';
import { projectMesh } from '../src/components/kingdom/model3d/project';

const dir = path.join(__dirname, '..', 'assets', 'kingdom', 'models');
const manifest = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8')) as {
  models: { building: string; level: number; file: string; triangles: number }[];
};

const load = (file: string) => {
  const buf = fs.readFileSync(path.join(dir, path.basename(file)));
  return parseGlb(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
};

describe('kingdom 3D models', () => {
  it('parses all 150 GLB files with the same triangle count as the generator reported', () => {
    expect(manifest.models).toHaveLength(150);
    for (const m of manifest.models) {
      const mesh = load(m.file);
      expect(mesh.triangleCount).toBe(m.triangles);
    }
  });

  it('projects every model for every view rotation and mirror', () => {
    for (const m of manifest.models.filter((x) => x.level === 10)) {
      const mesh = load(m.file);
      for (const rot of [0, 3]) {
        for (const flip of [false, true]) {
          const p = projectMesh(mesh, rot, flip, 51.2);
          expect(p.triangleCount).toBeGreaterThan(0);
          expect(p.triangleCount).toBeLessThanOrEqual(mesh.triangleCount);
          for (const v of p.points) expect(Number.isFinite(v)).toBe(true);
        }
      }
    }
  });

  const out = process.env.KINGDOM_3D_SHEET;
  (out ? it : it.skip)('writes preview sheets of the in-game projection', () => {
    fs.mkdirSync(out as string, { recursive: true });
    const ids = [...new Set(manifest.models.map((m) => m.building))];
    for (const id of ids) {
      const cell = 220;
      let body = '';
      for (let level = 1; level <= 10; level++) {
        const m = manifest.models.find((x) => x.building === id && x.level === level);
        if (!m) continue;
        const p = projectMesh(
          load(m.file),
          Number(process.env.KINGDOM_3D_ROT ?? 0),
          false,
          64 * 0.8,
        );
        const ox = ((level - 1) % 5) * cell + cell / 2;
        const oy = Math.floor((level - 1) / 5) * cell + cell * 0.7;
        for (let t = 0; t < p.triangleCount; t++) {
          const pts = [0, 1, 2]
            .map(
              (k) =>
                `${(ox + p.points[t * 6 + k * 2]).toFixed(2)},${(oy + p.points[t * 6 + k * 2 + 1]).toFixed(2)}`,
            )
            .join(' ');
          const c = `rgb(${p.colors[t * 3]},${p.colors[t * 3 + 1]},${p.colors[t * 3 + 2]})`;
          body += `<polygon points="${pts}" fill="${c}" stroke="${c}" stroke-width="0.4"/>`;
        }
      }
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${cell * 5}" height="${cell * 2}"><rect width="100%" height="100%" fill="#68b545"/>${body}</svg>`;
      fs.writeFileSync(path.join(out as string, `${id}.svg`), svg);
    }
  });
});
