import {
  BUILDINGS,
  MAX_BUILDING_LEVEL,
  getBuilding,
  type BuildingType,
} from '../src/constants/buildings';
import { translate } from '../src/constants/i18n';
import { xpToReach } from '../src/constants/progression';
import {
  GRID,
  wallLinks,
  buildLimit,
  expandBlock,
  expandCost,
  expandLand,
  landLevel,
  townHallLevel,
  builderCount,
  finishGemCost,
  freeBuilders,
  settleJobs,
  startJob,
  totalBuilders,
  upgradeSeconds,
  collectAll,
  emptyKingdom,
  flipBuilding,
  isLandUnlocked,
  kingdomLevel,
  kingdomPoints,
  landSize,
  moveBuilding,
  pendingCoins,
  placeBuilding,
  placementError,
  removeBuilding,
  sellRefund,
  upgradeBuilding,
  upgradeCost,
  upgradeCostAt,
  validAnchors,
} from '../src/engine/kingdomEngine';
import { mergeProgress } from '../src/services/progressMerge';
import { createDefaultProgress, sanitizeProgress } from '../src/services/storageService';
import { useProgressStore } from '../src/store/progressStore';

const NOW = 1_700_000_000_000;
/** Centre of the 15x15 map; the starting 6x6 land covers tiles 4..9. */
const C = 7;

function place(
  k = emptyKingdom(),
  type: BuildingType = 'small_house',
  col = C,
  row = C,
  uid = 'a',
) {
  const r = placeBuilding(k, type, col, row, uid, NOW);
  if ('error' in r) throw new Error(r.error);
  return r.state;
}

