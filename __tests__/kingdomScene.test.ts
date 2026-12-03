/**
 * Developer tool, skipped by default: renders the kingdom screen (3D environment, buildings from the real
 * GLB files, badges, HUD outlines) to an SVG with the real camera framing, so layouts can be inspected.
 *   KINGDOM_SCENE=<dir> KINGDOM_VIEW=393x851 KINGDOM_LAND=8 KINGDOM_ZOOM=fit|<number> npx jest kingdomScene
 */
import fs from 'fs';
import path from 'path';
import { getBuilding, getTheme, type BuildingType } from '../src/constants/buildings';
import { GRID, emptyKingdom, landSize, validAnchors } from '../src/engine/kingdomEngine';
import { fitCamera, hudSafeRect, kingdomBounds, panFor } from '../src/components/kingdom/camera';
import { badgeAnchor } from '../src/components/kingdom/BuildingBadges';
import { buildEnvironment } from '../src/components/kingdom/model3d/env3d';
import { parseGlb } from '../src/components/kingdom/model3d/glb';
import { isLegacyType, legacyMesh } from '../src/components/kingdom/model3d/legacy3d';
import { CONNECTS_WALLS } from '../src/constants/buildings';
import { wallLinks } from '../src/engine/kingdomEngine';
import { projectMesh } from '../src/components/kingdom/model3d/project';
import { rasterizeMesh } from '../src/components/kingdom/model3d/raster';
import zlib from 'zlib';
import {
  MODEL_SCALE,
  TILE_H,
  TILE_W,
  worldPoint,
  worldSize,
} from '../src/components/kingdom/worldMetrics';

