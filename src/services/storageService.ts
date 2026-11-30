import AsyncStorage from '@react-native-async-storage/async-storage';
import { GameConfig } from '../constants/gameConfig';
import { TOTAL_LEVELS } from '../constants/levels';
import {
  BUILDINGS,
  MAX_BUILDING_LEVEL,
  THEMES as KINGDOM_THEMES,
  type BuildingType,
  type KingdomTheme,
} from '../constants/buildings';
import { MISSIONS } from '../constants/missions';
import { AVATAR_COLORS } from '../constants/progression';
import {
  GRID,
  GRID_VERSION,
  LAND_SIZE,
  LEGACY_GRID,
  emptyKingdom,
  footprint,
  kingdomLevel,
} from '../engine/kingdomEngine';
import { emptyMissions, refreshMissions } from '../engine/missionEngine';
import { validateUsername } from './usernameService';
import type { LevelResult } from '../types/level.types';
import type {
  EndlessRun,
  LanguageCode,
  ProgressData,
  Settings,
  ThemeMode,
} from '../types/user.types';

export const defaultSettings: Settings = {
  sound: true,
  music: true,
  vibration: true,
  theme: 'dark',
  language: 'en',
};

export function createDefaultProgress(): ProgressData {
  return {
    version: 1,
    playerName: 'Player',
    usernameLocked: false,
    coins: 50,
    gems: 0,
    xp: 0,
    totalCoinsEarned: 0,
    avatar: 0,
    noHintSolves: 0,
    missions: emptyMissions(),
    kingdom: emptyKingdom(),
    trophies: 0,
    battles: [],
    totalPlaytime: 0,
    totalMoves: 0,
    totalPuzzlesSolved: 0,
    hintsUsed: 0,
    unlockedLevel: 1,
    completed: {},
    endless: { highScore: 0, longestStreak: 0, bestRound: 0 },
    endlessRuns: [],
    achievements: {},
    dailyCompleted: [],
    dailyStreak: 0,
    lastDailyDate: null,
    onboardingDone: false,
  };
}

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

function num(v: unknown, fallback: number, min = 0, max = Number.MAX_SAFE_INTEGER): number {
  if (typeof v !== 'number' || !Number.isFinite(v)) return fallback;
  return Math.min(max, Math.max(min, v));
}

function int(v: unknown, fallback: number, min = 0, max = Number.MAX_SAFE_INTEGER): number {
  return Math.round(num(v, fallback, min, max));
}

function sanitizeLevelResult(v: unknown): LevelResult | null {
  if (!isObject(v)) return null;
  const stars = int(v.stars, 0, 0, 3);
  if (stars < 1) return null;
  return {
    stars: stars as 1 | 2 | 3,
    score: int(v.score, 0),
    moves: int(v.moves, 0),
    timeSeconds: num(v.timeSeconds, 0),
  };
}

function sanitizeRuns(v: unknown): EndlessRun[] {
  if (!Array.isArray(v)) return [];
  const runs: EndlessRun[] = [];
  for (const r of v) {
    if (!isObject(r)) continue;
    runs.push({
      score: int(r.score, 0),
      round: int(r.round, 1, 1),
      streak: int(r.streak, 0),
      date: typeof r.date === 'string' ? r.date.slice(0, 10) : '',
    });
  }
  return runs.sort((a, b) => b.score - a.score).slice(0, 10);
}

function sanitizeMissionEntries(
  raw: unknown,
  period: 'daily' | 'weekly',
): Record<string, { progress: number; claimed: boolean }> {
  const src = isObject(raw) ? raw : {};
  const out: Record<string, { progress: number; claimed: boolean }> = {};
  for (const m of MISSIONS) {
    if (m.period !== period) continue;
    const e = isObject(src[m.id]) ? (src[m.id] as Record<string, unknown>) : {};
    out[m.id] = { progress: int(e.progress, 0, 0, m.target), claimed: e.claimed === true };
  }
  return out;
}