describe('kingdom engine', () => {
  it('the map is 15x15 and the starting land is a centred 6x6 square that grows with level', () => {
    expect(GRID).toBe(15);
    expect(landSize(1)).toBe(6);
    expect(isLandUnlocked(1, C, C)).toBe(true);
    expect(isLandUnlocked(1, 4, 4)).toBe(true);
    expect(isLandUnlocked(1, 9, 9)).toBe(true);
    expect(isLandUnlocked(1, 3, 3)).toBe(false);
    expect(isLandUnlocked(1, 10, 7)).toBe(false);
    expect(landSize(10)).toBe(15);
    expect(isLandUnlocked(10, 0, 0)).toBe(true);
    for (let l = 2; l <= 10; l++) expect(landSize(l)).toBeGreaterThanOrEqual(landSize(l - 1));
  });

  it('places a building and rejects blocked tiles', () => {
    const k = place();
    expect(k.buildings).toHaveLength(1);
    expect(placementError(k, 'garden', C, C)).toBe('occupied');
    expect(placementError(k, 'garden', 0, 0)).toBe('locked_land');
    expect(placementError(k, 'garden', -1, 2)).toBe('out_of_bounds');
    expect(placementError(k, 'garden', GRID, 3)).toBe('out_of_bounds');
  });

  it('2x2 buildings need all four tiles free and inside the land', () => {
    const k = place(emptyKingdom(), 'small_house', C, C);
    expect(placementError(k, 'castle', C - 1, C - 1)).toBe('occupied');
    expect(placementError(k, 'castle', 9, 9)).toBe('locked_land'); // tile 10 is outside the land
    expect(placementError(emptyKingdom(), 'castle', C - 1, C - 1)).toBeNull();
    expect(validAnchors(emptyKingdom(), 'castle').size).toBeGreaterThan(0);
  });

  it('moves a building but not onto another one', () => {
    let k = place(emptyKingdom(), 'small_house', 6, 6, 'a');
    k = place(k, 'garden', 7, 7, 'b');
    expect('error' in moveBuilding(k, 'a', 7, 7)).toBe(true);
    const ok = moveBuilding(k, 'a', 6, 7);
    expect('state' in ok && ok.state.buildings.find((b) => b.uid === 'a')!.row).toBe(7);
    // moving onto its own current tile is allowed
    expect('state' in moveBuilding(k, 'a', 6, 6)).toBe(true);
  });

  it('upgrades up to the max level with rising cost and gives points', () => {
    // the Castle keeps the classic 3 levels
    let k = place(emptyKingdom(), 'castle', 6, 6, 'a');
    const base = kingdomPoints(k);
    const c1 = upgradeCost(k.buildings[0])!;
    k = upgradeBuilding(k, 'a')!;
    const c2 = upgradeCost(k.buildings[0])!;
    expect(c2).toBeGreaterThan(c1);
    k = upgradeBuilding(k, 'a')!;
    expect(k.buildings[0].level).toBe(MAX_BUILDING_LEVEL);
    expect(upgradeCost(k.buildings[0])).toBeNull();
    expect(upgradeBuilding(k, 'a')).toBeNull();
    expect(kingdomPoints(k)).toBe(base * 3);
  });

  it('selling refunds half of what was invested', () => {
    let k = place();
    expect(sellRefund(k.buildings[0])).toBe(Math.floor(getBuilding('small_house').cost.coins / 2));
    k = upgradeBuilding(k, 'a')!;
    expect(sellRefund(k.buildings[0])).toBeGreaterThan(25);
    expect(removeBuilding(k, 'a').buildings).toHaveLength(0);
  });

  it('computes the kingdom level from points', () => {
    expect(kingdomLevel(emptyKingdom()).level).toBe(1);
    let k = emptyKingdom();
    for (let i = 0; i < 6; i++) {
      k = place(k, 'small_house', 5 + (i % 3), 5 + Math.floor(i / 3), `u${i}`);
    }
    expect(kingdomPoints(k)).toBe(30);
    expect(kingdomLevel(k).level).toBe(2);
  });

  it('flips a building', () => {
    const k = flipBuilding(place(), 'a');
    expect(k.buildings[0].flip).toBe(true);
  });

  it('coin factories produce over time up to a cap and reset after collecting', () => {
    const k = place(emptyKingdom(), 'coin_factory', C, C);
    const b = k.buildings[0];
    expect(pendingCoins(b, NOW)).toBe(0);
    expect(pendingCoins(b, NOW + 3600 * 1000)).toBe(12);
    expect(pendingCoins(b, NOW + 100 * 3600 * 1000)).toBe(48); // capped at 4 hours
    const got = collectAll(k, NOW + 2 * 3600 * 1000);
    expect(got.coins).toBe(24);
    expect(pendingCoins(got.state.buildings[0], NOW + 2 * 3600 * 1000)).toBe(0);
    expect(collectAll(got.state, NOW + 2 * 3600 * 1000).coins).toBe(0);
  });

  it('every building has sane data', () => {
    for (const b of BUILDINGS) {
      expect(b.cost.coins + b.cost.gems).toBeGreaterThan(0);
      expect(b.w).toBeGreaterThan(0);
      expect(b.points).toBeGreaterThan(0);
    }
    expect(new Set(BUILDINGS.map((b) => b.id)).size).toBe(BUILDINGS.length);
  });
});

