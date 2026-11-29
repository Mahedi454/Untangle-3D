import {
  analyzeIntersections,
  countIntersections,
  countIntersectionsForNode,
  edgesConflict,
  isSolved,
} from '../src/engine/intersectionDetector';
import type { EdgeDef, Point } from '../src/types/game.types';
import { segmentsIntersect } from '../src/utils/geometry';

const P = (x: number, y: number): Point => ({ x, y });

describe('segmentsIntersect', () => {
  it('detects a proper crossing', () => {
    expect(segmentsIntersect(P(0, 0), P(1, 1), P(0, 1), P(1, 0))).toBe(true);
  });
  it('returns false for separated segments', () => {
    expect(segmentsIntersect(P(0, 0), P(1, 0), P(0, 1), P(1, 1))).toBe(false);
  });
  it('returns false for parallel segments', () => {
    expect(segmentsIntersect(P(0, 0), P(1, 1), P(0, 0.5), P(1, 1.5))).toBe(false);
  });
  it('returns false for collinear but disjoint segments', () => {
    expect(segmentsIntersect(P(0, 0), P(1, 1), P(2, 2), P(3, 3))).toBe(false);
  });
  it('returns true for collinear overlapping segments', () => {
    expect(segmentsIntersect(P(0, 0), P(2, 2), P(1, 1), P(3, 3))).toBe(true);
  });
  it('returns true when an endpoint touches the other segment', () => {
    expect(segmentsIntersect(P(0, 0), P(1, 0), P(0.5, 0), P(0.5, 1))).toBe(true);
  });
  it('returns false for lines that would cross only if extended', () => {
    expect(segmentsIntersect(P(0, 0), P(1, 1), P(3, 0), P(2, 1))).toBe(false);
  });
});

describe('edgesConflict', () => {
  it('ignores edges that share an endpoint', () => {
    const pos = [P(0, 0), P(1, 0), P(0, 1)];
    expect(edgesConflict([0, 1], [0, 2], pos)).toBe(false);
    expect(edgesConflict([0, 1], [2, 1], pos)).toBe(false);
  });
  it('flags shared-endpoint edges that lie on top of each other', () => {
    const pos = [P(0, 0), P(1, 0), P(2, 0)];
    expect(edgesConflict([0, 1], [0, 2], pos)).toBe(true);
  });
  it('does not flag shared-endpoint collinear edges pointing opposite ways', () => {
    const pos = [P(1, 0), P(0, 0), P(2, 0)];
    expect(edgesConflict([0, 1], [0, 2], pos)).toBe(false);
  });
  it('detects crossing of unrelated edges', () => {
    const pos = [P(0, 0), P(1, 1), P(0, 1), P(1, 0)];
    expect(edgesConflict([0, 1], [2, 3], pos)).toBe(true);
  });
});

describe('analyzeIntersections / isSolved', () => {
  // A square 0-1-2-3 with both diagonals drawn.
  const edges: EdgeDef[] = [
    [0, 1],
    [1, 2],
    [2, 3],
    [3, 0],
    [0, 2],
    [1, 3],
  ];
  const square = [P(0, 0), P(1, 0), P(1, 1), P(0, 1)];

  it('counts the diagonal crossing exactly once', () => {
    expect(countIntersections(edges, square)).toBe(1);
    const report = analyzeIntersections(edges, square);
    expect(report.count).toBe(1);
    expect(report.edgeFlags).toEqual([false, false, false, false, true, true]);
    expect(isSolved(edges, square)).toBe(false);
  });

  it('is solved after moving one node so that no edges cross (K4 is planar)', () => {
    const solved = [P(0, 0), P(1, 0), P(0.5, 0.3), P(0.5, 1)];
    expect(countIntersections(edges, solved)).toBe(0);
    expect(isSolved(edges, solved)).toBe(true);
  });

  it('updates dynamically as a node moves', () => {
    const pos = square.map((p) => ({ ...p }));
    expect(countIntersections(edges, pos)).toBe(1);
    pos[2] = P(0.5, 0.3);
    expect(countIntersections(edges, pos)).toBe(0);
    pos[2] = P(1, 1);
    expect(countIntersections(edges, pos)).toBe(1);
  });

  it('countIntersectionsForNode matches the pairs touching that node', () => {
    const pos = [P(0, 0), P(1, 1), P(0, 1), P(1, 0), P(0.5, 0.5)];
    const e: EdgeDef[] = [
      [0, 1],
      [2, 3],
      [2, 4],
    ];
    // 0-1 crosses 2-3 and 2-4 passes through the middle touching 0-1.
    expect(countIntersections(e, pos)).toBe(3);
    expect(countIntersectionsForNode(e, pos, 2)).toBe(3);
    expect(countIntersectionsForNode(e, pos, 0)).toBe(2);
  });

  it('never reports solved while an intersection remains (exhaustive grid check)', () => {
    const e: EdgeDef[] = [
      [0, 1],
      [2, 3],
    ];
    const steps = [0, 0.25, 0.5, 0.75, 1];
    for (const a of steps)
      for (const b of steps)
        for (const c of steps)
          for (const d of steps) {
            const pos = [P(0, 0), P(1, 0.3), P(a, b), P(c, d)];
            const cross = segmentsIntersect(pos[0], pos[1], pos[2], pos[3]);
            expect(isSolved(e, pos)).toBe(!cross);
          }
  });
});
