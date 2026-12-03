import { create } from 'zustand';
import { ACHIEVEMENTS } from '../constants/achievements';
import { GameConfig } from '../constants/gameConfig';
import { TOTAL_LEVELS } from '../constants/levels';
import { levelFromXp, gemsForLevelUp, xpForSolve, AVATAR_COLORS } from '../constants/progression';
import type { MissionReward } from '../constants/missions';
import { applyMissionEvent, claimMission, refreshMissions } from '../engine/missionEngine';
import type { Difficulty, GameMode } from '../types/game.types';
import { getBuilding, type BuildingType, type KingdomTheme } from '../constants/buildings';
import { trophyChange } from '../engine/battleEngine';
import * as K from '../engine/kingdomEngine';
import { analyticsService } from '../services/analyticsService';
import { createDefaultProgress, storageService } from '../services/storageService';
import { changeUsername, claimUsername, type ClaimResult } from '../services/usernameService';
import type { LevelResult } from '../types/level.types';
import type { BattleRecord, ProgressData } from '../types/user.types';
import { dateKey } from '../utils/formatting';

export interface SolveInput {
  mode: GameMode;
  difficulty: Difficulty;
  stars: number;
  hintsUsed: number;
  coinsEarned: number;
}

export interface SolveReward {
  xp: number;
  levelBefore: number;
  levelAfter: number;
  gems: number;
}

export type BuildResult =
  | { ok: true; uid?: string }
  | {
      ok: false;
      error:
        'level' | 'coins' | 'gems' | 'blocked' | 'max_level' | 'missing' | 'builders' | 'limit';
    };

let uidCounter = 0;
const newUid = () => `b${Date.now().toString(36)}${(uidCounter++).toString(36)}`;

interface ProgressState extends ProgressData {
  hydrated: boolean;
  /** Achievement ids unlocked since the last `clearNewUnlocks()` (for toast display). */
  newUnlocks: string[];
  hydrate: () => Promise<void>;
  completeLevel: (
    level: number,
    result: LevelResult,
    coins: number,
  ) => { isNewBest: boolean; coins: number };
  recordSolve: (moves: number, hintsUsed: number) => void;
  recordEndlessRound: (round: number, streak: number) => void;
  finishEndlessRun: (score: number, round: number, streak: number) => { isNewHighScore: boolean };
  completeDaily: (coins: number) => boolean;
  addCoins: (amount: number) => void;
  /** XP, missions and no-hint stats for a solved puzzle. Returns what was awarded. */
  awardSolve: (input: SolveInput) => SolveReward;
  /** Claims a finished mission. Returns the reward, or null if it can't be claimed. */
  claimMissionReward: (id: string) => (MissionReward & { levelUp: boolean }) | null;
  setAvatar: (index: number) => void;
  buildBuilding: (type: BuildingType, col: number, row: number, now?: number) => BuildResult;
  upgradeBuilding: (uid: string, now?: number) => BuildResult;
  /** Completes finished construction jobs. */
  settleKingdom: (now?: number) => void;
  /** Buys the next ring of land. */
  expandLand: () => BuildResult;
  /** Pays gems to finish a job now. */
  finishNow: (uid: string, now?: number) => BuildResult;
  moveBuilding: (uid: string, col: number, row: number) => BuildResult;
  flipBuilding: (uid: string) => void;
  sellBuilding: (uid: string) => BuildResult;
  /** Collects all Coin Factory output. Returns the coins collected. */
  collectKingdomCoins: () => number;
  setKingdomTheme: (theme: KingdomTheme) => void;
  /** Adopts the server's trophy count. */
  setTrophies: (trophies: number) => void;
  /** Records a finished puzzle battle and applies the trophy change. */
  recordBattle: (b: Omit<BattleRecord, 'id' | 'delta'>) => { delta: number; trophies: number };
  /** Starts a new day/week of missions if needed. */
  syncMissions: () => void;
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
  'gems',
  'xp',
  'totalCoinsEarned',
  'avatar',
  'noHintSolves',
  'missions',
  'kingdom',
  'trophies',
  'battles',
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
  gemReward: number;
} {
  const achievements = { ...data.achievements };
  const unlocked: string[] = [];
  let reward = 0;
  let gemReward = 0;
  for (const def of ACHIEVEMENTS) {
    const progress = Math.min(def.target, def.value(data));
    const prev = achievements[def.id];
    const already = prev?.unlockedAt != null;
    if (!already && progress >= def.target) {
      achievements[def.id] = { progress, unlockedAt: Date.now() };
      unlocked.push(def.id);
      reward += def.reward;
      gemReward += def.gems ?? 0;
    } else {
      achievements[def.id] = { progress, unlockedAt: prev?.unlockedAt ?? null };
    }
  }
  return { achievements, unlocked, reward, gemReward };
}