describe('kingdom persistence and merge', () => {
  it('sanitizes bad saved kingdoms (unknown types, overlaps, out of bounds)', () => {
    const p = sanitizeProgress({
      kingdom: {
        gridVersion: 2,
        theme: 'lava',
        buildings: [
          { uid: 'a', type: 'garden', col: 7, row: 7, level: 9, flip: true },
          { uid: 'b', type: 'garden', col: 7, row: 7 },
          { uid: 'c', type: 'dragon', col: 1, row: 1 },
          { uid: 'd', type: 'castle', col: 14, row: 14 },
          'junk',
        ],
      },
    });
    expect(p.kingdom.theme).toBe('meadow');
    expect(p.kingdom.buildings.map((b) => b.uid)).toEqual(['a']);
    expect(p.kingdom.buildings[0].level).toBe(MAX_BUILDING_LEVEL);
  });

  it('moves buildings from older 7x7 saves to the middle of the 15x15 map', () => {
    const p = sanitizeProgress({
      kingdom: {
        theme: 'meadow',
        buildings: [
          { uid: 'old1', type: 'small_house', col: 3, row: 3, level: 2 },
          { uid: 'old2', type: 'castle', col: 2, row: 2 },
        ],
      },
    });
    expect(p.kingdom.gridVersion).toBe(2);
    const house = p.kingdom.buildings.find((b) => b.uid === 'old1')!;
    expect([house.col, house.row]).toEqual([7, 7]);
    // an old save is not shifted a second time once it is in the new format
    const again = sanitizeProgress(JSON.parse(JSON.stringify(p)));
    expect(again.kingdom.buildings.find((b) => b.uid === 'old1')!.col).toBe(7);
  });

  it('keeps the more advanced kingdom when merging', () => {
    const a = createDefaultProgress();
    const b = createDefaultProgress();
    b.kingdom = place(emptyKingdom(), 'castle', 6, 6, 'castle1');
    expect(mergeProgress(a, b).kingdom.buildings).toHaveLength(1);
    expect(mergeProgress(b, a).kingdom.buildings).toHaveLength(1);
  });
});

describe('kingdom store actions', () => {
  beforeEach(async () => {
    await useProgressStore.getState().resetProgress();
    useProgressStore.setState({ kingdom: emptyKingdom(), coins: 1000, gems: 0, xp: 0 });
  });

  it('builds a building, charging coins', () => {
    const r = useProgressStore.getState().buildBuilding('small_house', C, C);
    expect(r.ok).toBe(true);
    // 50 coins for the house, +30 coins from the Kingdom Founder achievement it unlocks
    expect(useProgressStore.getState().coins).toBe(1000 - 50 + 30);
    expect(useProgressStore.getState().kingdom.buildings).toHaveLength(1);
  });

  it('enforces player level, funds and free space', () => {
    expect(useProgressStore.getState().buildBuilding('castle', 6, 6)).toEqual({
      ok: false,
      error: 'level',
    });
    useProgressStore.setState({ coins: 10 });
    expect(useProgressStore.getState().buildBuilding('small_house', C, C)).toEqual({
      ok: false,
      error: 'coins',
    });
    useProgressStore.setState({ coins: 1000 });
    useProgressStore.getState().buildBuilding('small_house', C, C);
    expect(useProgressStore.getState().buildBuilding('garden', C, C)).toEqual({
      ok: false,
      error: 'blocked',
    });
    let hall = place(emptyKingdom(), 'town_hall', 8, 8, 'th');
    for (let i = 0; i < 3; i++) hall = upgradeBuilding(hall, 'th')!; // Town Hall level 4 opens tier 2
    useProgressStore.setState({ xp: xpToReach(9), gems: 5, kingdom: hall });
    expect(useProgressStore.getState().buildBuilding('crystal_tower', 6, 6)).toEqual({
      ok: false,
      error: 'gems',
    });
  });

  it('upgrades, moves and sells', () => {
    const { uid } = useProgressStore.getState().buildBuilding('small_house', C, C) as {
      uid: string;
    };
    const coins = useProgressStore.getState().coins;
    // still under construction: the builder is busy
    expect(useProgressStore.getState().upgradeBuilding(uid)).toEqual({
      ok: false,
      error: 'builders',
    });
    const later = Date.now() + 3600 * 1000;
    expect(useProgressStore.getState().upgradeBuilding(uid, later).ok).toBe(true);
    expect(useProgressStore.getState().coins).toBeLessThan(coins);
    expect(useProgressStore.getState().moveBuilding(uid, 6, 6).ok).toBe(true);
    const before = useProgressStore.getState().coins;
    expect(useProgressStore.getState().sellBuilding(uid).ok).toBe(true);
    expect(useProgressStore.getState().coins).toBeGreaterThan(before);
    expect(useProgressStore.getState().kingdom.buildings).toHaveLength(0);
  });

  it('first building unlocks the Kingdom Founder achievement', () => {
    useProgressStore.getState().buildBuilding('garden', C, C);
    expect(useProgressStore.getState().achievements.kingdom_founder?.unlockedAt).not.toBeNull();
  });
});

