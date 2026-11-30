import type { Difficulty, GameMode } from '../types/game.types';

/** Cumulative XP needed to reach `level` (level 1 = 0 XP): 100, 300, 600, 1000, ... */
export function xpToReach(level: number): number {
  const l = Math.max(1, Math.floor(level));
  return 50 * l * (l - 1);
}

export interface LevelInfo {
  level: number;
  /** XP earned inside the current level. */
  current: number;
  /** XP needed to finish the current level. */
  needed: number;
  /** 0..1 */
  progress: number;
}

export function levelFromXp(totalXp: number): LevelInfo {
  const xp = Math.max(0, Math.floor(totalXp));
  // xpToReach(l) = 50 l (l-1) <= xp  =>  l = floor((1 + sqrt(1 + xp / 12.5)) / 2)
  let level = Math.floor((1 + Math.sqrt(1 + xp / 12.5)) / 2);
  while (xpToReach(level + 1) <= xp) level++;
  while (level > 1 && xpToReach(level) > xp) level--;
  const base = xpToReach(level);
  const needed = xpToReach(level + 1) - base;
  const current = xp - base;
  return { level, current, needed, progress: needed > 0 ? current / needed : 0 };
}

const XP_DIFFICULTY: Record<Difficulty, number> = {
  beginner: 1,
  easy: 1.3,
  medium: 1.7,
  hard: 2.2,
  expert: 3,
  master: 3.8,
  legend: 4.8,
};

/** XP for solving a puzzle: harder puzzles, more stars and no-hint solves give more. */
export function xpForSolve(input: {
  difficulty: Difficulty;
  stars: number;
  hintsUsed: number;
  mode: GameMode;
}): number {
  const base = 15 + input.stars * 10 + (input.hintsUsed === 0 ? 10 : 0);
  const mode = input.mode === 'daily' ? 2 : input.mode === 'endless' ? 0.8 : 1;
  return Math.max(1, Math.round(base * XP_DIFFICULTY[input.difficulty] * mode));
}

/** Gems are rare: a small bundle every 5th player level. */
export const GEMS_PER_MILESTONE = 5;
export const GEM_LEVEL_INTERVAL = 5;

export function gemsForLevelUp(fromLevel: number, toLevel: number): number {
  let gems = 0;
  for (let l = fromLevel + 1; l <= toLevel; l++) {
    if (l % GEM_LEVEL_INTERVAL === 0) gems += GEMS_PER_MILESTONE;
  }
  return gems;
}

/** Avatar options: the colour of the profile bubble. */
export const AVATAR_COLORS = [
  '#6C4BFF',
  '#FF6B9A',
  '#36B8FF',
  '#36D99A',
  '#FFC857',
  '#FF8A5B',
  '#45E6D2',
  '#9B7BFF',
] as const;
