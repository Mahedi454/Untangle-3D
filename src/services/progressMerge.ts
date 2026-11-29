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
