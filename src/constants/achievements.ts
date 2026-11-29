import { levelFromXp } from './progression';
import type { ProgressData } from '../types/user.types';

export function totalStars(p: ProgressData): number {
  return Object.values(p.completed).reduce((sum, r) => sum + r.stars, 0);
}

export function completedCount(p: ProgressData): number {
  return Object.keys(p.completed).length;
}

export function threeStarCount(p: ProgressData): number {
  return Object.values(p.completed).filter((r) => r.stars === 3).length;
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  target: number;
  reward: number;
  /** Gems awarded on unlock (rare). */
  gems?: number;
  icon: 'sparkles' | 'star' | 'trophy' | 'flame' | 'infinity' | 'clock' | 'calendar' | 'crown';
  value: (p: ProgressData) => number;
}

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'first_solve',
    title: 'First Untangle',
    description: 'Solve your first puzzle',
    target: 1,
    reward: 10,
    icon: 'sparkles',
    value: (p) => p.totalPuzzlesSolved,
  },
  {
    id: 'solver_25',
    title: 'Knot Cutter',
    description: 'Solve 25 puzzles',
    target: 25,
    reward: 30,
    icon: 'sparkles',
    value: (p) => p.totalPuzzlesSolved,
  },
  {
    id: 'solver_100',
    title: 'Tangle Tamer',
    description: 'Solve 100 puzzles',
    target: 100,
    reward: 100,
    icon: 'crown',
    value: (p) => p.totalPuzzlesSolved,
  },
  {
    id: 'levels_10',
    title: 'Getting Started',
    description: 'Complete 10 levels',
    target: 10,
    reward: 25,
    icon: 'trophy',
    value: completedCount,
  },
  {
    id: 'levels_250',
    title: 'Quarter Master',
    description: 'Complete 250 levels',
    target: 250,
    reward: 75,
    icon: 'trophy',
    value: completedCount,
  },
  {
    gems: 25,
    id: 'levels_1000',
    title: 'Grand Master',
    description: 'Complete all 1000 levels',
    target: 1000,
    reward: 500,
    icon: 'crown',
    value: completedCount,
  },
  {
    id: 'stars_30',
    title: 'Star Collector',
    description: 'Earn 30 stars',
    target: 30,
    reward: 30,
    icon: 'star',
    value: totalStars,
  },
  {
    gems: 10,
    id: 'stars_1000',
    title: 'Constellation',
    description: 'Earn 1000 stars',
    target: 1000,
    reward: 100,
    icon: 'star',
    value: totalStars,
  },
  {
    id: 'perfect_10',
    title: 'Perfectionist',
    description: 'Get 3 stars on 10 levels',
    target: 10,
    reward: 50,
    icon: 'star',
    value: threeStarCount,
  },
  {
    id: 'endless_5',
    title: 'Into the Loop',
    description: 'Reach round 5 in Endless Mode',
    target: 5,
    reward: 25,
    icon: 'infinity',
    value: (p) => p.endless.bestRound,
  },
  {
    gems: 5,
    id: 'endless_20',
    title: 'Endless Explorer',
    description: 'Reach round 20 in Endless Mode',
    target: 20,
    reward: 100,
    icon: 'infinity',
    value: (p) => p.endless.bestRound,
  },
  {
    id: 'streak_5',
    title: 'On Fire',
    description: 'Solve 5 endless rounds in a row',
    target: 5,
    reward: 40,
    icon: 'flame',
    value: (p) => p.endless.longestStreak,
  },
  {
    id: 'daily_3',
    title: 'Daily Habit',
    description: 'Complete the Daily Challenge 3 days in a row',
    target: 3,
    reward: 40,
    icon: 'calendar',
    value: (p) => p.dailyStreak,
  },
  {
    gems: 3,
    id: 'marathon',
    title: 'Marathon',
    description: 'Play for one hour in total',
    target: 3600,
    reward: 50,
    icon: 'clock',
    value: (p) => Math.floor(p.totalPlaytime),
  },
  {
    id: 'no_hint_25',
    title: 'No Hint Hero',
    description: 'Solve 25 puzzles without hints',
    target: 25,
    reward: 60,
    gems: 3,
    icon: 'star',
    value: (p) => p.noHintSolves,
  },
  {
    id: 'coin_collector',
    title: 'Coin Collector',
    description: 'Earn 1,000 coins in total',
    target: 1000,
    reward: 50,
    icon: 'sparkles',
    value: (p) => p.totalCoinsEarned,
  },
  {
    id: 'player_level_10',
    title: 'Rising Star',
    description: 'Reach player level 10',
    target: 10,
    reward: 75,
    gems: 5,
    icon: 'crown',
    value: (p) => levelFromXp(p.xp).level,
  },
  {
    id: 'kingdom_founder',
    title: 'Kingdom Founder',
    description: 'Build your first building',
    target: 1,
    reward: 30,
    icon: 'crown',
    value: (p) => p.kingdom.buildings.length,
  },
  {
    id: 'kingdom_builder',
    title: 'Master Builder',
    description: 'Have 10 buildings in your kingdom',
    target: 10,
    reward: 80,
    gems: 3,
    icon: 'crown',
    value: (p) => p.kingdom.buildings.length,
  },
];
