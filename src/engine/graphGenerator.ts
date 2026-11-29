import { GameConfig } from '../constants/gameConfig';
import type { EdgeDef, Point, Puzzle, PuzzleConfig } from '../types/game.types';
import { pointSegmentDistance } from '../utils/geometry';
import { createRng, randomRange, shuffle, type Rng } from '../utils/random';
import { countIntersections, edgesConflict } from './intersectionDetector';

/** Clearance (normalized) between a node and any edge it is not attached to, in the solution. */
const NODE_EDGE_CLEARANCE = 0.035;

/** Maximum edges of a simple planar graph with n vertices. */
export function maxPlanarEdges(n: number): number {
  return n < 3 ? Math.max(0, n - 1) : 3 * n - 6;
}

function samplePoints(rng: Rng, n: number): Point[] {
  const pad = GameConfig.boardPadding + 0.03;
  let minDist = 0.58 / Math.sqrt(n);
  for (let round = 0; round < 12; round++) {
    const pts: Point[] = [];
    let attempts = 0;
    while (pts.length < n && attempts < 4000) {
      attempts++;
      const p = { x: randomRange(rng, pad, 1 - pad), y: randomRange(rng, pad, 1 - pad) };
      if (pts.every((q) => Math.hypot(p.x - q.x, p.y - q.y) >= minDist)) pts.push(p);
    }
    if (pts.length === n) return pts;
    minDist *= 0.88;
  }
  // Extremely unlikely: fall back to a jittered grid which always fits.
  const side = Math.ceil(Math.sqrt(n));
  const pts: Point[] = [];
  for (let i = 0; i < n; i++) {
    pts.push({
      x: pad + ((i % side) + 0.5) * ((1 - 2 * pad) / side) + randomRange(rng, -0.01, 0.01),
      y:
        pad + (Math.floor(i / side) + 0.5) * ((1 - 2 * pad) / side) + randomRange(rng, -0.01, 0.01),
    });
  }
  return pts;
}

function canAddEdge(
  candidate: EdgeDef,
  edges: readonly EdgeDef[],
  positions: readonly Point[],
  adjacency: ReadonlySet<number>[],
): boolean {
  const [a, b] = candidate;
  if (adjacency[a].has(b)) return false;
  for (const e of edges) {
    if (edgesConflict(candidate, e, positions)) return false;
  }
  // Keep other nodes clear of the new edge.
  for (let i = 0; i < positions.length; i++) {
    if (i === a || i === b) continue;
    if (pointSegmentDistance(positions[i], positions[a], positions[b]) < NODE_EDGE_CLEARANCE) {
      return false;
    }
  }
  // Keep the new edge clear of nodes attached via other edges is covered above; also ensure
  // existing edges stay clear of the endpoints a and b.
  for (const e of edges) {
    if (e[0] !== a && e[1] !== a) {
      if (
        pointSegmentDistance(positions[a], positions[e[0]], positions[e[1]]) < NODE_EDGE_CLEARANCE
      )
        return false;
    }
    if (e[0] !== b && e[1] !== b) {
      if (
        pointSegmentDistance(positions[b], positions[e[0]], positions[e[1]]) < NODE_EDGE_CLEARANCE
      )
        return false;
    }
  }
  return true;
}

class UnionFind {
  private parent: number[];
  constructor(n: number) {
    this.parent = Array.from({ length: n }, (_, i) => i);
  }
  find(x: number): number {
    while (this.parent[x] !== x) {
      this.parent[x] = this.parent[this.parent[x]];
      x = this.parent[x];
    }
    return x;
  }
  union(a: number, b: number): boolean {
    const ra = this.find(a);
    const rb = this.find(b);
    if (ra === rb) return false;
    this.parent[ra] = rb;
    return true;
  }
}

/**
 * Builds a planar straight-line graph on the given points: a planar spanning forest
 * (shortest-first) followed by extra non-crossing edges up to `targetEdges`.
 */
export function buildPlanarEdges(
  rng: Rng,
  positions: readonly Point[],
  targetEdges: number,
): EdgeDef[] {
  const n = positions.length;
  const candidates: { e: EdgeDef; w: number }[] = [];
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const d = Math.hypot(positions[i].x - positions[j].x, positions[i].y - positions[j].y);
      candidates.push({ e: [i, j], w: d * (0.85 + rng() * 0.3) });
    }
  }
  candidates.sort((a, b) => a.w - b.w);

  const edges: EdgeDef[] = [];
  const adjacency: Set<number>[] = Array.from({ length: n }, () => new Set<number>());
  const uf = new UnionFind(n);
  const add = (e: EdgeDef) => {
    edges.push(e);
    adjacency[e[0]].add(e[1]);
    adjacency[e[1]].add(e[0]);
  };

  // Phase 1: connected planar skeleton.
  for (const { e } of candidates) {
    if (edges.length >= n - 1) break;
    if (uf.find(e[0]) === uf.find(e[1])) continue;
    if (!canAddEdge(e, edges, positions, adjacency)) continue;
    add(e);
    uf.union(e[0], e[1]);
  }

  // Phase 2: add extra edges (random order among short ones for variety).
  const target = Math.min(targetEdges, maxPlanarEdges(n));
  const extras = candidates.filter(({ e }) => !adjacency[e[0]].has(e[1]));
  const window = Math.max(6, Math.floor(extras.length / 3));
  const head = shuffle(rng, extras.slice(0, window));
  const ordered = [...head, ...extras.slice(window)];
  for (const { e } of ordered) {
    if (edges.length >= target) break;
    if (!canAddEdge(e, edges, positions, adjacency)) continue;
    add(e);
  }
  return edges;
}

