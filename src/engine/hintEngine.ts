import { GameConfig } from '../constants/gameConfig';
import type { EdgeDef, Hint, Point } from '../types/game.types';
import { distance } from '../utils/geometry';
import { analyzeIntersections, countIntersectionsForNode } from './intersectionDetector';

const GRID = 11;
const MIN_GAP = GameConfig.minNodeSeparation * 1.2;
const LOCK_DISTANCE = 0.02;

function isFree(positions: readonly Point[], nodeId: number, p: Point): boolean {
  for (let i = 0; i < positions.length; i++) {
    if (i !== nodeId && distance(positions[i], p) < MIN_GAP) return false;
  }
  return true;
}

/**
 * Suggests a useful single-node move.
 *
 * 1. For every node that is part of a crossing, search candidate spots (a grid plus its spot in
 *    the known solution) and keep the move that removes the most crossings.
 * 2. If no single move reduces crossings, fall back to moving the most tangled node to its place
 *    in the known solution, which is always progress towards a solved board.
 *
 * Returns null when the board is already solved.
 */
export function getHint(
  edges: readonly EdgeDef[],
  positions: readonly Point[],
  solution: readonly Point[],
): Hint | null {
  const { edgeFlags, count } = analyzeIntersections(edges, positions);
  if (count === 0) return null;

  const involvement = new Array<number>(positions.length).fill(0);
  edges.forEach((e, i) => {
    if (edgeFlags[i]) {
      involvement[e[0]]++;
      involvement[e[1]]++;
    }
  });

  const pad = GameConfig.boardPadding;
  const work = positions.slice();
  let best: { nodeId: number; target: Point; gain: number; toSolution: number } | null = null;

  // Nodes already sitting at their solution spot are "locked": hints never move them away.
  // Together with the fallback below (which locks one more node each time) this guarantees
  // that following hints repeatedly always ends in a solved board.
  const locked = (id: number) => distance(positions[id], solution[id]) < LOCK_DISTANCE;

  for (let nodeId = 0; nodeId < positions.length; nodeId++) {
    if (involvement[nodeId] === 0 || locked(nodeId)) continue;
    const before = countIntersectionsForNode(edges, positions, nodeId);
    const original = positions[nodeId];

    const candidates: Point[] = [solution[nodeId], ...gridCandidates(pad)];

    for (const c of candidates) {
      if (distance(c, original) < 0.04) continue;
      if (!isFree(positions, nodeId, c)) continue;
      work[nodeId] = c;
      const after = countIntersectionsForNode(edges, work, nodeId);
      const gain = before - after;
      const toSolution = distance(c, solution[nodeId]);
      if (
        gain > 0 &&
        (best === null || gain > best.gain || (gain === best.gain && toSolution < best.toSolution))
      ) {
        best = { nodeId, target: c, gain, toSolution };
      }
    }
    work[nodeId] = original;
  }

  if (best) {
    return {
      nodeId: best.nodeId,
      target: best.target,
      resultingIntersections: count - best.gain,
    };
  }

  // Fallback: send an unlocked node to its solution spot, preferring the one whose move
  // leaves the fewest crossings (ties: most tangled first).
  const order = involvement.map((v, id) => ({ v, id })).filter(({ id }) => !locked(id));
  let choice: { id: number; after: number; v: number } | null = null;
  for (const { id, v } of order) {
    if (!isFree(positions, id, solution[id])) continue;
    work[id] = solution[id];
    const after = analyzeIntersections(edges, work).count;
    work[id] = positions[id];
    if (choice === null || after < choice.after || (after === choice.after && v > choice.v)) {
      choice = { id, after, v };
    }
  }
  if (choice) {
    return {
      nodeId: choice.id,
      target: solution[choice.id],
      resultingIntersections: choice.after,
    };
  }

  // Last resort: a node blocks the solution spot of another. Park a blocker on a free grid cell.
  for (const { id } of order) {
    for (let other = 0; other < positions.length; other++) {
      if (other === id || locked(other)) continue;
      if (distance(positions[other], solution[id]) >= MIN_GAP) continue;
      for (const c of gridCandidates(pad)) {
        if (!isFree(positions, other, c) || distance(c, solution[other]) < LOCK_DISTANCE) continue;
        work[other] = c;
        const after = analyzeIntersections(edges, work).count;
        return { nodeId: other, target: c, resultingIntersections: after };
      }
    }
  }
  return null;
}

function gridCandidates(pad: number): Point[] {
  const out: Point[] = [];
  for (let gx = 0; gx < GRID; gx++) {
    for (let gy = 0; gy < GRID; gy++) {
      out.push({
        x: pad + (gx / (GRID - 1)) * (1 - 2 * pad),
        y: pad + (gy / (GRID - 1)) * (1 - 2 * pad),
      });
    }
  }
  return out;
}
