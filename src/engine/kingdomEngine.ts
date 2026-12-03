import {
  BUILD_LIMITS,
  CONNECTS_WALLS,
  MAX_BUILDING_LEVEL,
  getBuilding,
  type BuildingType,
  type KingdomTheme,
} from '../constants/buildings';
import type { KingdomState, PlacedBuilding } from '../types/user.types';

/** The village is a GRID x GRID board of tiles; land is unlocked from the centre outwards. */
export const GRID = 15;
/** Saves made before the 15x15 map used a 7x7 board; their tiles are shifted by this much. */
export const LEGACY_GRID = 7;
export const GRID_VERSION = 2;

/** Kingdom points needed to reach each kingdom level (index 0 = level 1). */
export const KINGDOM_LEVEL_POINTS = [0, 25, 80, 180, 320, 520, 800, 1200, 1800, 2600];
/** Side length of the unlocked land square for each kingdom level. */
export const LAND_SIZE = [6, 7, 8, 9, 10, 11, 12, 13, 14, 15];

export const FACTORY_CAP_HOURS = 4;
/** Cost growth per level for the ten-level buildings (was 1.32 before the economy rebalance). */
export const UPGRADE_GROWTH = 1.34;
const HOUR_MS = 3600 * 1000;

export function emptyKingdom(): KingdomState {
  return { theme: 'meadow', buildings: [], gridVersion: GRID_VERSION, land: 1 };
}

export function kingdomPoints(k: KingdomState): number {
  // a building that is still being constructed does not count yet
  return k.buildings.reduce(
    (sum, b) => sum + (b.job?.kind === 'build' ? 0 : getBuilding(b.type).points * b.level),
    0,
  );
}

export interface KingdomLevelInfo {
  level: number;
  points: number;
  /** Points needed for the next level (null at max level). */
  nextAt: number | null;
  /** 0..1 progress towards the next level. */
  progress: number;
}

export function kingdomLevel(k: KingdomState): KingdomLevelInfo {
  const points = kingdomPoints(k);
  let level = 1;
  for (let i = 0; i < KINGDOM_LEVEL_POINTS.length; i++) {
    if (points >= KINGDOM_LEVEL_POINTS[i]) level = i + 1;
  }
  const maxed = level >= KINGDOM_LEVEL_POINTS.length;
  const base = KINGDOM_LEVEL_POINTS[level - 1];
  const next = maxed ? null : KINGDOM_LEVEL_POINTS[level];
  return {
    level,
    points,
    nextAt: next,
    progress: next === null ? 1 : (points - base) / (next - base),
  };
}

/** Land level the player has bought; older saves without one follow the kingdom level. */
export function landLevel(k: KingdomState): number {
  return Math.min(LAND_SIZE.length, Math.max(1, k.land ?? kingdomLevel(k).level));
}

/** Coins to enlarge the land from level `land` to the next one. */
export function expandCost(land: number): number {
  // about 33% above the old 75 * l * (l + 1) at the first step, about 50% above at the last
  return Math.round((100 * land * (land + 1) * (1 + 0.015 * (land - 1))) / 10) * 10;
}

export type ExpandBlock = 'max' | 'kingdom_level' | null;

/** Why the land can not grow now (max size, or kingdom level too low), or null if it can. */
export function expandBlock(k: KingdomState): ExpandBlock {
  const land = landLevel(k);
  if (land >= LAND_SIZE.length) return 'max';
  if (kingdomLevel(k).level < land + 1) return 'kingdom_level';
  return null;
}

export function expandLand(k: KingdomState): KingdomState {
  return { ...k, land: Math.min(LAND_SIZE.length, landLevel(k) + 1) };
}

/** Town Hall level (1..10): that of a finished Town Hall, or 1 if there is none yet. */
export function townHallLevel(k: KingdomState): number {
  let level = 1;
  for (const b of k.buildings) {
    if (b.type === 'town_hall' && b.job?.kind !== 'build') level = Math.max(level, b.level);
  }
  return level;
}

/** Town Hall levels 1-3, 4-6 and 7-10 open build-limit tiers 1, 2 and 3. */
export function townHallTier(k: KingdomState): 1 | 2 | 3 {
  const l = townHallLevel(k);
  return l <= 3 ? 1 : l <= 6 ? 2 : 3;
}

/** How many of this building the Town Hall allows. */
export function buildLimit(k: KingdomState, type: BuildingType): number {
  return BUILD_LIMITS[type][townHallTier(k) - 1];
}

/** Lowest Town Hall level that allows at least one (0 if none does). */
export function townHallNeeded(type: BuildingType): number {
  const i = BUILD_LIMITS[type].findIndex((n) => n > 0);
  return i < 0 ? 0 : i + 1;
}

export function landSize(level: number): number {
  return LAND_SIZE[Math.min(LAND_SIZE.length, Math.max(1, level)) - 1];
}

/** True when the tile is part of the unlocked land for this kingdom level. */
export function isLandUnlocked(level: number, col: number, row: number): boolean {
  const size = landSize(level);
  const off = Math.floor((GRID - size) / 2);
  return col >= off && col < off + size && row >= off && row < off + size;
}

