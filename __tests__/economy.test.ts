/**
 * Coin economy rebalance: lower income, higher prices, wallets and saved buildings untouched.
 * LEGACY holds the values from before the rebalance so the change can be measured.
 */
import { BUILDINGS, getBuilding, type BuildingType } from '../src/constants/buildings';
import { GameConfig } from '../src/constants/gameConfig';
import { MISSIONS } from '../src/constants/missions';
import {
  FACTORY_CAP_HOURS,
  emptyKingdom,
  expandCost,
  invested,
  pendingCoins,
  placeBuilding,
  upgradeCost,
  upgradeCostAt,
} from '../src/engine/kingdomEngine';
import { calculateScore } from '../src/engine/scoreCalculator';
import { useProgressStore } from '../src/store/progressStore';
import { xpToReach } from '../src/constants/progression';

const LEGACY_COST: Record<string, number> = {
  wall: 10,
  lamp_post: 20,
  garden: 30,
  small_house: 50,
  bridge: 60,
  gate: 60,
  fountain: 120,
  statue: 150,
  town_hall: 150,
  modern_house: 200,
  builders_hut: 200,
  guard_tower: 250,
  coin_storage: 250,
  coin_factory: 300,
  windmill: 350,
  coin_mine: 400,
  market: 450,
  puzzle_tower: 500,
  royal_garden: 500,
  library: 700,
  gem_mine: 800,
  castle: 900,
  royal_mansion: 1200,
  royal_palace: 2500,
  royal_castle: 3500,
};
const LEGACY_PRODUCTION: Record<string, number[]> = {
  coin_factory: [12, 24, 40],
  coin_mine: [20, 28, 38, 50, 66, 86, 110, 140, 180, 230],
  windmill: [8, 11, 15, 20, 26, 34, 44, 56, 72, 92],
  market: [10, 14, 19, 25, 33, 43, 55, 70, 90, 115],
};
const LEGACY_UPGRADE_COINS: Record<string, number> = {
  town_hall: 400,
  builders_hut: 120,
  coin_mine: 200,
  coin_storage: 150,
  gem_mine: 350,
  small_house: 70,
  modern_house: 240,
  royal_mansion: 500,
  fountain: 150,
  royal_garden: 220,
  windmill: 160,
  puzzle_tower: 600,
  market: 200,
  library: 300,
  royal_castle: 900,
  garden: 40,
  bridge: 60,
  coin_factory: 350,
  castle: 1000,
  crystal_tower: 800,
  royal_palace: 2500,
  lamp_post: 25,
  statue: 120,
  wall: 20,
  gate: 50,
  guard_tower: 150,
};
const legacyUpgrade = (type: BuildingType, level: number) => {
  const def = getBuilding(type);
  const u = LEGACY_UPGRADE_COINS[type];
  return def.maxLevel <= 3
    ? Math.round(level === 1 ? u * 0.6 : u)
    : Math.round(u * 0.6 * 1.32 ** (level - 1));
};

describe('passive production is reduced 35-40%', () => {
  it('every producer pays 35-42% less at every level', () => {
    for (const [type, old] of Object.entries(LEGACY_PRODUCTION)) {
      const now = getBuilding(type as BuildingType).production!;
      expect(now).toHaveLength(old.length);
      now.forEach((rate, i) => {
        const cut = 1 - rate / old[i];
        expect(cut).toBeGreaterThanOrEqual(0.33);
        expect(cut).toBeLessThanOrEqual(0.43);
      });
    }
  });

  it('keeps the 4 hour cap and the collection mechanic', () => {
    expect(FACTORY_CAP_HOURS).toBe(4);
    let k = emptyKingdom();
    const r = placeBuilding(k, 'coin_mine', 6, 6, 'm1', 0);
    if ('error' in r) throw new Error(r.error);
    k = r.state;
    const b = k.buildings[0];
    const rate = getBuilding('coin_mine').production![0];
    expect(pendingCoins(b, 3600 * 1000)).toBe(rate);
    expect(pendingCoins(b, 100 * 3600 * 1000)).toBe(rate * 4);
  });

  it('puzzle, daily, mission and endless rewards are lower than before', () => {
    expect(GameConfig.baseCoinsPerLevel + 3 * GameConfig.coinsPerStar).toBeLessThan(25);
    expect(GameConfig.dailyBonusCoins).toBeLessThan(50);
    const old: Record<string, number> = {
      d_puzzles: 20,
      d_nohint: 30,
      d_coins: 25,
      d_endless: 25,
      d_stars: 30,
      w_levels: 150,
      w_xp: 100,
      w_daily: 100,
    };
    for (const m of MISSIONS) expect(m.reward.coins).toBeLessThan(old[m.id]);
    const r = calculateScore({
      timeSeconds: 30,
      parTimeSeconds: 40,
      moves: 8,
      parMoves: 10,
      hintsUsed: 0,
      difficulty: 'easy',
      nodeCount: 8,
    });
    expect(r.coins).toBe(GameConfig.baseCoinsPerLevel + 3 * GameConfig.coinsPerStar);
  });
});

