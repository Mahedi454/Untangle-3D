import { kingdomPoints, landLevel } from '../engine/kingdomEngine';
import type { LevelResult } from '../types/level.types';
import type { ProgressData } from '../types/user.types';

function betterResult(
  a: LevelResult | undefined,
  b: LevelResult | undefined,
): LevelResult | undefined {
  if (!a) return b;
  if (!b) return a;
  return {
    stars: Math.max(a.stars, b.stars) as 1 | 2 | 3,
    score: Math.max(a.score, b.score),
    moves: Math.min(a.moves || b.moves, b.moves || a.moves),
    timeSeconds: Math.min(a.timeSeconds || b.timeSeconds, b.timeSeconds || a.timeSeconds),
  };
}

function mergeEntries(
  a: ProgressData['missions']['daily'],
  b: ProgressData['missions']['daily'],
): ProgressData['missions']['daily'] {
  const out: ProgressData['missions']['daily'] = {};
  for (const id of new Set([...Object.keys(a), ...Object.keys(b)])) {
    out[id] = {
      progress: Math.max(a[id]?.progress ?? 0, b[id]?.progress ?? 0),
      claimed: Boolean(a[id]?.claimed || b[id]?.claimed),
    };
  }
  return out;
}

/** Same period: keep the most progress and any claim. Different periods: keep the newer one. */
export function mergeMissions(
  a: ProgressData['missions'],
  b: ProgressData['missions'],
): ProgressData['missions'] {
  const pick = <T>(ka: string, kb: string, va: T, vb: T, merged: () => T): T =>
    ka === kb ? merged() : ka > kb ? va : vb;
  return {
    dailyKey: a.dailyKey >= b.dailyKey ? a.dailyKey : b.dailyKey,
    weeklyKey: a.weeklyKey >= b.weeklyKey ? a.weeklyKey : b.weeklyKey,
    daily: pick(a.dailyKey, b.dailyKey, a.daily, b.daily, () => mergeEntries(a.daily, b.daily)),
    weekly: pick(a.weeklyKey, b.weeklyKey, a.weekly, b.weekly, () =>
      mergeEntries(a.weekly, b.weekly),
    ),
  };
}

/**
 * Merges two saves of the same player (this device and the cloud copy) without losing progress:
 * best result per level, highest counters, union of unlocks. Pure function.
 * `local` wins for identity fields (username).
 */
export function mergeProgress(local: ProgressData, remote: ProgressData): ProgressData {
  const completed: Record<string, LevelResult> = {};
  for (const key of new Set([...Object.keys(local.completed), ...Object.keys(remote.completed)])) {
    const r = betterResult(local.completed[key], remote.completed[key]);
    if (r) completed[key] = r;
  }

  const achievements: ProgressData['achievements'] = { ...remote.achievements };
  for (const [id, value] of Object.entries(local.achievements)) {
    const other = achievements[id];
    achievements[id] = {
      progress: Math.max(value.progress, other?.progress ?? 0),
      unlockedAt:
        value.unlockedAt != null && other?.unlockedAt != null
          ? Math.min(value.unlockedAt, other.unlockedAt)
          : (value.unlockedAt ?? other?.unlockedAt ?? null),
    };
  }

  const runs = [...local.endlessRuns, ...remote.endlessRuns]
    .filter(
      (r, i, all) =>
        all.findIndex((x) => x.score === r.score && x.date === r.date && x.round === r.round) === i,
    )
    .sort((a, b) => b.score - a.score)
    .slice(0, 10);

  const daily =
    local.lastDailyDate && remote.lastDailyDate
      ? local.lastDailyDate >= remote.lastDailyDate
        ? local
        : remote
      : local.lastDailyDate
        ? local
        : remote;

  return {
    version: 1,
    playerName: local.playerName,
    usernameLocked: local.usernameLocked,
    coins: Math.max(local.coins, remote.coins),
    gems: Math.max(local.gems, remote.gems),
    xp: Math.max(local.xp, remote.xp),
    totalCoinsEarned: Math.max(local.totalCoinsEarned, remote.totalCoinsEarned),
    avatar: local.avatar,
    noHintSolves: Math.max(local.noHintSolves, remote.noHintSolves),
    missions: mergeMissions(local.missions, remote.missions),
    // The kingdom is a spatial layout, so take the more advanced one instead of mixing two.
    kingdom: {
      ...(kingdomPoints(remote.kingdom) > kingdomPoints(local.kingdom)
        ? remote.kingdom
        : local.kingdom),
      land: Math.max(landLevel(local.kingdom), landLevel(remote.kingdom)),
    },
    trophies: Math.max(local.trophies, remote.trophies),
    battles: [...local.battles, ...remote.battles]
      .filter((b, i, all) => all.findIndex((x) => x.id === b.id) === i)
      .sort((a, b) => b.at - a.at)
      .slice(0, 20),
    totalPlaytime: Math.max(local.totalPlaytime, remote.totalPlaytime),
    totalMoves: Math.max(local.totalMoves, remote.totalMoves),
    totalPuzzlesSolved: Math.max(local.totalPuzzlesSolved, remote.totalPuzzlesSolved),
    hintsUsed: Math.max(local.hintsUsed, remote.hintsUsed),
    unlockedLevel: Math.max(local.unlockedLevel, remote.unlockedLevel),
    completed,
    endless: {
      highScore: Math.max(local.endless.highScore, remote.endless.highScore),
      longestStreak: Math.max(local.endless.longestStreak, remote.endless.longestStreak),
      bestRound: Math.max(local.endless.bestRound, remote.endless.bestRound),
    },
    endlessRuns: runs,
    achievements,
    dailyCompleted: [...new Set([...local.dailyCompleted, ...remote.dailyCompleted])]
      .sort()
      .slice(-60),
    dailyStreak: daily.dailyStreak,
    lastDailyDate: daily.lastDailyDate,
    onboardingDone: local.onboardingDone || remote.onboardingDone,
  };
}