export function footprint(
  type: BuildingType,
  col: number,
  row: number,
): { col: number; row: number }[] {
  const def = getBuilding(type);
  const cells: { col: number; row: number }[] = [];
  for (let dc = 0; dc < def.w; dc++) {
    for (let dr = 0; dr < def.h; dr++) cells.push({ col: col + dc, row: row + dr });
  }
  return cells;
}

export type PlaceError = 'out_of_bounds' | 'locked_land' | 'occupied';

/** Why a building can't stand at (col,row), or null if it can. Ignores `ignoreUid` (when moving). */
export function placementError(
  k: KingdomState,
  type: BuildingType,
  col: number,
  row: number,
  ignoreUid?: string,
): PlaceError | null {
  const level = landLevel(k);
  const occupied = new Set<string>();
  for (const b of k.buildings) {
    if (b.uid === ignoreUid) continue;
    for (const c of footprint(b.type, b.col, b.row)) occupied.add(`${c.col},${c.row}`);
  }
  for (const c of footprint(type, col, row)) {
    if (c.col < 0 || c.row < 0 || c.col >= GRID || c.row >= GRID) return 'out_of_bounds';
    if (!isLandUnlocked(level, c.col, c.row)) return 'locked_land';
    if (occupied.has(`${c.col},${c.row}`)) return 'occupied';
  }
  return null;
}

/** All top-left tiles where a building of this type could be placed right now. */
export function validAnchors(k: KingdomState, type: BuildingType, ignoreUid?: string): Set<string> {
  const out = new Set<string>();
  for (let col = 0; col < GRID; col++) {
    for (let row = 0; row < GRID; row++) {
      if (placementError(k, type, col, row, ignoreUid) === null) out.add(`${col},${row}`);
    }
  }
  return out;
}

export function hasSpaceFor(k: KingdomState, type: BuildingType): boolean {
  return validAnchors(k, type).size > 0;
}

export function placeBuilding(
  k: KingdomState,
  type: BuildingType,
  col: number,
  row: number,
  uid: string,
  now: number,
): { state: KingdomState } | { error: PlaceError } {
  const error = placementError(k, type, col, row);
  if (error) return { error };
  const b: PlacedBuilding = { uid, type, col, row, level: 1, flip: false, collectedAt: now };
  return { state: { ...k, buildings: [...k.buildings, b] } };
}

export function moveBuilding(
  k: KingdomState,
  uid: string,
  col: number,
  row: number,
): { state: KingdomState } | { error: PlaceError | 'missing' } {
  const b = k.buildings.find((x) => x.uid === uid);
  if (!b) return { error: 'missing' };
  const error = placementError(k, b.type, col, row, uid);
  if (error) return { error };
  return {
    state: { ...k, buildings: k.buildings.map((x) => (x.uid === uid ? { ...x, col, row } : x)) },
  };
}

export function flipBuilding(k: KingdomState, uid: string): KingdomState {
  return { ...k, buildings: k.buildings.map((x) => (x.uid === uid ? { ...x, flip: !x.flip } : x)) };
}

/** Coins to go from `level` to `level + 1` for this building type. */
export function upgradeCostAt(type: BuildingType, level: number): number {
  const def = getBuilding(type);
  if (def.maxLevel <= MAX_BUILDING_LEVEL)
    return level === 1 ? Math.round(def.upgradeCoins * 0.6) : def.upgradeCoins;
  // ten-level buildings: a smooth curve, about 10x more expensive at the last step than the first
  return Math.round(def.upgradeCoins * 0.6 * UPGRADE_GROWTH ** (level - 1));
}

/** Coins to upgrade to the next level, or null at max level. */
export function upgradeCost(b: PlacedBuilding): number | null {
  if (b.level >= getBuilding(b.type).maxLevel) return null;
  return upgradeCostAt(b.type, b.level);
}

export function upgradeBuilding(k: KingdomState, uid: string): KingdomState | null {
  const b = k.buildings.find((x) => x.uid === uid);
  if (!b || b.level >= getBuilding(b.type).maxLevel) return null;
  return {
    ...k,
    buildings: k.buildings.map((x) => (x.uid === uid ? { ...x, level: x.level + 1 } : x)),
  };
}

/** Coins invested in a building (build + upgrades). */
export function invested(b: PlacedBuilding): number {
  const def = getBuilding(b.type);
  let total = def.cost.coins;
  for (let l = 1; l < b.level; l++) total += upgradeCostAt(b.type, l);
  return total;
}

/** Selling refunds half of the invested coins (gems are not refunded). */
export function sellRefund(b: PlacedBuilding): number {
  return Math.floor(invested(b) / 2);
}

export function removeBuilding(k: KingdomState, uid: string): KingdomState {
  return { ...k, buildings: k.buildings.filter((x) => x.uid !== uid) };
}

export function setTheme(k: KingdomState, theme: KingdomTheme): KingdomState {
  return { ...k, theme };
}