/** Drops invalid / overlapping buildings; keeps everything that is valid. */
export function sanitizeKingdom(raw: unknown): ProgressData['kingdom'] {
  const base = emptyKingdom();
  if (!isObject(raw)) return base;
  const theme = KINGDOM_THEMES.some((t) => t.id === raw.theme)
    ? (raw.theme as KingdomTheme)
    : base.theme;
  const buildings: ProgressData['kingdom']['buildings'] = [];
  const taken = new Set<string>();
  const uids = new Set<string>();
  // Old saves used a 7x7 board centred in the new 15x15 one.
  const shift = raw.gridVersion === GRID_VERSION ? 0 : Math.floor((GRID - LEGACY_GRID) / 2);
  if (Array.isArray(raw.buildings)) {
    for (const item of raw.buildings.slice(0, GRID * GRID)) {
      if (!isObject(item)) continue;
      const def = BUILDINGS.find((d) => d.id === item.type);
      if (!def || typeof item.uid !== 'string' || uids.has(item.uid)) continue;
      const col = int(item.col, -1, -1, GRID) + (item.col === undefined ? 0 : shift);
      const row = int(item.row, -1, -1, GRID) + (item.row === undefined ? 0 : shift);
      const cells = footprint(def.id as BuildingType, col, row);
      const inside = cells.every((c) => c.col >= 0 && c.row >= 0 && c.col < GRID && c.row < GRID);
      if (!inside || cells.some((c) => taken.has(`${c.col},${c.row}`))) continue;
      cells.forEach((c) => taken.add(`${c.col},${c.row}`));
      uids.add(item.uid);
      buildings.push({
        uid: item.uid.slice(0, 40),
        type: def.id,
        col,
        row,
        level: int(item.level, 1, 1, MAX_BUILDING_LEVEL),
        flip: item.flip === true,
        collectedAt: num(item.collectedAt, Date.now(), 0),
        ...(isObject(item.job) && (item.job.kind === 'build' || item.job.kind === 'upgrade')
          ? { job: { kind: item.job.kind, endsAt: num(item.job.endsAt, 0, 0) } }
          : {}),
      });
    }
  }
  const derived = kingdomLevel({ theme, buildings }).level;
  return {
    theme,
    buildings,
    gridVersion: GRID_VERSION,
    land: int(raw.land, derived, 1, LAND_SIZE.length),
  };
}

export function sanitizeBattles(raw: unknown): ProgressData['battles'] {
  if (!Array.isArray(raw)) return [];
  const out: ProgressData['battles'] = [];
  for (const item of raw.slice(0, 20)) {
    if (!isObject(item) || typeof item.id !== 'string') continue;
    out.push({
      id: item.id.slice(0, 40),
      at: num(item.at, 0, 0),
      level: int(item.level, 1, 1),
      rival: typeof item.rival === 'string' ? item.rival.slice(0, 24) : '?',
      rivalTime: num(item.rivalTime, 0, 0),
      yourTime: item.yourTime === null ? null : num(item.yourTime, 0, 0),
      won: item.won === true,
      delta: int(item.delta, 0, -1000, 1000),
    });
  }
  return out;
}

export function sanitizeMissions(raw: unknown): ProgressData['missions'] {
  const base = emptyMissions();
  if (!isObject(raw)) return base;
  const state = {
    dailyKey: typeof raw.dailyKey === 'string' ? raw.dailyKey : base.dailyKey,
    weeklyKey: typeof raw.weeklyKey === 'string' ? raw.weeklyKey : base.weeklyKey,
    daily: sanitizeMissionEntries(raw.daily, 'daily'),
    weekly: sanitizeMissionEntries(raw.weekly, 'weekly'),
  };
  return refreshMissions(state);
}

