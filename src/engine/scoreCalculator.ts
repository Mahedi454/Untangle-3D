import { GameConfig } from '../constants/gameConfig';
import type { Difficulty, ScoreInput, ScoreResult } from '../types/game.types';

export const DIFFICULTY_MULTIPLIER: Record<Difficulty, number> = {
  beginner: 1,
  easy: 1.25,
  medium: 1.5,
  hard: 1.8,
  expert: 2.2,
  master: 2.7,
  legend: 3.3,
};

const HINT_PENALTY = 0.1;
const HINT_SCORE_COST = 25;

/** Performance in 0..1 combining time, moves and hints. */
export function calculateEfficiency(input: ScoreInput): number {
  const timeEff = Math.min(1, input.parTimeSeconds / Math.max(1, input.timeSeconds));
  const moveEff = Math.min(1, input.parMoves / Math.max(1, input.moves));
  const raw = 0.4 * timeEff + 0.6 * moveEff - HINT_PENALTY * input.hintsUsed;
  return Math.max(0, Math.min(1, raw));
}

export function calculateStars(efficiency: number): 1 | 2 | 3 {
  if (efficiency >= GameConfig.starThresholds.three) return 3;
  if (efficiency >= GameConfig.starThresholds.two) return 2;
  return 1;
}

export function calculateScore(input: ScoreInput): ScoreResult {
  const efficiency = calculateEfficiency(input);
  const mult = DIFFICULTY_MULTIPLIER[input.difficulty];
  const base = input.nodeCount * 60 * mult;
  const timeBonus = Math.max(0, input.parTimeSeconds * 2 - input.timeSeconds) * 2;
  const raw = base * (0.5 + 1.5 * efficiency) + timeBonus - input.hintsUsed * HINT_SCORE_COST;
  const score = Math.max(0, Math.round(raw));
  const stars = calculateStars(efficiency);
  const coins = GameConfig.baseCoinsPerLevel + stars * GameConfig.coinsPerStar;
  return { score, stars, coins };
}

/** Score awarded for an endless round; rewards streaks. */
export function calculateEndlessRoundScore(
  input: ScoreInput,
  streak: number,
): ScoreResult & { streakBonus: number } {
  const base = calculateScore(input);
  const streakBonus = Math.round(base.score * Math.min(1, 0.1 * Math.max(0, streak - 1)));
  return { ...base, score: base.score + streakBonus, streakBonus };
}
