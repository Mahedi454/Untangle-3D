import fs from 'fs';
import path from 'path';
import { getBuilding } from '../src/constants/buildings';
import { CATALOG, CATALOG_LEVELS, referenceFile } from '../src/constants/kingdomCatalog';
import { upgradeCostAt } from '../src/engine/kingdomEngine';

const root = path.join(__dirname, '..');
const manifest = JSON.parse(
  fs.readFileSync(path.join(root, 'assets', 'kingdom', 'manifest.json'), 'utf8'),
) as {
  total: number;
  assets: { building: string; level: number; file: string; status: string; verified?: boolean }[];
};

describe('kingdom catalogue and 150-reference manifest', () => {
  it('lists 15 buildings x 10 levels with unique file names', () => {
    expect(CATALOG).toHaveLength(15);
    expect(manifest.total).toBe(150);
    expect(new Set(manifest.assets.map((a) => a.file)).size).toBe(150);
    for (const b of CATALOG) {
      expect(b.levels).toHaveLength(CATALOG_LEVELS);
      expect(b.levels.every((l) => l.length > 0)).toBe(true);
    }
  });

  it('implemented buildings match the game data (10 levels, same footprint)', () => {
    const implemented = CATALOG.filter((b) => b.gameType);
    expect(implemented.map((b) => b.id)).toEqual([
      'town_hall',
      'builders_hut',
      'coin_mine',
      'coin_storage',
      'gem_mine',
      'small_house',
      'modern_house',
      'royal_mansion',
      'royal_garden',
      'fountain',
      'windmill',
      'market',
      'library',
      'puzzle_tower',
      'royal_castle',
    ]);
    for (const b of implemented) {
      const def = getBuilding(b.gameType!);
      expect(def.maxLevel).toBe(10);
      expect(def.w).toBe(b.footprint.w);
      expect(def.h).toBe(b.footprint.h);
      const costs = Array.from({ length: 9 }, (_, i) => upgradeCostAt(b.gameType!, i + 1));
      for (let i = 1; i < costs.length; i++) expect(costs[i]).toBeGreaterThan(costs[i - 1]);
    }
  });

  it('every implemented level has a real PNG on disk and is marked rendered', () => {
    for (const b of CATALOG.filter((c) => c.gameType)) {
      for (let level = 1; level <= 10; level++) {
        const file = path.join(root, 'assets', 'kingdom', 'references', referenceFile(b.id, level));
        expect(fs.existsSync(file)).toBe(true);
        expect(fs.statSync(file).size).toBeGreaterThan(2000);
        const entry = manifest.assets.find((a) => a.building === b.id && a.level === level)!;
        expect(entry.status).toBe('rendered-2d-vector');
      }
    }
  });

  it('pending buildings are not claimed as rendered', () => {
    for (const b of CATALOG.filter((c) => !c.gameType)) {
      for (const a of manifest.assets.filter((x) => x.building === b.id)) {
        expect(a.status).toBe('pending');
        expect(a.verified).toBe(false);
      }
    }
  });

  it('the Coin Mine pays more with every level', () => {
    const rates = getBuilding('coin_mine').production!;
    expect(rates).toHaveLength(10);
    for (let i = 1; i < rates.length; i++) expect(rates[i]).toBeGreaterThan(rates[i - 1]);
  });
});