describe('builders and construction jobs', () => {
  const T0 = 1_700_000_000_000;

  it('a new building is under construction until its time is up', () => {
    useProgressStore.setState({ kingdom: emptyKingdom(), coins: 1000, gems: 5, xp: 0 });
    const r = useProgressStore.getState().buildBuilding('small_house', C, C, T0);
    expect(r.ok).toBe(true);
    const k = useProgressStore.getState().kingdom;
    expect(k.buildings[0].job?.kind).toBe('build');
    expect(kingdomPoints(k)).toBe(0);
    expect(pendingCoins({ ...k.buildings[0] }, T0)).toBe(0);
    const done = settleJobs(k, T0 + getBuilding('small_house').buildSeconds * 1000);
    expect(done.buildings[0].job).toBeUndefined();
    expect(kingdomPoints(done)).toBe(getBuilding('small_house').points);
  });

  it('limits parallel work to the number of builders', () => {
    useProgressStore.setState({ kingdom: emptyKingdom(), coins: 5000, gems: 0, xp: 0 });
    const s = () => useProgressStore.getState();
    expect(builderCount(1)).toBe(2);
    expect(s().buildBuilding('garden', 5, 5, T0).ok).toBe(true);
    expect(s().buildBuilding('garden', 6, 5, T0).ok).toBe(true);
    expect(s().buildBuilding('garden', 7, 5, T0)).toEqual({ ok: false, error: 'builders' });
    expect(freeBuilders(s().kingdom, T0)).toBe(0);
    // after the work is done a builder is free again
    expect(s().buildBuilding('garden', 7, 5, T0 + 20_000).ok).toBe(true);
  });

  it('upgrades take time, add a level when finished and can be rushed with gems', () => {
    let k = place(emptyKingdom(), 'small_house', C, C, 'a');
    k = startJob(k, 'a', 'upgrade', T0);
    expect(k.buildings[0].level).toBe(1);
    expect(upgradeSeconds(k.buildings[0])).toBe(45);
    expect(settleJobs(k, T0 + 44_000).buildings[0].level).toBe(1);
    expect(settleJobs(k, T0 + 45_000).buildings[0].level).toBe(2);
    expect(finishGemCost(1000)).toBe(1);
    expect(finishGemCost(25 * 60 * 1000)).toBe(3);

    useProgressStore.setState({ kingdom: k, gems: 2 });
    expect(useProgressStore.getState().finishNow('a', T0 + 1000).ok).toBe(true);
    expect(useProgressStore.getState().gems).toBe(1);
    expect(useProgressStore.getState().kingdom.buildings[0].level).toBe(2);
    expect(useProgressStore.getState().finishNow('a', T0 + 1000).ok).toBe(false);
  });

  it('keeps construction jobs through save and load', () => {
    const k = startJob(place(emptyKingdom(), 'castle', 6, 6, 'c'), 'c', 'build', T0);
    const p = sanitizeProgress(JSON.parse(JSON.stringify({ kingdom: k })));
    expect(p.kingdom.buildings[0].job).toEqual({ kind: 'build', endsAt: T0 + 1_800_000 });
  });
});

