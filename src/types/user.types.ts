import type { BuildingType, KingdomTheme } from '../constants/buildings';
import type { LevelResult } from './level.types';

export type ThemeMode = 'light' | 'dark' | 'system';
export type LanguageCode = 'en' | 'es' | 'fr' | 'de';

export interface Settings {
  sound: boolean;
  music: boolean;
  vibration: boolean;
  theme: ThemeMode;
  language: LanguageCode;
}

export interface AchievementProgress {
  [achievementId: string]: { progress: number; unlockedAt: number | null };
}

export interface EndlessStats {
  highScore: number;
  longestStreak: number;
  bestRound: number;
}

export interface EndlessRun {
  score: number;
  round: number;
  streak: number;
  date: string;
}

export interface PlacedBuilding {
  uid: string;
  type: BuildingType;
  /** Top-left tile of the footprint. */
  col: number;
  row: number;
  level: number;
  /** Mirrors the building (rotation). */
  flip: boolean;
  /** Coin Factory: when it last paid out (ms since epoch). */
  collectedAt: number;
  /** A construction or upgrade in progress; a builder is busy until endsAt (ms since epoch). */
  job?: { kind: 'build' | 'upgrade'; endsAt: number };
}

/** One finished puzzle battle (the 20 most recent are kept). */
export interface BattleRecord {
  id: string;
  at: number;
  level: number;
  rival: string;
  /** Seconds the rival needed. */
  rivalTime: number;
  /** Your solve time, or null if time ran out. */
  yourTime: number | null;
  won: boolean;
  /** Trophies gained or lost. */
  delta: number;
}

export interface KingdomState {
  theme: KingdomTheme;
  buildings: PlacedBuilding[];
  /** Map layout version (2 = 15x15). Older saves are migrated when loaded. */
  gridVersion?: number;
  /** Land level bought so far (1 = starting clearing). Older saves derive it from points. */
  land?: number;
}

export interface MissionEntry {
  progress: number;
  claimed: boolean;
}

/** Daily and weekly mission progress. Keys are the local date / Monday of the week. */
export interface MissionState {
  dailyKey: string;
  weeklyKey: string;
  daily: Record<string, MissionEntry>;
  weekly: Record<string, MissionEntry>;
}

export interface ProgressData {
  version: 1;
  playerName: string;
  /** Once true the username is permanent and cannot be changed. */
  usernameLocked: boolean;
  coins: number;
  /** Premium currency, earned rarely (level milestones, big achievements, weekly missions). */
  gems: number;
  /** Experience points; never spent. Player level is derived from it. */
  xp: number;
  /** Lifetime coins earned (not reduced by spending). */
  totalCoinsEarned: number;
  /** Index into AVATAR_COLORS. */
  avatar: number;
  /** Puzzles solved without using a hint. */
  noHintSolves: number;
  missions: MissionState;
  kingdom: KingdomState;
  /** Arena trophies (never below 0). */
  trophies: number;
  battles: BattleRecord[];
  totalPlaytime: number;
  totalMoves: number;
  totalPuzzlesSolved: number;
  hintsUsed: number;
  /** Highest level the player may play (1-based). */
  unlockedLevel: number;
  completed: Record<string, LevelResult>;
  endless: EndlessStats;
  /** Best endless sessions (descending by score, max 10) shown on the local leaderboard. */
  endlessRuns: EndlessRun[];
  achievements: AchievementProgress;
  dailyCompleted: string[];
  dailyStreak: number;
  lastDailyDate: string | null;
  onboardingDone: boolean;
}
