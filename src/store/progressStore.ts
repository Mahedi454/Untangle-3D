import { create } from 'zustand';
import { ACHIEVEMENTS } from '../constants/achievements';
import { TOTAL_LEVELS } from '../constants/levels';
import { analyticsService } from '../services/analyticsService';
import { createDefaultProgress, storageService } from '../services/storageService';
import { changeUsername, claimUsername, type ClaimResult } from '../services/usernameService';
import type { LevelResult } from '../types/level.types';
import type { ProgressData } from '../types/user.types';
import { dateKey } from '../utils/formatting';

interface ProgressState extends ProgressData {
  hydrated: boolean;
  /** Achievement ids unlocked since the last `clearNewUnlocks()` (for toast display). */
  newUnlocks: string[];
  hydrate: () => Promise<void>;
  completeLevel: (level: number, result: LevelResult, coins: number) => { isNewBest: boolean };
  recordSolve: (moves: number, hintsUsed: number) => void;
  recordEndlessRound: (round: number, streak: number) => void;
  finishEndlessRun: (score: number, round: number, streak: number) => { isNewHighScore: boolean };
  completeDaily: (coins: number) => boolean;
  addCoins: (amount: number) => void;
  spendCoins: (amount: number) => boolean;
  addPlaytime: (seconds: number) => void;
  /** Sets the first username of an account. */
  chooseUsername: (name: string) => Promise<ClaimResult>;
  /** Changes an existing username (server enforces uniqueness and a 30-day cooldown). */
  renameUser: (name: string) => Promise<ClaimResult>;
  setOnboardingDone: () => void;
  resetProgress: () => Promise<void>;
  clearNewUnlocks: () => void;
  /** Replaces local data with a merged cloud copy and persists it. */
  applyRemote: (data: ProgressData) => void;
  /** Adopts the username stored on the server. */
  setServerUsername: (name: string) => void;
  /** The server rejected this device's name (taken); the player must choose again. */
  releaseUsername: () => void;
  /** Removes all player data from this device (used on sign-out; the cloud copy stays). */
  wipeLocal: () => Promise<void>;
}

const DATA_KEYS: (keyof ProgressData)[] = [
  'version',
  'playerName',
  'usernameLocked',
  'coins',
  'totalPlaytime',
  'totalMoves',
  'totalPuzzlesSolved',
  'hintsUsed',
  'unlockedLevel',
  'completed',
  'endless',
  'endlessRuns',
  'achievements',
  'dailyCompleted',
  'dailyStreak',
  'lastDailyDate',
  'onboardingDone',
];

export function pickProgress(s: ProgressData): ProgressData {
  const out: Record<string, unknown> = {};
  for (const k of DATA_KEYS) out[k] = s[k];
  return out as unknown as ProgressData;
}

let saveTimer: ReturnType<typeof setTimeout> | null = null;

function scheduleSave(get: () => ProgressState, immediate = false): void {
  if (saveTimer) clearTimeout(saveTimer);
  const run = () => {
    saveTimer = null;
    void storageService.saveProgress(pickProgress(get()));
  };
  if (immediate) run();
  else saveTimer = setTimeout(run, 400);
}

/** Computes achievement progress/unlocks for the given data. Pure. */
export function evaluateAchievements(data: ProgressData): {
  achievements: ProgressData['achievements'];
  unlocked: string[];
  reward: number;
} {
  const achievements = { ...data.achievements };
  const unlocked: string[] = [];
  let reward = 0;
  for (const def of ACHIEVEMENTS) {
    const progress = Math.min(def.target, def.value(data));
    const prev = achievements[def.id];
    const already = prev?.unlockedAt != null;
    if (!already && progress >= def.target) {
      achievements[def.id] = { progress, unlockedAt: Date.now() };
      unlocked.push(def.id);
      reward += def.reward;
    } else {
      achievements[def.id] = { progress, unlockedAt: prev?.unlockedAt ?? null };
    }
  }
  return { achievements, unlocked, reward };
}