describe('town hall limits and land expansion', () => {
  const T0 = 1_700_000_000_000;

  it('limits how many of a building you can own by Town Hall level', () => {
    let k = emptyKingdom();
    expect(townHallLevel(k)).toBe(1);
    expect(buildLimit(k, 'castle')).toBe(0);
    expect(buildLimit(k, 'small_house')).toBe(3);
    k = place(k, 'town_hall', 6, 6, 'th');
    expect(townHallLevel(k)).toBe(1);
    for (let i = 0; i < 2; i++) k = upgradeBuilding(k, 'th')!;
    expect(townHallLevel(k)).toBe(3);
    expect(buildLimit(k, 'castle')).toBe(0); // levels 1-3 are tier 1
    k = upgradeBuilding(k, 'th')!;
    expect(townHallLevel(k)).toBe(4);
    expect(buildLimit(k, 'modern_house')).toBe(2); // tier 2
    for (let i = 0; i < 3; i++) k = upgradeBuilding(k, 'th')!;
    expect(townHallLevel(k)).toBe(7);
    expect(buildLimit(k, 'castle')).toBe(1); // tier 3
    // a Town Hall still under construction does not count
    const building = startJob(place(emptyKingdom(), 'town_hall', 6, 6, 'th'), 'th', 'build', T0);
    expect(
      townHallLevel({ ...building, buildings: [{ ...building.buildings[0], level: 3 }] }),
    ).toBe(1);
  });

  it('refuses a building over the limit', () => {
    useProgressStore.setState({
      kingdom: emptyKingdom(),
      coins: 99999,
      gems: 0,
      xp: xpToReach(12),
    });
    const s = () => useProgressStore.getState();
    expect(s().buildBuilding('castle', 6, 6, T0)).toEqual({ ok: false, error: 'limit' });
    expect(s().buildBuilding('fountain', 5, 5, T0).ok).toBe(true);
    expect(s().buildBuilding('fountain', 8, 5, T0 + 1e6)).toEqual({ ok: false, error: 'limit' });
  });

  it('expands the land for coins when the kingdom level allows it', () => {
    let k = emptyKingdom();
    expect(landLevel(k)).toBe(1);
    expect(expandBlock(k)).toBe('kingdom_level');
    for (let i = 0; i < 6; i++)
      k = place(k, 'small_house', 5 + (i % 3), 5 + Math.floor(i / 3), 'h' + i);
    expect(expandBlock(k)).toBeNull();
    expect(expandCost(1)).toBe(150);
    expect(expandCost(2)).toBeGreaterThan(expandCost(1));
    expect(landLevel(expandLand(k))).toBe(2);

    useProgressStore.setState({ kingdom: k, coins: 100 });
    expect(useProgressStore.getState().expandLand()).toEqual({ ok: false, error: 'coins' });
    useProgressStore.setState({ coins: 1000 });
    expect(useProgressStore.getState().expandLand().ok).toBe(true);
    expect(useProgressStore.getState().coins).toBe(850);
    expect(landLevel(useProgressStore.getState().kingdom)).toBe(2);
  });

  it('old saves without a land value follow their kingdom level', () => {
    const houses = Array.from({ length: 6 }, (_, i) => ({
      uid: 'h' + i,
      type: 'small_house',
      col: 5 + (i % 3),
      row: 5 + Math.floor(i / 3),
      level: 1,
    }));
    const p = sanitizeProgress({ kingdom: { gridVersion: 2, theme: 'meadow', buildings: houses } });
    expect(p.kingdom.land).toBe(2);
  });
});

describe('walls, gates and guard towers', () => {
  it('walls are built instantly without using a builder and link to neighbours', () => {
    useProgressStore.setState({ kingdom: emptyKingdom(), coins: 1000, gems: 0, xp: 0 });
    const s = () => useProgressStore.getState();
    const now = 1_700_000_000_000;
    for (let i = 0; i < 4; i++) expect(s().buildBuilding('wall', 5 + i, 5, now).ok).toBe(true);
    expect(s().kingdom.buildings.every((b) => b.job === undefined)).toBe(true);
    expect(freeBuilders(s().kingdom, now)).toBe(2);
    expect(kingdomPoints(s().kingdom)).toBe(4);
    const [first, second, , last] = s().kingdom.buildings;
    expect(wallLinks(s().kingdom, first)).toBe(2); // east only
    expect(wallLinks(s().kingdom, second)).toBe(2 | 8); // east and west
    expect(wallLinks(s().kingdom, last)).toBe(8); // west only
  });

  it('upgrading a wall is instant and a guard tower is a normal timed build', () => {
    useProgressStore.setState({ kingdom: emptyKingdom(), coins: 1000, gems: 0, xp: xpToReach(5) });
    const s = () => useProgressStore.getState();
    const { uid } = s().buildBuilding('wall', 6, 6) as { uid: string };
    expect(s().upgradeBuilding(uid).ok).toBe(true);
    expect(s().kingdom.buildings[0].level).toBe(2);
    expect(s().kingdom.buildings[0].job).toBeUndefined();
    // the guard tower needs Town Hall level 2
    expect(s().buildBuilding('guard_tower', 7, 7)).toEqual({ ok: false, error: 'limit' });
  });
});

