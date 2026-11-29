import { TOTAL_LEVELS } from '../src/constants/levels';
import {
  getDifficultyForLevel,
  getEndlessConfig,
  getLevelConfig,
  getLevelDefinition,
} from '../src/engine/difficultyManager';
import { generatePuzzle } from '../src/engine/graphGenerator';
import { countIntersections } from '../src/engine/intersectionDetector';
import { verifyPuzzle } from '../src/engine/puzzleSolver';

describe('generatePuzzle', () => {
  it('is deterministic for a given seed', () => {
    const cfg = getLevelConfig(35);
    const a = generatePuzzle(cfg, 1234);
    const b = generatePuzzle(cfg, 1234);
    expect(a).toEqual(b);
  });

  it('produces different puzzles for different seeds', () => {
    const cfg = getLevelConfig(35);
    const a = generatePuzzle(cfg, 1);
    const b = generatePuzzle(cfg, 2);
    expect(a.start).not.toEqual(b.start);
  });

  it('sampled levels across all 1000 are valid, solvable and tangled', () => {
    const levels = new Set<number>([1, 100, 101, 300, 301, 600, 601, 800, 801, TOTAL_LEVELS]);
    for (let l = 1; l <= TOTAL_LEVELS; l += 9) levels.add(l);
    for (const level of levels) {
      const def = getLevelDefinition(level);
      const puzzle = generatePuzzle(def.config, def.seed);
      const check = verifyPuzzle(puzzle);
      expect({ level, errors: check.errors }).toEqual({ level, errors: [] });
      expect(countIntersections(puzzle.edges, puzzle.solution)).toBe(0);
      expect(countIntersections(puzzle.edges, puzzle.start)).toBeGreaterThan(0);
      expect(puzzle.nodeCount).toBe(def.config.nodeCount);
    }
  });

  it('endless puzzles stay solvable for many rounds', () => {
    for (let round = 1; round <= 60; round += 3) {
      const puzzle = generatePuzzle(getEndlessConfig(round), round * 31 + 5);
      expect(verifyPuzzle(puzzle).valid).toBe(true);
    }
  });

  it('every node has at least one edge', () => {
    const puzzle = generatePuzzle(getLevelConfig(500), 99);
    const degree = new Array(puzzle.nodeCount).fill(0);
    puzzle.edges.forEach(([a, b]) => {
      degree[a]++;
      degree[b]++;
    });
    expect(Math.min(...degree)).toBeGreaterThan(0);
  });
});

describe('difficulty progression', () => {
  it('maps level ranges to the specified difficulties', () => {
    expect(getDifficultyForLevel(1)).toBe('beginner');
    expect(getDifficultyForLevel(100)).toBe('beginner');
    expect(getDifficultyForLevel(101)).toBe('easy');
    expect(getDifficultyForLevel(300)).toBe('easy');
    expect(getDifficultyForLevel(301)).toBe('medium');
    expect(getDifficultyForLevel(600)).toBe('medium');
    expect(getDifficultyForLevel(601)).toBe('hard');
    expect(getDifficultyForLevel(800)).toBe('hard');
    expect(getDifficultyForLevel(801)).toBe('expert');
    expect(getDifficultyForLevel(1000)).toBe('expert');
  });

  it('node count never decreases across levels', () => {
    let prev = 0;
    for (let l = 1; l <= TOTAL_LEVELS; l++) {
      const n = getLevelConfig(l).nodeCount;
      expect(n).toBeGreaterThanOrEqual(prev);
      prev = n;
    }
    expect(getLevelConfig(1).nodeCount).toBeLessThan(getLevelConfig(TOTAL_LEVELS).nodeCount);
  });

  it('endless difficulty increases with the round', () => {
    const early = getEndlessConfig(1);
    const late = getEndlessConfig(40);
    expect(late.nodeCount).toBeGreaterThan(early.nodeCount);
    expect(late.edgeFactor).toBeGreaterThan(early.edgeFactor);
  });
});
