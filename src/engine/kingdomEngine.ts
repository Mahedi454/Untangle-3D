import {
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
const HOUR_MS = 3600 * 1000;

export function emptyKingdom(): KingdomState {
  return { theme: 'meadow', buildings: [], gridVersion: GRID_VERSION };
}

export function kingdomPoints(k: KingdomState): number {
  return k.buildings.reduce((sum, b) => sum + getBuilding(b.type).points * b.level, 0);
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
  const level = kingdomLevel(k).level;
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

/** Coins to upgrade to the next level, or null at max level. */
export function upgradeCost(b: PlacedBuilding): number | null {
  if (b.level >= MAX_BUILDING_LEVEL) return null;
  const base = getBuilding(b.type).upgradeCoins;
  return b.level === 1 ? Math.round(base * 0.6) : base;
}

export function upgradeBuilding(k: KingdomState, uid: string): KingdomState | null {
  const b = k.buildings.find((x) => x.uid === uid);
  if (!b || b.level >= MAX_BUILDING_LEVEL) return null;
  return {
    ...k,
    buildings: k.buildings.map((x) => (x.uid === uid ? { ...x, level: x.level + 1 } : x)),
  };
}

/** Coins invested in a building (build + upgrades). */
export function invested(b: PlacedBuilding): number {
  const def = getBuilding(b.type);
  let total = def.cost.coins;
  for (let l = 1; l < b.level; l++)
    total += l === 1 ? Math.round(def.upgradeCoins * 0.6) : def.upgradeCoins;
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
  if (!rates) return 0;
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

export function ownedCount(k: KingdomState, type: BuildingType): number {
  return k.buildings.filter((b) => b.type === type).length;
}
