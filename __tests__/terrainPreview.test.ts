/**
 * Developer tool, skipped by default. Replays the Skia terrain drawing into an SVG so the background can be
 * checked without a device:  KINGDOM_TERRAIN=<folder> npx jest terrainPreview
 */
import fs from 'fs';
import path from 'path';

jest.mock('@shopify/react-native-skia', () => {
  const out: string[] = [];
  const esc = (v: string) => String(v).replace(/"/g, '&quot;');
  const canvas = {
    drawPath: (d: string, p: { color: string; stroke: number }) =>
      out.push(
        p.stroke > 0
          ? `<path d="${d}" fill="none" stroke="${esc(p.color)}" stroke-width="${p.stroke}"/>`
          : `<path d="${d}" fill="${esc(p.color)}"/>`,
      ),
    drawCircle: (x: number, y: number, r: number, p: { color: string }) =>
      out.push(`<circle cx="${x}" cy="${y}" r="${r}" fill="${esc(p.color)}"/>`),
    drawOval: (r: { x: number; y: number; w: number; h: number }, p: { color: string }) =>
      out.push(
        `<ellipse cx="${r.x + r.w / 2}" cy="${r.y + r.h / 2}" rx="${r.w / 2}" ry="${r.h / 2}" fill="${esc(p.color)}"/>`,
      ),
    drawRect: (r: { x: number; y: number; w: number; h: number }, p: { color: string }) =>
      out.push(
        `<rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" fill="${esc(p.color)}"/>`,
      ),
    drawLine: (
      x1: number,
      y1: number,
      x2: number,
      y2: number,
      p: { color: string; stroke: number },
    ) =>
      out.push(
        `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${esc(p.color)}" stroke-width="${p.stroke}"/>`,
      ),
  };
  return {
    __esModule: true,
    PaintStyle: { Stroke: 1, Fill: 0 },
    Canvas: () => null,
    Picture: () => null,
    Skia: {
      Paint: () => {
        const p = {
          color: '#000',
          stroke: 0,
          setAntiAlias: () => undefined,
          setColor: (c: string) => {
            p.color = c;
          },
          setStyle: () => undefined,
          setStrokeWidth: (w: number) => {
            p.stroke = w;
          },
        };
        return p;
      },
      Color: (c: string) => c,
      XYWHRect: (x: number, y: number, w: number, h: number) => ({ x, y, w, h }),
      PathBuilder: {
        Make: () => {
          const d: string[] = [];
          const b = {
            moveTo: (x: number, y: number) => (d.push(`M${x},${y}`), b),
            lineTo: (x: number, y: number) => (d.push(`L${x},${y}`), b),
            close: () => (d.push('Z'), b),
            build: () => d.join(' '),
          };
          return b;
        },
      },
      PictureRecorder: () => ({
        beginRecording: () => {
          out.length = 0;
          return canvas;
        },
        finishRecordingAsPicture: () => out.join(''),
      }),
    },
  };
});

import { recordTerrain } from '../src/components/kingdom/SkiaTerrain';
import { GRID } from '../src/engine/kingdomEngine';

const dir = process.env.KINGDOM_TERRAIN;
const maybe = dir ? describe : describe.skip;

maybe('terrain preview', () => {
  it('renders the background for each theme', () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { Resvg } = require('@resvg/resvg-js');
    fs.mkdirSync(dir as string, { recursive: true });
    const W = (GRID + 4) * 64;
    for (const theme of ['meadow', 'snow'] as const) {
      const body = recordTerrain(theme, 6, new Set()) as unknown as string;
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="1100" viewBox="0 0 ${W} 1100">${body}</svg>`;
      const png = new Resvg(svg, { fitTo: { mode: 'width', value: 900 } }).render().asPng();
      fs.writeFileSync(path.join(dir as string, `terrain_${theme}.png`), png);
    }
  });
});

it('placeholder so the file always has a test', () => {
  expect(true).toBe(true);
});