describe('ten-level buildings and builder huts', () => {
  const T0 = 1_700_000_000_000;

  it('Town Hall and Builder Hut have 10 levels, the rest keep 3', () => {
    expect(getBuilding('town_hall').maxLevel).toBe(10);
    expect(getBuilding('builders_hut').maxLevel).toBe(10);
    expect(getBuilding('castle').maxLevel).toBe(3);
    let k = place(emptyKingdom(), 'town_hall', 6, 6, 'th');
    let guard = 0;
    while (upgradeBuilding(k, 'th') && guard++ < 20) k = upgradeBuilding(k, 'th')!;
    expect(k.buildings[0].level).toBe(10);
    expect(upgradeCost(k.buildings[0])).toBeNull();
  });

  it('upgrade cost rises smoothly across the ten levels', () => {
    const costs = Array.from({ length: 9 }, (_, i) => upgradeCostAt('town_hall', i + 1));
    for (let i = 1; i < costs.length; i++) expect(costs[i]).toBeGreaterThan(costs[i - 1]);
    expect(costs[8] / costs[0]).toBeGreaterThan(6);
    expect(costs[8] / costs[0]).toBeLessThan(15);
  });

  it('each finished Builder Hut adds a builder', () => {
    let k = emptyKingdom();
    expect(totalBuilders(k, T0)).toBe(2);
    k = place(k, 'builders_hut', 6, 6, 'h1');
    expect(totalBuilders(k, T0)).toBe(3);
    // a hut still under construction does not count yet
    const building = startJob(place(emptyKingdom(), 'builders_hut', 6, 6, 'h1'), 'h1', 'build', T0);
    expect(totalBuilders(building, T0)).toBe(2);
    expect(totalBuilders(building, T0 + 61_000)).toBe(3);
  });

  it('saved levels above 3 survive only for ten-level buildings', () => {
    const p = sanitizeProgress({
      kingdom: {
        gridVersion: 2,
        buildings: [
          { uid: 'a', type: 'town_hall', col: 6, row: 6, level: 9 },
          { uid: 'b', type: 'castle', col: 9, row: 9, level: 9 },
        ],
      },
    });
    expect(p.kingdom.buildings.find((b) => b.uid === 'a')!.level).toBe(9);
    expect(p.kingdom.buildings.find((b) => b.uid === 'b')!.level).toBe(3);
  });
});

describe('residential buildings keep old saves working', () => {
  it('a Small House or Modern House saved at level 3 stays level 3 and can go on to 10', () => {
    const p = sanitizeProgress({
      kingdom: {
        gridVersion: 2,
        buildings: [
          { uid: 'a', type: 'small_house', col: 7, row: 7, level: 3 },
          { uid: 'b', type: 'modern_house', col: 8, row: 7, level: 2 },
          { uid: 'c', type: 'small_house', col: 9, row: 7, level: 99 },
        ],
      },
    });
    expect(p.kingdom.buildings.map((b) => b.level)).toEqual([3, 2, 10]);
    // the old 1x1 Modern House footprint is unchanged, so no neighbour is ever dropped
    expect(getBuilding('modern_house').w).toBe(1);
    expect(getBuilding('small_house').maxLevel).toBe(10);
    expect(getBuilding('modern_house').maxLevel).toBe(10);
    expect(getBuilding('royal_mansion').maxLevel).toBe(10);
  });

  it('all three live in the Residential shop category and cost rises with each level', () => {
    for (const id of ['small_house', 'modern_house', 'royal_mansion'] as const) {
      expect(getBuilding(id).category).toBe('residential');
      const costs = Array.from({ length: 9 }, (_, i) => upgradeCostAt(id, i + 1));
      for (let i = 1; i < costs.length; i++) expect(costs[i]).toBeGreaterThan(costs[i - 1]);
    }
  });
});