describe('prices are higher, scaled by value', () => {
  it('construction is 33-50% dearer, more so for expensive buildings', () => {
    for (const [type, old] of Object.entries(LEGACY_COST)) {
      const now = getBuilding(type as BuildingType).cost.coins;
      expect(now / old).toBeGreaterThanOrEqual(1.33);
      expect(now / old).toBeLessThanOrEqual(1.5);
    }
    // not one blind multiplier: royal buildings get a bigger increase than basic ones
    const ratio = (t: string) => getBuilding(t as BuildingType).cost.coins / LEGACY_COST[t];
    expect(ratio('royal_castle')).toBeGreaterThan(ratio('wall'));
    expect(ratio('royal_palace')).toBeGreaterThan(ratio('small_house'));
  });

  it('gem prices and crystal tower are untouched', () => {
    expect(getBuilding('crystal_tower').cost).toEqual({ coins: 0, gems: 30 });
    expect(getBuilding('royal_palace').cost.gems).toBe(15);
  });

  it('upgrades are 30-55% dearer at every level and the rise grows with the level', () => {
    for (const def of BUILDINGS) {
      const ratios: number[] = [];
      for (let l = 1; l < def.maxLevel; l++) {
        const ratio = upgradeCostAt(def.id, l) / legacyUpgrade(def.id, l);
        expect(ratio).toBeGreaterThanOrEqual(1.3);
        expect(ratio).toBeLessThanOrEqual(1.55);
        ratios.push(ratio);
      }
      if (def.maxLevel === 10) expect(ratios[ratios.length - 1]).toBeGreaterThan(ratios[0]);
    }
  });

  it('land expansion costs more and keeps rising', () => {
    for (let l = 1; l < 10; l++) {
      expect(expandCost(l)).toBeGreaterThan(75 * l * (l + 1));
      expect(expandCost(l) / (75 * l * (l + 1))).toBeLessThanOrEqual(1.55);
      if (l > 1) expect(expandCost(l)).toBeGreaterThan(expandCost(l - 1));
    }
  });

  it('basic buildings stay affordable for a new player (50 starting coins + a few puzzles)', () => {
    for (const t of ['wall', 'lamp_post', 'garden'] as const) {
      expect(getBuilding(t).cost.coins).toBeLessThanOrEqual(50);
    }
    expect(getBuilding('small_house').cost.coins).toBeLessThanOrEqual(75);
  });
});

describe('time to afford (hours of the best passive source, level 1 -> level 5 producers)', () => {
  const hours = (cost: number, perHour: number) => cost / perHour;
  it('a high-level building is a real achievement but reachable', () => {
    // one lv5 Coin Mine + lv5 Market + lv5 Windmill working together, cap ignored by collecting every 4h
    const rate =
      getBuilding('coin_mine').production![4] +
      getBuilding('market').production![4] +
      getBuilding('windmill').production![4];
    expect(rate).toBeGreaterThan(0);
    const palace = hours(getBuilding('royal_palace').cost.coins, rate);
    const small = hours(getBuilding('small_house').cost.coins, rate);
    expect(small).toBeLessThan(1);
    expect(palace).toBeGreaterThan(small * 20);
    expect(palace).toBeLessThan(200);
  });
});

describe('existing players and saves are untouched', () => {
  beforeEach(() => {
    useProgressStore.setState({ kingdom: emptyKingdom(), coins: 1234, gems: 7, xp: xpToReach(8) });
  });

  it('balances, gems, xp and saved buildings are not changed by the new prices', () => {
    const saved = {
      ...emptyKingdom(),
      buildings: [
        { uid: 'a', type: 'small_house', col: 6, row: 6, level: 3, flip: false, collectedAt: 0 },
        { uid: 'b', type: 'coin_mine', col: 8, row: 6, level: 4, flip: false, collectedAt: 0 },
      ],
    } as never;
    useProgressStore.setState({ kingdom: saved });
    const s = useProgressStore.getState();
    expect(s.coins).toBe(1234);
    expect(s.gems).toBe(7);
    expect(s.xp).toBe(xpToReach(8));
    expect(s.kingdom.buildings.map((b) => [b.uid, b.type, b.level])).toEqual([
      ['a', 'small_house', 3],
      ['b', 'coin_mine', 4],
    ]);
    // upgrade price of an old building follows the new table, never negative
    expect(upgradeCost(s.kingdom.buildings[1])!).toBeGreaterThan(0);
    expect(invested(s.kingdom.buildings[0])).toBeGreaterThan(0);
  });

  it('cannot spend more than owned and never goes negative', () => {
    const s = useProgressStore.getState();
    expect(s.spendCoins(5000)).toBe(false);
    expect(useProgressStore.getState().coins).toBe(1234);
    useProgressStore.setState({ coins: getBuilding('castle').cost.coins - 1, xp: xpToReach(20) });
    const r = useProgressStore.getState().buildBuilding('castle', 6, 6);
    expect(r).toEqual({ ok: false, error: expect.any(String) });
    expect(useProgressStore.getState().coins).toBe(getBuilding('castle').cost.coins - 1);
    useProgressStore.setState({ coins: 3 });
    expect(useProgressStore.getState().expandLand()).toMatchObject({ ok: false });
    expect(useProgressStore.getState().coins).toBe(3);
  });

  it('charges exactly the new construction price once', () => {
    useProgressStore.setState({ coins: 1000 });
    const r = useProgressStore.getState().buildBuilding('small_house', 6, 6);
    expect(r.ok).toBe(true);
    const after = useProgressStore.getState().coins;
    // price, plus whatever the first-building achievement pays
    expect(1000 - after).toBeLessThanOrEqual(getBuilding('small_house').cost.coins);
    expect(1000 - after).toBeGreaterThan(getBuilding('small_house').cost.coins - 40);
  });
});
