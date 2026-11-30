/** A point in normalized board space (both axes 0..1). */
export interface Point {
  x: number;
  y: number;
}

export interface GameNode extends Point {
  id: number;
  color: string;
  /** Radius in normalized units is derived at render time; this is in px at reference board size. */
  radius: number;
  /** IDs of directly connected nodes. */
  connections: number[];
  dragging: boolean;
}

export interface GameEdge {
  id: number;
  from: number;
  to: number;
  intersecting: boolean;
}

/** Plain edge definition without runtime state. */
export type EdgeDef = readonly [number, number];

export type GameMode = 'level' | 'endless' | 'daily';

export type Difficulty = 'beginner' | 'easy' | 'medium' | 'hard' | 'expert' | 'master' | 'legend';

/** A generated puzzle. `solution` is a known crossing-free layout of the same graph. */
export interface Puzzle {
  seed: number;
  nodeCount: number;
  edges: EdgeDef[];
  /** Starting (tangled) positions, indexed by node id. */
  start: Point[];
  /** Known valid (crossing-free) positions, indexed by node id. */
  solution: Point[];
  difficulty: Difficulty;
}

export interface PuzzleConfig {
  nodeCount: number;
  /** Target edges per node (average degree / 2). Planar graphs allow at most < 3. */
  edgeFactor: number;
  /** Minimum number of crossings in the tangled start layout. */
  minCrossings: number;
  /** 0..1 how thoroughly nodes get scrambled. */
  scramble: number;
  difficulty: Difficulty;
}

export interface Hint {
  nodeId: number;
  target: Point;
  /** Intersections expected after applying the hint. */
  resultingIntersections: number;
}

export interface MoveRecord {
  nodeId: number;
  from: Point;
  to: Point;
}

export interface ScoreInput {
  timeSeconds: number;
  parTimeSeconds: number;
  moves: number;
  parMoves: number;
  hintsUsed: number;
  difficulty: Difficulty;
  nodeCount: number;
}

export interface ScoreResult {
  score: number;
  stars: 1 | 2 | 3;
  coins: number;
}