describe('batch 3: royal garden, fountain and windmill keep saved villages intact', () => {
  it('existing fountains and gardens keep their footprint, type and level', () => {
    expect(getBuilding('fountain').w).toBe(1);
    expect(getBuilding('fountain').h).toBe(1);
    expect(getBuilding('garden').w).toBe(1);
    expect(getBuilding('garden').maxLevel).toBe(3);
    const p = sanitizeProgress({
      kingdom: {
        gridVersion: 2,
        buildings: [
          { uid: 'f', type: 'fountain', col: 7, row: 7, level: 3 },
          { uid: 'g', type: 'garden', col: 8, row: 7, level: 2 },
          { uid: 'x', type: 'fountain', col: 6, row: 7, level: 99 },
        ],
      },
    });
    // nothing was dropped or moved; only the impossible level is clamped to the new ten-level cap
    expect(p.kingdom.buildings.map((b) => [b.uid, b.col, b.row, b.level])).toEqual([
      ['f', 7, 7, 3],
      ['g', 8, 7, 2],
      ['x', 6, 7, 10],
    ]);
  });

  it('new buildings are 2x2 and cannot overlap an old layout', () => {
    expect(getBuilding('royal_garden').w).toBe(2);
    expect(getBuilding('windmill').w).toBe(2);
    let k = place(emptyKingdom(), 'fountain', 6, 6, 'f');
    expect(placementError(k, 'royal_garden', 5, 5)).toBe('occupied');
    expect(placementError(k, 'windmill', 7, 7)).toBeNull();
    k = place(k, 'windmill', 7, 6, 'w');
    expect(k.buildings).toHaveLength(2);
  });

  it('categories, ten levels and rising costs', () => {
    expect(getBuilding('royal_garden').category).toBe('decoration');
    expect(getBuilding('fountain').category).toBe('decoration');
    expect(getBuilding('windmill').category).toBe('economy');
    for (const id of ['royal_garden', 'fountain', 'windmill'] as const) {
      expect(getBuilding(id).maxLevel).toBe(10);
      const costs = Array.from({ length: 9 }, (_, i) => upgradeCostAt(id, i + 1));
      for (let i = 1; i < costs.length; i++) expect(costs[i]).toBeGreaterThan(costs[i - 1]);
    }
  });

  it('the Windmill pays coins with the existing production system, slower than the Coin Mine', () => {
    const w = getBuilding('windmill').production!;
    const m = getBuilding('coin_mine').production!;
    expect(w).toHaveLength(10);
    for (let i = 1; i < w.length; i++) expect(w[i]).toBeGreaterThan(w[i - 1]);
    w.forEach((rate, i) => expect(rate).toBeLessThan(m[i]));
    const k = place(emptyKingdom(), 'windmill', 6, 6, 'w');
    expect(pendingCoins(k.buildings[0], NOW + 3600 * 1000)).toBe(w[0]);
  });

  it('translations exist in every supported language', () => {
    for (const lang of ['en', 'es', 'fr', 'de'] as const) {
      for (const id of ['royal_garden', 'windmill', 'fountain'] as const) {
        const key = `bld_${id}` as Parameters<typeof translate>[1];
        expect(translate(lang, key).length).toBeGreaterThan(2);
      }
    }
    expect(translate('de', 'bld_windmill')).toBe('Windmühle');
    expect(translate('es', 'bld_royal_garden')).toBe('Jardín real');
  });
});

