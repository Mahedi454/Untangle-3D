import { BUILDINGS, type BuildingType } from '../src/constants/buildings';
import { GRID, footprint, landSize, validAnchors } from '../src/engine/kingdomEngine';
import {
  MAX_FIT_ZOOM,
  MIN_ZOOM,
  fitCamera,
  hudSafeRect,
  kingdomBounds,
  worldToView,
} from '../src/components/kingdom/camera';
import { TILE_W, worldSize } from '../src/components/kingdom/worldMetrics';
import { MODEL_SIZE } from '../src/components/kingdom/model3d/modelMeta';
import { emptyKingdom } from '../src/engine/kingdomEngine';

const VIEWS = [
  { w: 360, h: 640 },
  { w: 360, h: 780 },
  { w: 393, h: 851 },
  { w: 412, h: 915 },
  { w: 800, h: 1280 },
  { w: 780, h: 360 },
  { w: 915, h: 412 },
];
const SAFE = { L: 12, R: 12, T: 24, B: 16 };

/** A crowded kingdom: the first free anchor for every building type, at a mid level. */
function crowded(land: number) {
  let k = { ...emptyKingdom(), land: land - 5 };
  const level = 1 + (land % 10);
  for (const def of BUILDINGS) {
    const first = [...validAnchors(k, def.id)][0];
    if (!first) continue;
    const [col, row] = first.split(',').map(Number);
    k = {
      ...k,
      buildings: [
        ...k.buildings,
        { uid: `u${k.buildings.length}`, type: def.id, level, col, row, flip: false } as never,
      ],
    };
  }
  return k.buildings;
}

describe('kingdom camera framing', () => {
  for (const view of VIEWS) {
    for (const land of [6, 8, 10, 12, 15]) {
      it(`${view.w}x${view.h}, land ${land}: the whole kingdom is inside the free area`, () => {
        const safe = hudSafeRect(view, SAFE);
        const bounds = kingdomBounds(crowded(land), land);
        const cam = fitCamera(bounds, safe, view);
        expect(cam.scale).toBeGreaterThanOrEqual(MIN_ZOOM);
        expect(cam.scale).toBeLessThanOrEqual(MAX_FIT_ZOOM);
        if (cam.scale > MIN_ZOOM + 1e-6 && cam.scale < MAX_FIT_ZOOM - 1e-6) {
          const [x0, y0] = worldToView(bounds.x0, bounds.y0, cam, view);
          const [x1, y1] = worldToView(bounds.x1, bounds.y1, cam, view);
          expect(x0).toBeGreaterThanOrEqual(safe.x0 - 0.5);
          expect(y0).toBeGreaterThanOrEqual(safe.y0 - 0.5);
          expect(x1).toBeLessThanOrEqual(safe.x1 + 0.5);
          expect(y1).toBeLessThanOrEqual(safe.y1 + 0.5);
        }
      });
    }
  }

  it('is deterministic, so Center Map returns to exactly the initial framing', () => {
    const view = { w: 393, h: 851 };
    const safe = hudSafeRect(view, SAFE);
    const b = kingdomBounds(crowded(8), 8);
    expect(fitCamera(b, safe, view)).toEqual(fitCamera(b, safe, view));
  });

  it('keeps the HUD free: the safe area never overlaps the top HUD or the bottom buttons', () => {
    for (const view of VIEWS) {
      const s = hudSafeRect(view, SAFE);
      expect(s.y0).toBeGreaterThanOrEqual(SAFE.T + 60);
      expect(s.y1).toBeLessThanOrEqual(view.h - SAFE.B - 64);
      expect(s.x1).toBeGreaterThan(s.x0);
    }
  });

  it('the world is large enough for the 15x15 board and its forest', () => {
    const { W } = worldSize();
    expect(W).toBeGreaterThanOrEqual((GRID + 2) * TILE_W);
    expect(landSize(10)).toBe(15);
  });
});

describe('building models and footprints', () => {
  it('every 3D model stays inside its tile footprint', () => {
    for (const [key, [x, , z]] of Object.entries(MODEL_SIZE)) {
      const type = key.replace(/_lv\d\d$/, '') as BuildingType;
      const def = BUILDINGS.find((b) => b.id === type);
      expect(def).toBeDefined();
      expect(Math.max(x, z)).toBeLessThanOrEqual((def?.w ?? 1) + 0.01);
    }
  });

  it('footprints of the saved-layout buildings are unchanged', () => {
    const fp = (t: BuildingType) => footprint(t, 3, 3).length;
    expect(fp('town_hall')).toBe(4);
    expect(fp('royal_castle')).toBe(9);
    expect(fp('fountain')).toBe(1);
    expect(fp('small_house')).toBe(1);
  });
});
