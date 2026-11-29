import type { MoveRecord, Point, Puzzle } from '../types/game.types';
import { distance } from '../utils/geometry';
import { countIntersections, isSolved } from './intersectionDetector';

export interface PuzzleVerification {
  valid: boolean;
  errors: string[];
}

/**
 * Checks that a puzzle is well formed and that its stored solution really is a
 * crossing-free layout, i.e. the puzzle is provably solvable.
 */
export function verifyPuzzle(puzzle: Puzzle): PuzzleVerification {
  const errors: string[] = [];
  const n = puzzle.nodeCount;

  if (puzzle.start.length !== n) errors.push('start layout size mismatch');
  if (puzzle.solution.length !== n) errors.push('solution layout size mismatch');

  const seen = new Set<string>();
  for (const [a, b] of puzzle.edges) {
    if (!Number.isInteger(a) || !Number.isInteger(b) || a < 0 || b < 0 || a >= n || b >= n) {
      errors.push(`edge ${a}-${b} references a missing node`);
      continue;
    }
    if (a === b) errors.push(`edge ${a}-${b} is a self loop`);
    const key = a < b ? `${a}:${b}` : `${b}:${a}`;
    if (seen.has(key)) errors.push(`duplicate edge ${key}`);
    seen.add(key);
  }

  if (errors.length === 0) {
    if (!isSolved(puzzle.edges, puzzle.solution)) errors.push('stored solution has intersections');
    if (isSolved(puzzle.edges, puzzle.start)) errors.push('start layout is already solved');
    if (hasOverlappingNodes(puzzle.start) || hasOverlappingNodes(puzzle.solution)) {
      errors.push('nodes overlap');
    }
  }
  return { valid: errors.length === 0, errors };
}

function hasOverlappingNodes(points: readonly Point[], minDist = 0.02): boolean {
  for (let i = 0; i < points.length; i++) {
    for (let j = i + 1; j < points.length; j++) {
      if (distance(points[i], points[j]) < minDist) return true;
    }
  }
  return false;
}

/**
 * Constructive solution: the ordered list of node moves that carries the start layout to the
 * known solution layout. Its length is an upper bound on the minimum number of moves.
 */
export function getSolutionMoves(puzzle: Puzzle): MoveRecord[] {
  const moves: MoveRecord[] = [];
  for (let i = 0; i < puzzle.nodeCount; i++) {
    if (distance(puzzle.start[i], puzzle.solution[i]) > 1e-6) {
      moves.push({ nodeId: i, from: puzzle.start[i], to: puzzle.solution[i] });
    }
  }
  return moves;
}

/** Replays the constructive solution and reports whether it ends with zero intersections. */
export function replaySolution(puzzle: Puzzle): { solved: boolean; moves: number } {
  const positions = puzzle.start.slice();
  const moves = getSolutionMoves(puzzle);
  for (const m of moves) positions[m.nodeId] = m.to;
  return { solved: countIntersections(puzzle.edges, positions) === 0, moves: moves.length };
}