function circleLayout(n: number, order: readonly number[]): Point[] {
  const out: Point[] = new Array(n);
  const r = 0.5 - GameConfig.boardPadding - 0.05;
  const phase = -Math.PI / 2;
  for (let k = 0; k < n; k++) {
    const angle = phase + (2 * Math.PI * k) / n;
    out[order[k]] = { x: 0.5 + r * Math.cos(angle), y: 0.5 + r * Math.sin(angle) };
  }
  return out;
}

function scrambleStart(
  rng: Rng,
  edges: readonly EdgeDef[],
  solution: readonly Point[],
  config: PuzzleConfig,
): Point[] {
  const n = solution.length;
  const wanted = Math.max(1, config.minCrossings);
  const ids = Array.from({ length: n }, (_, i) => i);
  let best: Point[] = solution.slice();
  let bestCount = 0;
  const consider = (layout: Point[]): boolean => {
    const c = countIntersections(edges, layout);
    if (c > bestCount) {
      bestCount = c;
      best = layout;
    }
    return c >= wanted;
  };

  if (config.scramble >= 1) {
    // Full scramble: random order around a circle, which is visually tangled.
    for (let attempt = 0; attempt < 60; attempt++) {
      if (consider(circleLayout(n, shuffle(rng, ids)))) return best;
    }
  }

  // Partial scramble: swap positions of random node pairs (nodes keep a shared set of spots).
  const layout = solution.slice();
  const swapGoal = Math.max(2, Math.round(config.scramble * n));
  for (let swaps = 0; swaps < n * 12; swaps++) {
    const i = Math.floor(rng() * n);
    let j = Math.floor(rng() * n);
    if (i === j) j = (j + 1) % n;
    [layout[i], layout[j]] = [layout[j], layout[i]];
    if (swaps + 1 >= swapGoal && consider(layout.slice())) return best;
  }
  consider(shuffle(rng, solution));
  return best;
}

/**
 * Generates a puzzle with a guaranteed crossing-free solution (a planar straight-line
 * drawing) and a tangled starting layout. Deterministic for a given seed.
 */
export function generatePuzzle(config: PuzzleConfig, seed: number): Puzzle {
  const n = Math.max(3, Math.floor(config.nodeCount));
  const targetEdges = Math.max(n - 1, Math.round(n * config.edgeFactor));

  for (let attempt = 0; attempt < 40; attempt++) {
    const rng = createRng(seed + attempt * 7919);
    const solution = samplePoints(rng, n);
    const edges = buildPlanarEdges(rng, solution, targetEdges);
    if (edges.length < n - 1) continue;
    const start = scrambleStart(rng, edges, solution, config);
    if (countIntersections(edges, solution) !== 0) continue;
    if (countIntersections(edges, start) < 1) continue;
    return {
      seed,
      nodeCount: n,
      edges,
      start,
      solution,
      difficulty: config.difficulty,
    };
  }

  return fallbackPuzzle(config, seed, n);
}

/** Deterministic, always-valid puzzle (a wheel-like graph) used if random generation fails. */
function fallbackPuzzle(config: PuzzleConfig, seed: number, n: number): Puzzle {
  const rim = n - 1;
  const solution: Point[] = [{ x: 0.5, y: 0.5 }];
  for (let k = 0; k < rim; k++) {
    const a = (2 * Math.PI * k) / rim - Math.PI / 2;
    solution.push({ x: 0.5 + 0.38 * Math.cos(a), y: 0.5 + 0.38 * Math.sin(a) });
  }
  const edges: EdgeDef[] = [];
  for (let k = 1; k <= rim; k++) {
    edges.push([0, k]);
    edges.push([k, (k % rim) + 1]);
  }
  // Rim node k takes the spot of rim node (k * m) mod rim, for m coprime with rim: a permutation
  // that interleaves the rim and therefore tangles the wheel.
  const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
  let m = 2;
  while (m < rim && gcd(m, rim) !== 1) m++;
  const start = solution.slice();
  for (let k = 0; k < rim; k++) start[k + 1] = solution[((k * m) % rim) + 1];
  return { seed, nodeCount: n, edges, start, solution, difficulty: config.difficulty };
}
