/**
 * Developer tool, skipped by default. Renders every implemented catalogue building at all 10 levels
 * to individual PNG files plus the asset manifest:
 *   KINGDOM_ASSETS=1 npx jest kingdomAssets
 * Files go to assets/kingdom/references/. These are 2D renders of the game's own vector art, not 3D models.
 */
import fs from 'fs';
import path from 'path';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';

jest.mock('react-native-svg', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const React = require('react');
  const el = (tag: string) => {
    const C = ({ children, ...props }: { children?: React.ReactNode }) =>
      React.createElement(tag, props, children);
    C.displayName = tag;
    return C;
  };
  return {
    __esModule: true,
    default: el('svg'),
    Svg: el('svg'),
    G: el('g'),
    Polygon: el('polygon'),
    Circle: el('circle'),
    Ellipse: el('ellipse'),
    Rect: el('rect'),
    Line: el('line'),
    Path: el('path'),
    Defs: el('defs'),
    LinearGradient: el('linearGradient'),
    RadialGradient: el('radialGradient'),
    Stop: el('stop'),
    ClipPath: el('clipPath'),
    Text: el('text'),
  };
});

import { BuildingArt } from '../src/components/kingdom/BuildingArt';
import { CATALOG, CATALOG_LEVELS, referenceFile } from '../src/constants/kingdomCatalog';

type Node = { type: string; props: Record<string, unknown>; children: (Node | string)[] | null };
const ATTR: Record<string, string> = {
  strokeWidth: 'stroke-width',
  strokeLinecap: 'stroke-linecap',
  fillOpacity: 'fill-opacity',
  strokeOpacity: 'stroke-opacity',
};

function toSvg(node: Node | string | null, root = false): string {
  if (node == null) return '';
  if (typeof node === 'string') return node;
  const attrs = Object.entries(node.props)
    .filter(
      ([k, v]) =>
        typeof v !== 'function' && v !== undefined && k !== 'style' && k !== 'collapsable',
    )
    .map(([k, v]) => `${ATTR[k] ?? k}="${String(v).replace(/"/g, '&quot;')}"`)
    .join(' ');
  const inner = (node.children ?? []).map((c) => toSvg(c)).join('');
  const ns = root ? ' xmlns="http://www.w3.org/2000/svg"' : '';
  return `<${node.type}${ns} ${attrs}>${inner}</${node.type}>`;
}

function render(node: React.ReactElement): string {
  let r!: ReactTestRenderer;
  act(() => {
    r = create(node);
  });
  return toSvg(r.toJSON() as unknown as Node, true);
}

const enabled = Boolean(process.env.KINGDOM_ASSETS);
const maybe = enabled ? describe : describe.skip;

maybe('kingdom reference assets', () => {
  it('renders every implemented building at 10 levels and writes the manifest', () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { Resvg } = require('@resvg/resvg-js');
    const dir = path.join(__dirname, '..', 'assets', 'kingdom', 'references');
    fs.mkdirSync(dir, { recursive: true });
    // contact sheets (all 10 levels of a building on one image) for review
    const sheetDir = path.join(__dirname, '..', 'assets', 'kingdom', 'contact_sheets');
    fs.mkdirSync(sheetDir, { recursive: true });

    // building ids that were checked by eye, e.g. KINGDOM_VERIFIED=town_hall,builders_hut
    const verified = new Set((process.env.KINGDOM_VERIFIED ?? '').split(',').filter(Boolean));
    const manifest: unknown[] = [];
    for (const b of CATALOG) {
      const cell = 256;
      let sheet = '';
      for (let level = 1; level <= CATALOG_LEVELS; level++) {
        const file = referenceFile(b.id, level);
        const implemented = b.gameType !== null;
        if (implemented) {
          const tw = b.footprint.w === 1 ? 130 : b.footprint.w === 2 ? 170 : 165;
          const inner = render(
            <BuildingArt
              type={b.gameType!}
              level={level}
              flip={false}
              cx={cell / 2}
              cy={cell * (b.footprint.w === 1 ? 0.7 : b.footprint.w === 2 ? 0.6 : 0.66)}
              tw={tw}
            />,
          );
          const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${cell}" height="${cell}" viewBox="0 0 ${cell} ${cell}">${inner.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '')}</svg>`;
          const png = new Resvg(svg, { fitTo: { mode: 'width', value: 512 } }).render().asPng();
          fs.writeFileSync(path.join(dir, file), png);
          sheet += `<g transform="translate(${((level - 1) % 5) * cell},${Math.floor((level - 1) / 5) * cell})"><rect width="${cell}" height="${cell}" fill="#70C94B"/>${inner.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '')}</g>`;
        }
        manifest.push({
          building: b.id,
          name: b.name,
          level,
          file: `assets/kingdom/references/${file}`,
          feature: b.levels[level - 1],
          footprint: b.footprint,
          gameType: b.gameType,
          status: implemented ? 'rendered-2d-vector' : 'pending',
          verified: implemented && verified.has(b.id),
        });
      }
      if (sheetDir && b.gameType) {
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${cell * 5}" height="${cell * 2}">${sheet}</svg>`;
        fs.writeFileSync(path.join(sheetDir, `${b.id}_sheet.png`), new Resvg(svg).render().asPng());
      }
    }
    fs.writeFileSync(
      path.join(dir, '..', 'manifest.json'),
      JSON.stringify({ total: manifest.length, assets: manifest }, null, 2),
    );
    expect(manifest).toHaveLength(150);
  });
});

it('placeholder so the file always has a test', () => {
  expect(CATALOG).toHaveLength(15);
  expect(CATALOG.every((c) => c.levels.length === 10)).toBe(true);
});
