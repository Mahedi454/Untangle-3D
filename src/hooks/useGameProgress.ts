import { useMemo } from 'react';
import { TOTAL_LEVELS } from '../constants/levels';
import { levelFromXp } from '../constants/progression';
import { claimableCount } from '../engine/missionEngine';
import { useProgressStore } from '../store/progressStore';
import { dateKey } from '../utils/formatting';

/** Derived progress information for menus. */
export function useGameProgress() {
  const coins = useProgressStore((s) => s.coins);
  const unlockedLevel = useProgressStore((s) => s.unlockedLevel);
  const completed = useProgressStore((s) => s.completed);
  const playerName = useProgressStore((s) => s.playerName);
  const gems = useProgressStore((s) => s.gems);
  const xp = useProgressStore((s) => s.xp);
  const avatar = useProgressStore((s) => s.avatar);
  const missions = useProgressStore((s) => s.missions);
  const endlessHighScore = useProgressStore((s) => s.endless.highScore);
  const dailyCompleted = useProgressStore((s) => s.dailyCompleted);
  const dailyStreak = useProgressStore((s) => s.dailyStreak);

  return useMemo(() => {
    const results = Object.values(completed);
    const done = results.length;
    return {
      coins,
      gems,
      xp,
      avatar,
      playerLevel: levelFromXp(xp).level,
      claimableMissions: claimableCount(missions),
      playerName,
      unlockedLevel,
      completed,
      completedLevels: done,
      stars: results.reduce((sum, r) => sum + r.stars, 0),
      /** Sum of the best score of every level plus the endless high score. */
      totalScore: results.reduce((sum, r) => sum + r.score, 0) + endlessHighScore,
      maxStars: TOTAL_LEVELS * 3,
      completion: done / TOTAL_LEVELS,
      /** The next level the player should play. */
      currentLevel: Math.min(TOTAL_LEVELS, unlockedLevel),
      dailyDone: dailyCompleted.includes(dateKey()),
      dailyStreak,
    };
  }, [
    coins,
    gems,
    xp,
    avatar,
    missions,
    unlockedLevel,
    completed,
    playerName,
    endlessHighScore,
    dailyCompleted,
    dailyStreak,
  ]);
}
