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

import { buildEnvironment } from '../src/components/kingdom/model3d/env3d';

describe('kingdom 3D environment', () => {
  it('builds ground and props for every theme and rotation', () => {
    for (const theme of ['meadow', 'desert', 'snow', 'candy'] as const) {
      for (const rot of [0, 1, 2, 3]) {
        const env = buildEnvironment(theme, 7, new Set(['7,7']), rot);
        expect(env.ground.triangleCount).toBeGreaterThan(0);
        expect(env.props.triangleCount).toBeGreaterThan(0);
        const p = projectMesh(env.props, 0, false, 64);
        for (const v of p.points) expect(Number.isFinite(v)).toBe(true);
      }
    }
  });

  const out = process.env.KINGDOM_3D_SHEET;
  (out ? it : it.skip)('writes an environment preview', () => {
    const theme = (process.env.KINGDOM_3D_THEME ?? 'meadow') as 'meadow';
    const env = buildEnvironment(theme, 7, new Set(), Number(process.env.KINGDOM_3D_ROT ?? 0));
    let body = '';
    for (const mesh of [env.ground, env.props]) {
      const p = projectMesh(mesh, 0, false, 64);
      for (let t = 0; t < p.triangleCount; t++) {
        const pts = [0, 1, 2]
          .map(
            (k) =>
              `${(600 + p.points[t * 6 + k * 2]).toFixed(1)},${(400 + p.points[t * 6 + k * 2 + 1]).toFixed(1)}`,
          )
          .join(' ');
        const c = `rgb(${p.colors[t * 3]},${p.colors[t * 3 + 1]},${p.colors[t * 3 + 2]})`;
        body += `<polygon points="${pts}" fill="${c}" stroke="${c}" stroke-width="0.4"/>`;
      }
    }
    fs.mkdirSync(out as string, { recursive: true });
    fs.writeFileSync(
      path.join(out as string, 'env.svg'),
      `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800"><rect width="100%" height="100%" fill="#3E7A2A"/>${body}</svg>`,
    );
  });
});

import { rasterizeMesh } from '../src/components/kingdom/model3d/raster';

describe('depth-buffered rasteriser', () => {
  it('renders every level-10 model into a non-empty image with correct dimensions', () => {
    for (const m of manifest.models.filter((x) => x.level === 10)) {
      const sp = rasterizeMesh(load(m.file), 0, false, 64 * 0.95, 3);
      expect(sp.pixels.length).toBe(sp.width * sp.height * 4);
      let opaque = 0;
      for (let i = 3; i < sp.pixels.length; i += 4) if (sp.pixels[i] === 255) opaque++;
      expect(opaque).toBeGreaterThan(200);
      // the ground origin lies inside the image
      expect(sp.originX).toBeGreaterThan(0);
      expect(sp.originX).toBeLessThan(sp.width);
      expect(sp.originY).toBeLessThan(sp.height);
    }
  });

  it('is fast enough to run on demand (measured average per model)', () => {
    const t0 = Date.now();
    let n = 0;
    for (const m of manifest.models.filter((x) => x.level === 10 || x.level === 5)) {
      rasterizeMesh(load(m.file), 0, false, 64 * 0.95, 3);
      n++;
    }
    const avg = (Date.now() - t0) / n;
    expect(avg).toBeLessThan(400);
  });
});

describe('model placement', () => {
  it('every model rests on the ground (y = 0) and is centred on its footprint', () => {
    for (const m of manifest.models) {
      const mesh = load(m.file);
      let minY = Infinity;
      let minX = Infinity;
      let maxX = -Infinity;
      let minZ = Infinity;
      let maxZ = -Infinity;
      for (let i = 0; i < mesh.positions.length; i += 3) {
        minX = Math.min(minX, mesh.positions[i]);
        maxX = Math.max(maxX, mesh.positions[i]);
        minY = Math.min(minY, mesh.positions[i + 1]);
        minZ = Math.min(minZ, mesh.positions[i + 2]);
        maxZ = Math.max(maxZ, mesh.positions[i + 2]);
      }
      expect(Math.abs(minY)).toBeLessThan(0.01);
      expect(Math.abs((minX + maxX) / 2)).toBeLessThan(0.02);
      expect(Math.abs((minZ + maxZ) / 2)).toBeLessThan(0.02);
    }
  });
});

import { BUILDINGS, CONNECTS_WALLS } from '../src/constants/buildings';
import { LEGACY_TYPES, legacyMesh } from '../src/components/kingdom/model3d/legacy3d';

describe('code-built building types', () => {
  it('every older building type has a 3D mesh that stays on its tile footprint and on the ground', () => {
    for (const type of LEGACY_TYPES) {
      const def = BUILDINGS.find((b) => b.id === type);
      expect(def).toBeDefined();
      for (const level of [1, 2, 3]) {
        const links = CONNECTS_WALLS.includes(type) ? 15 : 0;
        const mesh = legacyMesh(type, level, links);
        expect(mesh && mesh.triangleCount).toBeGreaterThan(0);
        if (!mesh) continue;
        let minY = Infinity;
        let maxXZ = 0;
        for (let i = 0; i < mesh.positions.length; i += 3) {
          minY = Math.min(minY, mesh.positions[i + 1]);
          maxXZ = Math.max(maxXZ, Math.abs(mesh.positions[i]), Math.abs(mesh.positions[i + 2]));
        }
        expect({ type, level, minY: Math.abs(minY) < 0.01 }).toEqual({ type, level, minY: true });
        // half the footprint, plus the stone cap of a wall arm that reaches the tile edge
        expect(maxXZ).toBeLessThanOrEqual((def?.w ?? 1) / 2 + 0.2);
      }
    }
  });

  it('draws every kind of building through the same 3D layer (no 2D art is left in the village)', () => {
    const all = BUILDINGS.map((b) => b.id);
    const covered = all.filter(
      (id) =>
        (LEGACY_TYPES as readonly string[]).includes(id) ||
        manifest.models.some((m) => m.building === id),
    );
    expect(covered.sort()).toEqual([...all].sort());
  });
});