jest.mock('react-native-reanimated', () => ({}));

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc32 = (buf: Buffer) => {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
function png(width: number, height: number, rgba: Uint8Array): Buffer {
  const chunk = (type: string, data: Buffer) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    const td = Buffer.concat([Buffer.from(type), data]);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(td));
    return Buffer.concat([len, td, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (width * 4 + 1)] = 0;
    Buffer.from(rgba.buffer, rgba.byteOffset + y * width * 4, width * 4).copy(
      raw,
      y * (width * 4 + 1) + 1,
    );
  }
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const dir = process.env.KINGDOM_SCENE;
const modelDir = path.join(__dirname, '..', 'assets', 'kingdom', 'models');

(dir ? it : it.skip)('renders a kingdom scene', () => {
  const [vw, vh] = (process.env.KINGDOM_VIEW ?? '393x851').split('x').map(Number);
  const landN = Number(process.env.KINGDOM_LAND ?? 8);
  const level = Number(process.env.KINGDOM_LEVEL ?? 5);
  const zoom = process.env.KINGDOM_ZOOM ?? 'fit';
  const focus = process.env.KINGDOM_FOCUS; // building type to centre on

  let k = { ...emptyKingdom(), land: landN - 5 };
  const rawTypes: string =
    process.env.KINGDOM_TYPES ??
    'town_hall@4,4,small_house@7,4,modern_house@9,4,fountain@7,7,market@4,7,coin_mine@9,7,library@9,9,windmill@6,9';
  const parts: string[] = rawTypes.split(',');
  const wanted: string[] = [];
  parts.forEach((part, idx) => {
    // entries look like type@col,row: re-join the coordinate halves that the comma split apart
    if (part.includes('@')) wanted.push(`${part},${parts[idx + 1]}`);
  });
  for (const entry of wanted) {
    const [type, at] = entry.split('@') as [BuildingType, string];
    const first = at ?? [...validAnchors(k, type)][0];
    if (!first) continue;
    const [col, row] = first.split(',').map(Number);
    k = {
      ...k,
      buildings: [
        ...k.buildings,
        { uid: `u${k.buildings.length}`, type, level, col, row, flip: false } as never,
      ],
    };
  }
  const land = landSize(k.land ?? 1);
  const view = { w: vw, h: vh };
  const safe = hudSafeRect(view, { L: 12, R: 12, T: 24, B: 16 });
  const bounds = kingdomBounds(k.buildings, land);
  let cam = fitCamera(bounds, safe, view);
  if (zoom !== 'fit' || focus) {
    const s = zoom === 'fit' ? cam.scale : Number(zoom);
    const target = focus ? k.buildings.find((b) => b.type === focus) : undefined;
    let wx = (bounds.x0 + bounds.x1) / 2;
    let wy = (bounds.y0 + bounds.y1) / 2;
    if (target) {
      const def = getBuilding(target.type);
      [wx, wy] = worldPoint(target.col + (def.w - 1) / 2, target.row + (def.h - 1) / 2);
      wy -= 30;
    }
    cam = { scale: s, ...panFor(wx, wy, s, { x0: 0, y0: 0, x1: vw, y1: vh }, view) };
  }

  const { W, H } = worldSize();
  const theme = getTheme('meadow');
  const poly = (pts: number[], fill: string) => {
    const p = [0, 1, 2]
      .map((i) => `${pts[i * 2].toFixed(1)},${pts[i * 2 + 1].toFixed(1)}`)
      .join(' ');
    return `<polygon points="${p}" fill="${fill}" stroke="${fill}" stroke-width="0.5"/>`;
  };
  let world = `<rect x="0" y="0" width="${W}" height="${H}" fill="${theme.ground}"/>`;
  const ox = W / 2;
  const oy = H / 2 - ((GRID - 1) * TILE_H) / 2;
  const emit = (p: ReturnType<typeof projectMesh>, dx: number, dy: number) => {
    let out = '';
    for (let t = 0; t < p.triangleCount; t++) {
      const pts: number[] = [];
      for (let q = 0; q < 3; q++)
        pts.push(dx + p.points[t * 6 + q * 2], dy + p.points[t * 6 + q * 2 + 1]);
      out += poly(pts, `rgb(${p.colors[t * 3]},${p.colors[t * 3 + 1]},${p.colors[t * 3 + 2]})`);
    }
    return out;
  };
  const env = buildEnvironment('meadow', land, new Set(), 0);
  world += emit(projectMesh(env.ground, 0, false, TILE_W, 2), ox, oy);
  for (const sh of env.shadows) {
    world += `<ellipse cx="${ox + (sh.x - sh.z) * (TILE_W / 2)}" cy="${oy + (sh.x + sh.z) * (TILE_H / 2)}" rx="${sh.r * TILE_W * 0.95}" ry="${sh.r * TILE_H * 0.95}" fill="rgba(10,40,10,0.22)"/>`;
  }
  world += emit(projectMesh(env.props, 0, false, TILE_W, 0.5), ox, oy);
  const sorted = [...k.buildings].sort((a, b) => a.col + a.row - (b.col + b.row));
  for (const b of sorted) {
    const def = getBuilding(b.type);
    const [cx, cy] = worldPoint(b.col + (def.w - 1) / 2, b.row + (def.h - 1) / 2);
    world += `<ellipse cx="${cx + 2}" cy="${cy + 4}" rx="${TILE_W * def.w * 0.31}" ry="${TILE_W * def.w * 0.125}" fill="rgba(0,0,0,0.2)"/>`;
    let mesh;
    if (isLegacyType(b.type)) {
      mesh = legacyMesh(b.type, b.level, CONNECTS_WALLS.includes(b.type) ? wallLinks(k, b) : 0);
    } else {
      const buf = fs.readFileSync(
        path.join(modelDir, `${b.type}_lv${String(b.level).padStart(2, '0')}.glb`),
      );
      mesh = parseGlb(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
    }
    if (!mesh) continue;
    const sp = rasterizeMesh(mesh, 0, b.flip, TILE_W * MODEL_SCALE);
    world += `<image x="${cx - sp.originX / sp.pxPerUnit}" y="${cy - sp.originY / sp.pxPerUnit}" width="${sp.width / sp.pxPerUnit}" height="${sp.height / sp.pxPerUnit}" href="data:image/png;base64,${png(sp.width, sp.height, sp.pixels).toString('base64')}"/>`;
  }

  let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${vw * 2}" height="${vh * 2}" viewBox="0 0 ${vw} ${vh}"><rect width="${vw}" height="${vh}" fill="${theme.ground}"/>`;
  svg += `<g transform="translate(${vw / 2 + cam.panX},${vh / 2 + cam.panY}) scale(${cam.scale}) translate(${-W / 2},${-H / 2})">${world}</g>`;
  for (const b of k.buildings) {
    const [ax, ay] = badgeAnchor(b);
    const sx = vw / 2 + cam.panX + (ax - W / 2) * cam.scale;
    const sy = vh / 2 + cam.panY + (ay - H / 2) * cam.scale;
    svg += `<g transform="translate(${sx},${sy - 3})"><rect x="-9" y="-18" width="18" height="18" rx="9" fill="#FFC857" stroke="#3c2400" stroke-width="1.5"/><text x="0" y="-5" font-size="10" font-weight="bold" text-anchor="middle" fill="#4a3600">${b.level}</text></g>`;
  }
  const L = 12;
  const R = 12;
  const T = 24;
  const B = 16;
  const hud = (x: number, y: number, w: number, h: number, label: string) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="rgba(23,59,44,0.85)" stroke="rgba(120,214,170,0.5)"/><text x="${x + w / 2}" y="${y + h / 2 + 3}" font-size="9" text-anchor="middle" fill="#fff">${label}</text>`;
  const portrait = vh > vw;
  svg += hud(L, T, portrait ? vw - L - R - 128 : 230, 78, 'profile');
  svg += hud(vw - R - 116, T, 116, portrait ? 112 : 36, 'resources');
  for (let i = 0; i < 4; i++) svg += hud(L + 8, T + (portrait ? 112 : 68) + i * 80, 46, 46, 'nav');
  for (let i = 0; i < 6; i++)
    svg += hud(vw - R - 54, T + (portrait ? 142 : 56) + i * 64, 46, 46, 'btn');
  svg += hud(L, vh - B - 64, (vw - L - R) / 2 - 6, 64, 'Play');
  svg += hud(vw / 2 + 6, vh - B - 64, (vw - L - R) / 2 - 6, 64, 'Build');
  svg += `<rect x="${safe.x0}" y="${safe.y0}" width="${safe.x1 - safe.x0}" height="${safe.y1 - safe.y0}" fill="none" stroke="#ff3366" stroke-dasharray="4 3" stroke-width="1"/>`;
  svg += `</svg>`;
  fs.mkdirSync(dir as string, { recursive: true });
  fs.writeFileSync(path.join(dir as string, `${process.env.KINGDOM_NAME ?? 'scene'}.svg`), svg);
});