export const useProgressStore = create<ProgressState>((set, get) => {
  /** Applies a data patch, re-evaluates achievements, then persists. */
  const commit = (patch: Partial<ProgressData>, immediate = false) => {
    const merged = { ...pickProgress(get()), ...patch };
    const { achievements, unlocked, reward } = evaluateAchievements(merged);
    set({
      ...patch,
      achievements,
      coins: merged.coins + reward,
      newUnlocks: unlocked.length ? [...get().newUnlocks, ...unlocked] : get().newUnlocks,
    });
    unlocked.forEach((id) => analyticsService.track('achievement_unlocked', { id }));
    scheduleSave(get, immediate);
  };

  return {
    ...createDefaultProgress(),
    hydrated: false,
    newUnlocks: [],

    hydrate: async () => {
      const loaded = await storageService.loadProgress();
      set({ ...loaded, hydrated: true });
    },

    completeLevel: (level, result, coins) => {
      const s = get();
      const key = String(level);
      const prev = s.completed[key];
      const isNewBest = !prev || result.score > prev.score;
      const best: LevelResult = !prev
        ? result
        : {
            stars: Math.max(prev.stars, result.stars) as 1 | 2 | 3,
            score: Math.max(prev.score, result.score),
            moves: Math.min(prev.moves || result.moves, result.moves),
            timeSeconds: Math.min(prev.timeSeconds || result.timeSeconds, result.timeSeconds),
          };
      commit(
        {
          completed: { ...s.completed, [key]: best },
          unlockedLevel: Math.min(TOTAL_LEVELS, Math.max(s.unlockedLevel, level + 1)),
          coins: s.coins + coins,
        },
        true,
      );
      return { isNewBest };
    },

    recordSolve: (moves, hintsUsed) => {
      const s = get();
      commit({
        totalPuzzlesSolved: s.totalPuzzlesSolved + 1,
        totalMoves: s.totalMoves + moves,
        hintsUsed: s.hintsUsed + hintsUsed,
      });
    },

    recordEndlessRound: (round, streak) => {
      const s = get();
      commit({
        endless: {
          ...s.endless,
          bestRound: Math.max(s.endless.bestRound, round),
          longestStreak: Math.max(s.endless.longestStreak, streak),
        },
      });
    },

    finishEndlessRun: (score, round, streak) => {
      const s = get();
      const isNewHighScore = score > s.endless.highScore;
      const runs = [...s.endlessRuns, { score, round, streak, date: dateKey() }]
        .filter((r) => r.score > 0)
        .sort((a, b) => b.score - a.score)
        .slice(0, 10);
      commit(
        {
          endless: {
            highScore: Math.max(s.endless.highScore, score),
            bestRound: Math.max(s.endless.bestRound, round),
            longestStreak: Math.max(s.endless.longestStreak, streak),
          },
          endlessRuns: runs,
        },
        true,
      );
      return { isNewHighScore };
    },

    completeDaily: (coins) => {
      const s = get();
      const today = dateKey();
      if (s.dailyCompleted.includes(today)) return false;
      const yesterday = dateKey(new Date(Date.now() - 24 * 3600 * 1000));
      const streak = s.lastDailyDate === yesterday ? s.dailyStreak + 1 : 1;
      commit(
        {
          dailyCompleted: [...s.dailyCompleted, today].slice(-60),
          dailyStreak: streak,
          lastDailyDate: today,
          coins: s.coins + coins,
        },
        true,
      );
      return true;
    },

    addCoins: (amount) => commit({ coins: Math.max(0, get().coins + Math.round(amount)) }),

    spendCoins: (amount) => {
      const s = get();
      if (s.coins < amount) return false;
      commit({ coins: s.coins - amount });
      return true;
    },

    addPlaytime: (seconds) => {
      if (seconds <= 0) return;
      commit({ totalPlaytime: get().totalPlaytime + seconds });
    },

    chooseUsername: async (name) => {
      if (get().usernameLocked) return { ok: true, username: get().playerName };
      const result = await claimUsername(name);
      if (result.ok) commit({ playerName: result.username, usernameLocked: true }, true);
      return result;
    },

    renameUser: async (name) => {
      const result = await changeUsername(name);
      if (result.ok) commit({ playerName: result.username, usernameLocked: true }, true);
      return result;
    },

    setOnboardingDone: () => commit({ onboardingDone: true }, true),

    resetProgress: async () => {
      const fresh = createDefaultProgress();
      fresh.onboardingDone = true;
      // The username is permanent: it survives a progress reset.
      fresh.playerName = get().playerName;
      fresh.usernameLocked = get().usernameLocked;
      set({ ...fresh, newUnlocks: [] });
      analyticsService.track('progress_reset');
      await storageService.saveProgress(pickProgress(get()));
    },

    clearNewUnlocks: () => set({ newUnlocks: [] }),

    applyRemote: (data) => {
      set({ ...data });
      scheduleSave(get, true);
    },

    setServerUsername: (name) => {
      set({ playerName: name, usernameLocked: true });
      scheduleSave(get, true);
    },

    wipeLocal: async () => {
      const fresh = createDefaultProgress();
      fresh.onboardingDone = true;
      set({ ...fresh, newUnlocks: [] });
      await storageService.saveProgress(pickProgress(get()));
    },

    releaseUsername: () => {
      set({ playerName: 'Player', usernameLocked: false });
      scheduleSave(get, true);
    },
  };
});
