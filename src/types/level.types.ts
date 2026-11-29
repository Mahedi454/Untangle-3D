import type { Difficulty, PuzzleConfig } from './game.types';

export interface LevelDefinition {
  level: number;
  seed: number;
  difficulty: Difficulty;
  config: PuzzleConfig;
  /** Reference time (seconds) for a perfect run. */
  parTime: number;
  /** Reference number of moves for a perfect run. */
  parMoves: number;
  /** Hints available per attempt. */
  hints: number;
}

export interface LevelResult {
  stars: 1 | 2 | 3;
  score: number;
  moves: number;
  timeSeconds: number;
}