describe('final batch: market, library, puzzle tower and royal castle', () => {
  it('existing Puzzle Tower and Castle keep their footprints and saved levels', () => {
    expect(getBuilding('puzzle_tower').w).toBe(1);
    expect(getBuilding('puzzle_tower').h).toBe(1);
    expect(getBuilding('castle').w).toBe(2);
    expect(getBuilding('castle').maxLevel).toBe(3);
    const p = sanitizeProgress({
      kingdom: {
        gridVersion: 2,
        buildings: [
          { uid: 'p', type: 'puzzle_tower', col: 7, row: 7, level: 3 },
          { uid: 'c', type: 'castle', col: 8, row: 7, level: 3 },
          { uid: 'q', type: 'puzzle_tower', col: 6, row: 7, level: 99 },
        ],
      },
    });
    expect(p.kingdom.buildings.map((b) => [b.uid, b.col, b.row, b.level])).toEqual([
      ['p', 7, 7, 3],
      ['c', 8, 7, 3],
      ['q', 6, 7, 10],
    ]);
  });

  it('every new building has 10 levels, a sensible footprint and rising costs', () => {
    const expected = { market: 2, library: 2, royal_castle: 3, puzzle_tower: 1 } as const;
    for (const [id, size] of Object.entries(expected)) {
      const def = getBuilding(id as keyof typeof expected);
      expect(def.maxLevel).toBe(10);
      expect(def.w).toBe(size);
      expect(def.h).toBe(size);
      const costs = Array.from({ length: 9 }, (_, i) => upgradeCostAt(def.id, i + 1));
      for (let i = 1; i < costs.length; i++) expect(costs[i]).toBeGreaterThan(costs[i - 1]);
    }
  });

  it('reuses existing shop categories (no new category was needed)', () => {
    expect(getBuilding('market').category).toBe('economy');
    expect(getBuilding('library').category).toBe('special');
    expect(getBuilding('puzzle_tower').category).toBe('special');
    expect(getBuilding('royal_castle').category).toBe('kingdom');
  });

  it('the Royal Castle is a 3x3 landmark worth a lot of kingdom points and fits the start land', () => {
    expect(getBuilding('royal_castle').points).toBeGreaterThanOrEqual(40);
    expect(validAnchors(emptyKingdom(), 'royal_castle').size).toBeGreaterThan(0);
    let k = place(emptyKingdom(), 'royal_castle', 4, 4, 'rc');
    for (let i = 0; i < 9; i++) k = upgradeBuilding(k, 'rc')!;
    expect(k.buildings[0].level).toBe(10);
    expect(kingdomPoints(k)).toBe(getBuilding('royal_castle').points * 10);
    // a 3x3 footprint blocks neighbours but never moves them
    expect(placementError(k, 'small_house', 6, 6)).toBe('occupied');
    expect(placementError(k, 'small_house', 7, 7)).toBeNull();
  });

  it('the Market pays coins with the existing production system', () => {
    const rates = getBuilding('market').production!;
    expect(rates).toHaveLength(10);
    for (let i = 1; i < rates.length; i++) expect(rates[i]).toBeGreaterThan(rates[i - 1]);
    const k = place(emptyKingdom(), 'market', 6, 6, 'm');
    expect(pendingCoins(k.buildings[0], NOW + 3600 * 1000)).toBe(rates[0]);
  });

  it('names are translated in English, Spanish, French and German', () => {
    for (const lang of ['en', 'es', 'fr', 'de'] as const) {
      for (const id of ['market', 'library', 'royal_castle'] as const) {
        expect(
          translate(lang, `bld_${id}` as Parameters<typeof translate>[1]).length,
        ).toBeGreaterThan(2);
      }
    }
    expect(translate('fr', 'bld_royal_castle')).toBe('Château royal');
    expect(translate('de', 'bld_library')).toBe('Bibliothek');
  });
});
