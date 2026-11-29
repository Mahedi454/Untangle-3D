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

export interface ProgressData {
  version: 1;
  playerName: string;
  /** Once true the username is permanent and cannot be changed. */
  usernameLocked: boolean;
  coins: number;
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
