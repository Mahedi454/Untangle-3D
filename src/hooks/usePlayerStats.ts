import { useShallow } from 'zustand/react/shallow';
import { useProgressStore } from '../store/progressStore';

/**
 * The lifetime counters shown on the Profile and Statistics screens. Selecting just these fields (with a
 * shallow compare) keeps those screens from re-rendering when unrelated progress changes, for example
 * the kingdom, missions or battle log.
 */
export function usePlayerStats() {
  return useProgressStore(
    useShallow((s) => ({
      totalPuzzlesSolved: s.totalPuzzlesSolved,
      totalPlaytime: s.totalPlaytime,
      totalMoves: s.totalMoves,
      totalCoinsEarned: s.totalCoinsEarned,
      hintsUsed: s.hintsUsed,
      noHintSolves: s.noHintSolves,
      dailyStreak: s.dailyStreak,
      completed: s.completed,
      endlessHighScore: s.endless.highScore,
      endlessBestRound: s.endless.bestRound,
      endlessLongestStreak: s.endless.longestStreak,
    })),
  );
}