export const useProgressStore = create<ProgressState>((set, get) => {
  /** Applies a data patch, re-evaluates achievements, then persists. */
  const commit = (patch: Partial<ProgressData>, immediate = false) => {
    const merged = { ...pickProgress(get()), ...patch };
    const { achievements, unlocked, reward, gemReward } = evaluateAchievements(merged);
    const before = get();
    // Any increase of the coin balance (plus achievement coins) counts as coins earned.
    const earned = Math.max(0, merged.coins - before.coins) + reward;
    set({
      ...patch,
      achievements,
      coins: merged.coins + reward,
      gems: merged.gems + gemReward,
      totalCoinsEarned: before.totalCoinsEarned + earned,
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
      // A replay only pays for the stars that are new: repeating a cleared level can not be farmed.
      const paid = prev
        ? Math.max(0, Math.min(coins, (result.stars - prev.stars) * GameConfig.coinsPerStar))
        : coins;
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
          coins: s.coins + paid,
        },
        true,
      );
      return { isNewBest, coins: paid };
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

    awardSolve: (input) => {
      const s = get();
      const xp = xpForSolve(input);
      const levelBefore = levelFromXp(s.xp).level;
      const levelAfter = levelFromXp(s.xp + xp).level;
      const gems = gemsForLevelUp(levelBefore, levelAfter);
      const noHint = input.hintsUsed === 0;
      const missions = applyMissionEvent(s.missions, {
        puzzles: 1,
        noHintPuzzles: noHint ? 1 : 0,
        coins: input.coinsEarned,
        endlessRounds: input.mode === 'endless' ? 1 : 0,
        threeStar: input.mode === 'level' && input.stars === 3 ? 1 : 0,
        levels: input.mode === 'level' ? 1 : 0,
        xp,
        dailyChallenges: input.mode === 'daily' ? 1 : 0,
      });
      commit({
        xp: s.xp + xp,
        gems: s.gems + gems,
        noHintSolves: s.noHintSolves + (noHint ? 1 : 0),
        missions,
      });
      return { xp, levelBefore, levelAfter, gems };
    },

    claimMissionReward: (id) => {
      const s = get();
      const claimed = claimMission(s.missions, id);
      if (!claimed) return null;
      const { reward } = claimed;
      const levelBefore = levelFromXp(s.xp).level;
      const levelAfter = levelFromXp(s.xp + reward.xp).level;
      commit(
        {
          coins: s.coins + reward.coins,
          xp: s.xp + reward.xp,
          gems: s.gems + reward.gems + gemsForLevelUp(levelBefore, levelAfter),
          missions: claimed.state,
        },
        true,
      );
      return { ...reward, levelUp: levelAfter > levelBefore };
    },

    setAvatar: (index) => {
      const i = Math.min(AVATAR_COLORS.length - 1, Math.max(0, Math.floor(index)));
      commit({ avatar: i }, true);
    },

    expandLand: () => {
      const s = get();
      if (K.expandBlock(s.kingdom)) return { ok: false, error: 'level' };
      const cost = K.expandCost(K.landLevel(s.kingdom));
      if (s.coins < cost) return { ok: false, error: 'coins' };
      commit({ coins: s.coins - cost, kingdom: K.expandLand(s.kingdom) }, true);
      return { ok: true };
    },

    settleKingdom: (now = Date.now()) => {
      const s = get();
      const next = K.settleJobs(s.kingdom, now);
      if (next !== s.kingdom) commit({ kingdom: next }, true);
    },

    finishNow: (uid, now = Date.now()) => {
      const s = get();
      const b = s.kingdom.buildings.find((x) => x.uid === uid);
      if (!b || !b.job) return { ok: false, error: 'missing' };
      const cost = K.finishGemCost(Math.max(0, b.job.endsAt - now));
      if (s.gems < cost) return { ok: false, error: 'gems' };
      commit({ gems: s.gems - cost, kingdom: K.finishJob(s.kingdom, uid, now) }, true);
      return { ok: true, uid };
    },

    buildBuilding: (type, col, row, now = Date.now()) => {
      const s = get();
      const kingdom = K.settleJobs(s.kingdom, now);
      const def = getBuilding(type);
      if (levelFromXp(s.xp).level < def.unlockLevel) return { ok: false, error: 'level' };
      if (K.ownedCount(kingdom, type) >= K.buildLimit(kingdom, type)) {
        return { ok: false, error: 'limit' };
      }
      if (def.buildSeconds > 0 && K.freeBuilders(kingdom, now) <= 0) {
        return { ok: false, error: 'builders' };
      }
      if (s.coins < def.cost.coins) return { ok: false, error: 'coins' };
      if (s.gems < def.cost.gems) return { ok: false, error: 'gems' };
      const uid = newUid();
      const placed = K.placeBuilding(kingdom, type, col, row, uid, now);
      if ('error' in placed) return { ok: false, error: 'blocked' };
      commit(
        {
          coins: s.coins - def.cost.coins,
          gems: s.gems - def.cost.gems,
          kingdom: K.startJob(placed.state, uid, 'build', now),
        },
        true,
      );
      return { ok: true, uid };
    },

    upgradeBuilding: (uid, now = Date.now()) => {
      const s = get();
      const kingdom = K.settleJobs(s.kingdom, now);
      const b = kingdom.buildings.find((x) => x.uid === uid);
      if (!b) return { ok: false, error: 'missing' };
      const instant = K.upgradeSeconds(b) <= 0;
      if (b.job) return { ok: false, error: 'builders' };
      if (!instant && K.freeBuilders(kingdom, now) <= 0) return { ok: false, error: 'builders' };
      const cost = K.upgradeCost(b);
      if (cost === null) return { ok: false, error: 'max_level' };
      if (s.coins < cost) return { ok: false, error: 'coins' };
      commit({ coins: s.coins - cost, kingdom: K.startJob(kingdom, uid, 'upgrade', now) }, true);
      return { ok: true, uid };
    },

    moveBuilding: (uid, col, row) => {
      const s = get();
      const moved = K.moveBuilding(s.kingdom, uid, col, row);
      if ('error' in moved)
        return { ok: false, error: moved.error === 'missing' ? 'missing' : 'blocked' };
      commit({ kingdom: moved.state }, true);
      return { ok: true, uid };
    },

    flipBuilding: (uid) => commit({ kingdom: K.flipBuilding(get().kingdom, uid) }, true),

    sellBuilding: (uid) => {
      const s = get();
      const b = s.kingdom.buildings.find((x) => x.uid === uid);
      if (!b) return { ok: false, error: 'missing' };
      const refund = K.sellRefund(b);
      commit({ coins: s.coins + refund, kingdom: K.removeBuilding(s.kingdom, uid) }, true);
      return { ok: true };
    },

    collectKingdomCoins: () => {
      const s = get();
      const { state, coins } = K.collectAll(s.kingdom, Date.now());
      if (coins <= 0) return 0;
      commit({ coins: s.coins + coins, kingdom: state }, true);
      return coins;
    },

    recordBattle: (b) => {
      const s = get();
      const delta = trophyChange(s.trophies, b.won);
      const trophies = Math.max(0, s.trophies + delta);
      const record: BattleRecord = { ...b, id: newUid(), delta };
      commit({ trophies, battles: [record, ...s.battles].slice(0, 20) }, true);
      return { delta, trophies };
    },

    setTrophies: (trophies) => {
      const value = Math.max(0, Math.floor(trophies));
      if (value !== get().trophies) commit({ trophies: value }, true);
    },

    setKingdomTheme: (theme) => {
      const s = get();
      commit({ kingdom: K.setTheme(s.kingdom, theme) }, true);
    },

    syncMissions: () => {
      const s = get();
      const next = refreshMissions(s.missions);
      if (next !== s.missions) commit({ missions: next });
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
