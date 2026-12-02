/**
 * Developer tool, skipped by default. Renders the kingdom art to PNG files so the visuals can be
 * checked without a device:
 *   KINGDOM_PREVIEW=<output folder> npx jest kingdomPreview
 */
jest.mock('../src/components/kingdom/SkiaTerrain', () => ({ SkiaTerrain: () => null }));
jest.mock('../src/components/kingdom/model3d/SkiaBuildings', () => ({ SkiaBuildings: () => null }));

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

import { BUILDINGS } from '../src/constants/buildings';
import { BuildingArt } from '../src/components/kingdom/BuildingArt';
import { KingdomWorld } from '../src/components/kingdom/KingdomWorld';
import { emptyKingdom } from '../src/engine/kingdomEngine';
import type { KingdomState } from '../src/types/user.types';

type Node = { type: string; props: Record<string, unknown>; children: (Node | string)[] | null };

const ATTR: Record<string, string> = {
  strokeWidth: 'stroke-width',
  strokeLinecap: 'stroke-linecap',
  strokeLinejoin: 'stroke-linejoin',
  strokeDasharray: 'stroke-dasharray',
  fillOpacity: 'fill-opacity',
  strokeOpacity: 'stroke-opacity',
  stopColor: 'stop-color',
  stopOpacity: 'stop-opacity',
  textAnchor: 'text-anchor',
  fontSize: 'font-size',
  fontFamily: 'font-family',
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

const out = process.env.KINGDOM_PREVIEW;
const maybe = out ? describe : describe.skip;

maybe('kingdom preview', () => {
  const save = async (name: string, svg: string) => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { Resvg } = require('@resvg/resvg-js');
    fs.mkdirSync(out as string, { recursive: true });
    const png = new Resvg(svg, { fitTo: { mode: 'width', value: 900 } }).render().asPng();
    fs.writeFileSync(path.join(out as string, `${name}.png`), png);
  };

  it('village scenes', async () => {
    const mk = (list: [string, number, number, number][]): KingdomState['buildings'] =>
      list.map(([type, col, row, level], i) => ({
        uid: 'u' + i,
        type,
        col,
        row,
        level,
        flip: false,
        collectedAt: 0,
      })) as KingdomState['buildings'];
    const lv3 = mk([
      ['small_house', 5, 5, 2],
      ['modern_house', 6, 5, 1],
      ['garden', 7, 5, 1],
      ['fountain', 5, 6, 1],
      ['coin_factory', 8, 6, 2],
      ['puzzle_tower', 6, 8, 2],
      ['small_house', 9, 8, 1],
      ['bridge', 7, 9, 1],
    ]);
    const lv6 = mk([
      ['castle', 5, 5, 3],
      ['small_house', 8, 4, 2],
      ['modern_house', 9, 5, 2],
      ['fountain', 7, 7, 1],
      ['coin_factory', 9, 7, 3],
      ['crystal_tower', 4, 8, 1],
      ['puzzle_tower', 6, 9, 2],
      ['garden', 8, 9, 2],
      ['bridge', 10, 9, 1],
      ['royal_palace', 6, 11, 2],
      ['small_house', 3, 5, 1],
      ['garden', 4, 4, 1],
    ]);
    const fresh = mk([
      ['town_hall', 7, 7, 6],
      ['builders_hut', 5, 6, 5],
      ['builders_hut', 10, 7, 9],
      ['small_house', 6, 9, 2],
      ['fountain', 9, 9, 1],
    ]);
    const list = [
      ['village_new', 3, 'meadow', fresh, 0],
      [
        'village_lv1',
        1,
        'meadow',
        mk([
          ['small_house', 7, 7, 1],
          ['garden', 6, 7, 1],
        ]),
        0,
      ],
      ['village_lv3', 3, 'meadow', lv3, 0],
      ['village_lv6', 6, 'meadow', lv6, 0],
      ['village_lv6_rot1', 6, 'meadow', lv6, 1],
      ['village_snow', 4, 'snow', lv3, 0],
      ['village_candy', 4, 'candy', lv3, 0],
      ['village_desert', 4, 'desert', lv3, 0],
    ] as const;
    for (const [name, level, theme, buildings, rotation] of list) {
      const svg = render(
        <KingdomWorld
          gpu={false}
          models3d={false}
          kingdom={{ ...emptyKingdom(), theme, buildings }}
          kingdomLevel={level}
          selectedUid={name === 'village_lv3' ? 'u1' : null}
          highlight={null}
          ghostType={null}
          pending={name === 'village_lv3' ? { u4: 24 } : {}}
          rotation={rotation}
          onTilePress={() => undefined}
          onBuildingPress={() => undefined}
        />,
      );
      await save(name, svg);
    }
  });

  it('building sheet (levels 1-3)', async () => {
    const cell = 150;
    let body = '';
    BUILDINGS.forEach((def, row) => {
      [1, 2, 3].forEach((level, col) => {
        const inner = render(
          <BuildingArt
            type={def.id}
            level={level}
            flip={false}
            cx={cell / 2}
            cy={cell * 0.72}
            tw={def.w > 1 ? 120 : 84}
          />,
        );
        body += `<g transform="translate(${col * cell},${row * cell})">${inner.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '')}</g>`;
      });
    });
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${cell * 3}" height="${cell * BUILDINGS.length}"><rect width="100%" height="100%" fill="#4ADE9A"/>${body}</svg>`;
    await save('sheet', svg);
  });
});

it('placeholder so the file always has a test', () => {
  expect(true).toBe(true);
});