/** Coins waiting in a Coin Factory (capped at FACTORY_CAP_HOURS of production). */
export function pendingCoins(b: PlacedBuilding, now: number): number {
  const rates = getBuilding(b.type).production;
  if (!rates || b.job?.kind === 'build') return 0;
  const hours = Math.min(FACTORY_CAP_HOURS, Math.max(0, (now - b.collectedAt) / HOUR_MS));
  return Math.floor(hours * rates[b.level - 1]);
}

export function totalPending(k: KingdomState, now: number): number {
  return k.buildings.reduce((sum, b) => sum + pendingCoins(b, now), 0);
}

/** Collects every factory. Timer restarts for factories that paid out. */
export function collectAll(k: KingdomState, now: number): { state: KingdomState; coins: number } {
  let coins = 0;
  const buildings = k.buildings.map((b) => {
    const p = pendingCoins(b, now);
    if (p <= 0) return b;
    coins += p;
    return { ...b, collectedAt: now };
  });
  return { state: { ...k, buildings }, coins };
}

/** Which sides of a wall piece touch another wall piece: bit 1 = north, 2 = east, 4 = south, 8 = west. */
export function wallLinks(k: KingdomState, b: PlacedBuilding): number {
  const wallAt = new Set(
    k.buildings.filter((x) => CONNECTS_WALLS.includes(x.type)).map((x) => `${x.col},${x.row}`),
  );
  let mask = 0;
  if (wallAt.has(`${b.col},${b.row - 1}`)) mask |= 1;
  if (wallAt.has(`${b.col + 1},${b.row}`)) mask |= 2;
  if (wallAt.has(`${b.col},${b.row + 1}`)) mask |= 4;
  if (wallAt.has(`${b.col - 1},${b.row}`)) mask |= 8;
  return mask;
}

export function ownedCount(k: KingdomState, type: BuildingType): number {
  return k.buildings.filter((b) => b.type === type).length;
}

// ---- builders and construction jobs

/** Number of builders for a kingdom level. */
export function builderCount(level: number): number {
  return level >= 10 ? 5 : level >= 7 ? 4 : level >= 4 ? 3 : 2;
}

/** Seconds an upgrade takes: grows with the level being left behind. */
export function upgradeSeconds(b: PlacedBuilding): number {
  return Math.round(getBuilding(b.type).buildSeconds * 1.5 * b.level);
}

/** Gems needed to finish a job right now (1 per started 10 minutes). */
export function finishGemCost(remainingMs: number): number {
  return Math.max(1, Math.ceil(remainingMs / (10 * 60 * 1000)));
}

/** True while a builder is still working on the building. */
export function isUnderJob(b: PlacedBuilding, now: number): boolean {
  return !!b.job && b.job.endsAt > now;
}

export function busyBuilders(k: KingdomState, now: number): number {
  return k.buildings.filter((b) => isUnderJob(b, now)).length;
}

/** Completes every job whose time is up (upgrades add a level). Returns the same object if nothing changed. */
export function settleJobs(k: KingdomState, now: number): KingdomState {
  if (!k.buildings.some((b) => b.job && b.job.endsAt <= now)) return k;
  return {
    ...k,
    buildings: k.buildings.map((b) => {
      if (!b.job || b.job.endsAt > now) return b;
      const { job, ...rest } = b;
      return job.kind === 'upgrade'
        ? { ...rest, level: Math.min(getBuilding(b.type).maxLevel, b.level + 1) }
        : rest;
    }),
  };
}

/** All builders: the kingdom's own plus one per finished Builder's Hut. */
export function totalBuilders(k: KingdomState, now: number): number {
  const settled = settleJobs(k, now);
  const huts = settled.buildings.filter(
    (b) => b.type === 'builders_hut' && b.job?.kind !== 'build',
  ).length;
  return builderCount(kingdomLevel(settled).level) + huts;
}

export function freeBuilders(k: KingdomState, now: number): number {
  const settled = settleJobs(k, now);
  return totalBuilders(settled, now) - busyBuilders(settled, now);
}

/** Puts a builder on a building. */
export function startJob(
  k: KingdomState,
  uid: string,
  kind: 'build' | 'upgrade',
  now: number,
): KingdomState {
  return {
    ...k,
    buildings: k.buildings.map((b) => {
      if (b.uid !== uid) return b;
      const seconds = kind === 'build' ? getBuilding(b.type).buildSeconds : upgradeSeconds(b);
      // instant work (walls): no builder is needed
      if (seconds <= 0) {
        return kind === 'upgrade'
          ? { ...b, level: Math.min(getBuilding(b.type).maxLevel, b.level + 1) }
          : b;
      }
      return { ...b, job: { kind, endsAt: now + seconds * 1000 } };
    }),
  };
}

/** Finishes a job immediately (used when paying gems). */
export function finishJob(k: KingdomState, uid: string, now: number): KingdomState {
  return settleJobs(
    {
      ...k,
      buildings: k.buildings.map((b) =>
        b.uid === uid && b.job ? { ...b, job: { ...b.job, endsAt: now } } : b,
      ),
    },
    now,
  );
}
