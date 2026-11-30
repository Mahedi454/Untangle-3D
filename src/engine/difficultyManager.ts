import { GameConfig } from '../constants/gameConfig';
import { DIFFICULTY_BANDS, TOTAL_LEVELS, getBandForLevel } from '../constants/levels';
import type { Difficulty, PuzzleConfig } from '../types/game.types';
import type { LevelDefinition } from '../types/level.types';
import { lerp } from '../utils/geometry';

function mix(range: [number, number], t: number): number {
  return lerp(range[0], range[1], t);
}

/** Config for a campaign level (1..TOTAL_LEVELS). Same level always yields the same config. */
export function getLevelConfig(levelNumber: number): PuzzleConfig {
  const level = Math.min(TOTAL_LEVELS, Math.max(1, Math.floor(levelNumber)));
  const band = getBandForLevel(level);
  const span = Math.max(1, band.lastLevel - band.firstLevel);
  const t = (level - band.firstLevel) / span;
  return {
    nodeCount: Math.round(mix(band.nodes, t)),
    edgeFactor: mix(band.edgeFactor, t),
    minCrossings: Math.round(mix(band.minCrossings, t)),
    scramble: mix(band.scramble, t),
    difficulty: band.id,
  };
}

export function getDifficultyForLevel(level: number): Difficulty {
  return getBandForLevel(level).id;
}

/** Par values used for scoring and star thresholds. */
export function getPar(config: PuzzleConfig): { parTime: number; parMoves: number } {
  const band = DIFFICULTY_BANDS.find((b) => b.id === config.difficulty) ?? DIFFICULTY_BANDS[0];
  return {
    parTime: Math.round(config.nodeCount * band.secondsPerNode),
    parMoves: Math.max(4, Math.ceil(config.nodeCount * 1.5)),
  };
}

export function getLevelDefinition(levelNumber: number): LevelDefinition {
  const level = Math.min(TOTAL_LEVELS, Math.max(1, Math.floor(levelNumber)));
  const config = getLevelConfig(level);
  const { parTime, parMoves } = getPar(config);
  return {
    level,
    seed: 7919 * level + 104729,
    difficulty: config.difficulty,
    config,
    parTime,
    parMoves,
    hints: GameConfig.hintsPerLevel,
  };
}

/** Endless mode: difficulty ramps with the round number (1-based) and has no upper bound on rounds. */
export function getEndlessConfig(round: number): PuzzleConfig {
  const r = Math.max(1, Math.floor(round));
  const nodeCount = Math.min(30, 5 + Math.floor((r - 1) * 0.7));
  const edgeFactor = Math.min(2.3, 1.2 + (r - 1) * 0.03);
  const minCrossings = Math.min(45, 1 + Math.floor((r - 1) * 1.3));
  const difficulty: Difficulty =
    r <= 5
      ? 'beginner'
      : r <= 12
        ? 'easy'
        : r <= 24
          ? 'medium'
          : r <= 36
            ? 'hard'
            : r <= 48
              ? 'expert'
              : r <= 60
                ? 'master'
                : 'legend';
  return {
    nodeCount,
    edgeFactor,
    minCrossings,
    scramble: Math.min(1, 0.3 + r * 0.06),
    difficulty,
  };
}

/** Time allowed for an endless round (seconds). */
export function getEndlessTimeLimit(config: PuzzleConfig): number {
  return Math.round(GameConfig.endlessBaseTime + config.nodeCount * GameConfig.endlessTimePerNode);
}

/** Daily challenge: medium-to-hard puzzle seeded by the date. */
export function getDailyConfig(): PuzzleConfig {
  return {
    nodeCount: 12,
    edgeFactor: 1.8,
    minCrossings: 10,
    scramble: 1,
    difficulty: 'medium',
  };
}
