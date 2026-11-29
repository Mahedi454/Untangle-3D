import type { EdgeDef, Point } from '../types/game.types';
import { segmentsIntersect, sharedEndpointOverlap } from '../utils/geometry';

/**
 * True when two edges visually conflict.
 * - Edges that share an endpoint node are ignored, unless they are collinear and overlap.
 * - Otherwise proper crossings, touching and collinear overlaps count.
 */
export function edgesConflict(a: EdgeDef, b: EdgeDef, positions: readonly Point[]): boolean {
  const [a1, a2] = a;
  const [b1, b2] = b;

  let shared = -1;
  let otherA = -1;
  let otherB = -1;
  if (a1 === b1) [shared, otherA, otherB] = [a1, a2, b2];
  else if (a1 === b2) [shared, otherA, otherB] = [a1, a2, b1];
  else if (a2 === b1) [shared, otherA, otherB] = [a2, a1, b2];
  else if (a2 === b2) [shared, otherA, otherB] = [a2, a1, b1];

  if (shared !== -1) {
    // Same pair of nodes (duplicate edge) is always a conflict.
    if (otherA === otherB) return true;
    return sharedEndpointOverlap(positions[shared], positions[otherA], positions[otherB]);
  }

  return segmentsIntersect(positions[a1], positions[a2], positions[b1], positions[b2]);
}

export interface IntersectionReport {
  /** Per-edge flag: does this edge cross at least one other edge. */
  edgeFlags: boolean[];
  /** Number of crossing pairs. */
  count: number;
}

export function analyzeIntersections(
  edges: readonly EdgeDef[],
  positions: readonly Point[],
): IntersectionReport {
  const edgeFlags = new Array<boolean>(edges.length).fill(false);
  let count = 0;
  for (let i = 0; i < edges.length; i++) {
    for (let j = i + 1; j < edges.length; j++) {
      if (edgesConflict(edges[i], edges[j], positions)) {
        count++;
        edgeFlags[i] = true;
        edgeFlags[j] = true;
      }
    }
  }
  return { edgeFlags, count };
}

/** Total number of intersecting edge pairs. */
export function countIntersections(edges: readonly EdgeDef[], positions: readonly Point[]): number {
  let count = 0;
  for (let i = 0; i < edges.length; i++) {
    for (let j = i + 1; j < edges.length; j++) {
      if (edgesConflict(edges[i], edges[j], positions)) count++;
    }
  }
  return count;
}

/** Number of crossings that involve any edge touching `nodeId`. Used for fast move evaluation. */
export function countIntersectionsForNode(
  edges: readonly EdgeDef[],
  positions: readonly Point[],
  nodeId: number,
): number {
  let count = 0;
  for (let i = 0; i < edges.length; i++) {
    const e = edges[i];
    if (e[0] !== nodeId && e[1] !== nodeId) continue;
    for (let j = 0; j < edges.length; j++) {
      if (i === j) continue;
      const f = edges[j];
      const fTouches = f[0] === nodeId || f[1] === nodeId;
      // Avoid double counting pairs where both edges touch the node.
      if (fTouches && j < i) continue;
      if (edgesConflict(e, f, positions)) count++;
    }
  }
  return count;
}

/** The puzzle is solved only when there are zero intersections. */
export function isSolved(edges: readonly EdgeDef[], positions: readonly Point[]): boolean {
  for (let i = 0; i < edges.length; i++) {
    for (let j = i + 1; j < edges.length; j++) {
      if (edgesConflict(edges[i], edges[j], positions)) return false;
    }
  }
  return true;
}
