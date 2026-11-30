import {
  BUILDINGS,
  MAX_BUILDING_LEVEL,
  getBuilding,
  type BuildingType,
} from '../src/constants/buildings';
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
    let k = place();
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
          { uid: 'a', type: 'small_house', col: 7, row: 7, level: 9, flip: true },
          { uid: 'b', type: 'small_house', col: 7, row: 7 },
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
    const hall = upgradeBuilding(place(emptyKingdom(), 'town_hall', 8, 8, 'th'), 'th')!;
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
    k = upgradeBuilding(k, 'th')!;
    k = upgradeBuilding(k, 'th')!;
    expect(townHallLevel(k)).toBe(3);
    expect(buildLimit(k, 'castle')).toBe(1);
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