/** Validates arbitrary parsed JSON into a safe ProgressData, filling defaults for anything bad. */
export function sanitizeProgress(raw: unknown): ProgressData {
  const d = createDefaultProgress();
  if (!isObject(raw)) return d;

  const completed: Record<string, LevelResult> = {};
  if (isObject(raw.completed)) {
    for (const [key, value] of Object.entries(raw.completed)) {
      const level = Number(key);
      if (!Number.isInteger(level) || level < 1 || level > TOTAL_LEVELS) continue;
      const result = sanitizeLevelResult(value);
      if (result) completed[String(level)] = result;
    }
  }
  const highestCompleted = Math.max(0, ...Object.keys(completed).map(Number));
  const unlockedLevel = Math.min(
    TOTAL_LEVELS,
    Math.max(int(raw.unlockedLevel, 1, 1, TOTAL_LEVELS), highestCompleted + 1, 1),
  );

  const endlessRaw = isObject(raw.endless) ? raw.endless : {};
  const achievements: ProgressData['achievements'] = {};
  if (isObject(raw.achievements)) {
    for (const [id, value] of Object.entries(raw.achievements)) {
      if (!isObject(value)) continue;
      achievements[id] = {
        progress: num(value.progress, 0),
        unlockedAt: typeof value.unlockedAt === 'number' ? value.unlockedAt : null,
      };
    }
  }

  return {
    version: 1,
    playerName:
      typeof raw.playerName === 'string' && raw.playerName.trim()
        ? raw.playerName.trim().slice(0, 16)
        : d.playerName,
    usernameLocked:
      raw.usernameLocked === true && validateUsername(String(raw.playerName ?? '')) === null,
    coins: int(raw.coins, d.coins),
    gems: int(raw.gems, 0),
    xp: int(raw.xp, 0),
    totalCoinsEarned: int(raw.totalCoinsEarned, 0),
    avatar: int(raw.avatar, 0, 0, AVATAR_COLORS.length - 1),
    noHintSolves: int(raw.noHintSolves, 0),
    missions: sanitizeMissions(raw.missions),
    kingdom: sanitizeKingdom(raw.kingdom),
    trophies: int(raw.trophies, 0),
    battles: sanitizeBattles(raw.battles),
    totalPlaytime: num(raw.totalPlaytime, 0),
    totalMoves: int(raw.totalMoves, 0),
    totalPuzzlesSolved: int(raw.totalPuzzlesSolved, 0),
    hintsUsed: int(raw.hintsUsed, 0),
    unlockedLevel,
    completed,
    endless: {
      highScore: int(endlessRaw.highScore, 0),
      longestStreak: int(endlessRaw.longestStreak, 0),
      bestRound: int(endlessRaw.bestRound, 0),
    },
    endlessRuns: sanitizeRuns(raw.endlessRuns),
    achievements,
    dailyCompleted: Array.isArray(raw.dailyCompleted)
      ? raw.dailyCompleted
          .filter((x): x is string => typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x))
          .slice(-60)
      : [],
    dailyStreak: int(raw.dailyStreak, 0),
    lastDailyDate:
      typeof raw.lastDailyDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.lastDailyDate)
        ? raw.lastDailyDate
        : null,
    onboardingDone: raw.onboardingDone === true,
  };
}

const THEMES: ThemeMode[] = ['light', 'dark', 'system'];
const LANGUAGES: LanguageCode[] = ['en', 'es', 'fr', 'de'];

export function sanitizeSettings(raw: unknown): Settings {
  const d = defaultSettings;
  if (!isObject(raw)) return { ...d };
  return {
    sound: typeof raw.sound === 'boolean' ? raw.sound : d.sound,
    music: typeof raw.music === 'boolean' ? raw.music : d.music,
    vibration: typeof raw.vibration === 'boolean' ? raw.vibration : d.vibration,
    theme: THEMES.includes(raw.theme as ThemeMode) ? (raw.theme as ThemeMode) : d.theme,
    language: LANGUAGES.includes(raw.language as LanguageCode)
      ? (raw.language as LanguageCode)
      : d.language,
  };
}

async function readJson(key: string): Promise<unknown> {
  try {
    const text = await AsyncStorage.getItem(key);
    if (text == null) return null;
    return JSON.parse(text);
  } catch (error) {
    console.warn(`[storage] could not read "${key}", using defaults`, error);
    return null;
  }
}

async function writeJson(key: string, value: unknown): Promise<boolean> {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    console.warn(`[storage] could not write "${key}"`, error);
    return false;
  }
}

export const storageService = {
  async loadProgress(): Promise<ProgressData> {
    return sanitizeProgress(await readJson(GameConfig.storageKeys.progress));
  },
  saveProgress(progress: ProgressData): Promise<boolean> {
    return writeJson(GameConfig.storageKeys.progress, progress);
  },
  async loadSettings(): Promise<Settings> {
    return sanitizeSettings(await readJson(GameConfig.storageKeys.settings));
  },
  saveSettings(settings: Settings): Promise<boolean> {
    return writeJson(GameConfig.storageKeys.settings, settings);
  },
  async clearProgress(): Promise<void> {
    try {
      await AsyncStorage.removeItem(GameConfig.storageKeys.progress);
    } catch (error) {
      console.warn('[storage] could not clear progress', error);
    }
  },
};
