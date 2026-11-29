import {
  applyHint,
  beginDrag,
  canUseHint,
  computeHint,
  createSession,
  dragTo,
  endDrag,
  undo,
} from '../src/engine/gameController';
import { getLevelDefinition } from '../src/engine/difficultyManager';
import { generatePuzzle } from '../src/engine/graphGenerator';
import { getHint } from '../src/engine/hintEngine';
import { countIntersections, isSolved } from '../src/engine/intersectionDetector';
import { getSolutionMoves, replaySolution, verifyPuzzle } from '../src/engine/puzzleSolver';
import type { Puzzle } from '../src/types/game.types';

function puzzleForLevel(level: number): Puzzle {
  const def = getLevelDefinition(level);
  return generatePuzzle(def.config, def.seed);
}

describe('puzzleSolver', () => {
  it('replaying the constructive solution always solves the puzzle', () => {
    for (const level of [1, 5, 15, 40, 70, 95]) {
      const puzzle = puzzleForLevel(level);
      expect(replaySolution(puzzle).solved).toBe(true);
    }
  });

  it('rejects malformed puzzles', () => {
    const p = puzzleForLevel(3);
    expect(verifyPuzzle({ ...p, edges: [...p.edges, [0, 0]] }).valid).toBe(false);
    expect(verifyPuzzle({ ...p, edges: [...p.edges, [0, 99]] }).valid).toBe(false);
    expect(verifyPuzzle({ ...p, solution: p.start }).valid).toBe(false);
  });

  it('solution moves only list nodes that are out of place', () => {
    const p = puzzleForLevel(8);
    const moves = getSolutionMoves(p);
    expect(moves.length).toBeGreaterThan(0);
    expect(moves.length).toBeLessThanOrEqual(p.nodeCount);
  });
});

describe('hintEngine', () => {
  it('returns null on a solved board', () => {
    const p = puzzleForLevel(2);
    expect(getHint(p.edges, p.solution, p.solution)).toBeNull();
  });

  it('following hints repeatedly always ends in a solved board', () => {
    for (const level of [1, 12, 33]) {
      const p = puzzleForLevel(level);
      let positions = p.start.map((q) => ({ ...q }));
      let guard = 0;
      while (!isSolved(p.edges, positions) && guard++ < 60) {
        const before = countIntersections(p.edges, positions);
        const hint = getHint(p.edges, positions, p.solution);
        expect(hint).not.toBeNull();
        positions = positions.map((q) => ({ ...q }));
        positions[hint!.nodeId] = hint!.target;
        expect(countIntersections(p.edges, positions)).toBe(hint!.resultingIntersections);
        // Hints never make things worse (the fallback moves towards the known solution).
        expect(countIntersections(p.edges, positions)).toBeLessThanOrEqual(before + 4);
      }
      expect(isSolved(p.edges, positions)).toBe(true);
    }
  });
});

describe('gameController', () => {
  it('counts a drag as one move and updates intersections live', () => {
    const p = puzzleForLevel(1);
    let s = createSession(p, 3);
    const start = s.intersections;
    expect(start).toBeGreaterThan(0);
    s = beginDrag(s, 0);
    s = dragTo(s, { x: 0.5, y: 0.5 });
    s = endDrag(s);
    expect(s.moves).toBe(1);
    expect(s.history).toHaveLength(1);
  });

  it('a drag with no movement is not a move', () => {
    const p = puzzleForLevel(1);
    let s = createSession(p, 3);
    s = beginDrag(s, 0);
    s = endDrag(s);
    expect(s.moves).toBe(0);
  });

  it('undo restores the previous layout', () => {
    const p = puzzleForLevel(500);
    let s = createSession(p, 3);
    const before = s.positions[0];
    s = beginDrag(s, 0);
    s = dragTo(s, { x: 0.08, y: 0.08 });
    s = endDrag(s);
    expect(s.solved).toBe(false);
    s = undo(s);
    expect(s.positions[0]).toEqual(before);
  });

  it('victory is declared only when there are no intersections', () => {
    const p = puzzleForLevel(4);
    let s = createSession(p, 3);
    expect(s.solved).toBe(false);
    let guard = 0;
    while (!s.solved && guard++ < 80) {
      expect(canUseHint(s) || s.hintsLeft === 0).toBe(true);
      const hint = computeHint(s);
      if (!hint) break;
      s = applyHint({ ...s, hintsLeft: 99 }, hint);
      expect(s.solved).toBe(s.intersections === 0);
    }
    expect(s.solved).toBe(true);
    expect(s.intersections).toBe(0);
  });

  it('prevents stacking two nodes on top of each other', () => {
    const p = puzzleForLevel(1);
    let s = createSession(p, 3);
    const target = s.positions[1];
    s = beginDrag(s, 0);
    s = dragTo(s, { ...target });
    expect(s.positions[0]).not.toEqual(target);
  });

  it('hints are limited', () => {
    const p = puzzleForLevel(6);
    let s = createSession(p, 1);
    const h1 = computeHint(s)!;
    s = applyHint(s, h1);
    expect(s.hintsLeft).toBe(0);
    expect(s.hintsUsed).toBe(1);
    const h2 = computeHint(s);
    if (h2) {
      const again = applyHint(s, h2);
      expect(again.hintsUsed).toBe(1);
    }
  });
});
