import { GameConfig, NODE_COLORS } from '../constants/gameConfig';
import type { GameEdge, GameNode, Hint, MoveRecord, Point, Puzzle } from '../types/game.types';
import { clamp, distance } from '../utils/geometry';
import { getHint } from './hintEngine';
import { analyzeIntersections, isSolved } from './intersectionDetector';

/** Plain, serialisable state of a running puzzle. All functions below are pure. */
export interface GameSession {
  puzzle: Puzzle;
  positions: Point[];
  edgeFlags: boolean[];
  intersections: number;
  moves: number;
  history: MoveRecord[];
  hintsLeft: number;
  hintsUsed: number;
  draggingId: number | null;
  dragOrigin: Point | null;
  solved: boolean;
}

function withIntersections(s: GameSession, positions: Point[]): GameSession {
  const { edgeFlags, count } = analyzeIntersections(s.puzzle.edges, positions);
  return { ...s, positions, edgeFlags, intersections: count };
}

export function createSession(puzzle: Puzzle, hints: number): GameSession {
  const positions = puzzle.start.map((p) => ({ ...p }));
  const { edgeFlags, count } = analyzeIntersections(puzzle.edges, positions);
  return {
    puzzle,
    positions,
    edgeFlags,
    intersections: count,
    moves: 0,
    history: [],
    hintsLeft: hints,
    hintsUsed: 0,
    draggingId: null,
    dragOrigin: null,
    solved: false,
  };
}

/** Rebuild the full node/edge entity lists for consumers that want the entity model. */
export function buildEntities(s: GameSession): { nodes: GameNode[]; edges: GameEdge[] } {
  const connections: number[][] = Array.from({ length: s.puzzle.nodeCount }, () => []);
  s.puzzle.edges.forEach(([a, b]) => {
    connections[a].push(b);
    connections[b].push(a);
  });
  const nodes = s.positions.map<GameNode>((p, id) => ({
    id,
    x: p.x,
    y: p.y,
    color: NODE_COLORS[id % NODE_COLORS.length],
    radius: GameConfig.nodeRadius,
    connections: connections[id],
    dragging: s.draggingId === id,
  }));
  const edges = s.puzzle.edges.map<GameEdge>(([from, to], id) => ({
    id,
    from,
    to,
    intersecting: s.edgeFlags[id],
  }));
  return { nodes, edges };
}

/** Finds the nearest node within `maxDistance` (normalized) of a point. */
export function findNodeAt(
  positions: readonly Point[],
  p: Point,
  maxDistance: number,
): number | null {
  let best: number | null = null;
  let bestDist = maxDistance;
  positions.forEach((q, i) => {
    const d = distance(p, q);
    if (d <= bestDist) {
      bestDist = d;
      best = i;
    }
  });
  return best;
}

function clampToBoard(p: Point): Point {
  const lo = GameConfig.boardPadding * 0.5;
  return { x: clamp(p.x, lo, 1 - lo), y: clamp(p.y, lo, 1 - lo) };
}

function overlapsOther(positions: readonly Point[], id: number, p: Point): boolean {
  for (let i = 0; i < positions.length; i++) {
    if (i !== id && distance(positions[i], p) < GameConfig.minNodeSeparation) return true;
  }
  return false;
}

export function beginDrag(s: GameSession, nodeId: number): GameSession {
  if (s.solved) return s;
  return { ...s, draggingId: nodeId, dragOrigin: { ...s.positions[nodeId] } };
}

/** Moves the dragged node. Positions that would stack two nodes are rejected. */
export function dragTo(s: GameSession, target: Point): GameSession {
  const id = s.draggingId;
  if (id === null || s.solved) return s;
  const wanted = clampToBoard(target);
  const current = s.positions[id];
  let next: Point | null = null;
  const tries: Point[] = [wanted, { x: wanted.x, y: current.y }, { x: current.x, y: wanted.y }];
  for (const t of tries) {
    if (!overlapsOther(s.positions, id, t)) {
      next = t;
      break;
    }
  }
  if (!next || (next.x === current.x && next.y === current.y)) return s;
  const positions = s.positions.slice();
  positions[id] = next;
  return withIntersections(s, positions);
}

/** Ends a drag. A drag that actually moved the node counts as one move and may solve the puzzle. */
export function endDrag(s: GameSession): GameSession {
  const id = s.draggingId;
  if (id === null) return s;
  const origin = s.dragOrigin ?? s.positions[id];
  const moved = distance(origin, s.positions[id]) > 0.004;
  const base: GameSession = { ...s, draggingId: null, dragOrigin: null };
  if (!moved) {
    // Restore exact origin so tiny jitters do not change the layout.
    const positions = s.positions.slice();
    positions[id] = origin;
    return withIntersections(base, positions);
  }
  const record: MoveRecord = { nodeId: id, from: origin, to: { ...s.positions[id] } };
  const history = [...base.history, record].slice(-GameConfig.maxUndo);
  const solved = isSolved(s.puzzle.edges, s.positions);
  return { ...base, moves: base.moves + 1, history, solved };
}

/** Undo last move. Does not refund the move counter, so undo cannot be used to game scores. */
export function undo(s: GameSession): GameSession {
  if (s.solved || s.history.length === 0 || s.draggingId !== null) return s;
  const last = s.history[s.history.length - 1];
  const positions = s.positions.slice();
  positions[last.nodeId] = { ...last.from };
  return withIntersections({ ...s, history: s.history.slice(0, -1) }, positions);
}

export function canUseHint(s: GameSession): boolean {
  return s.hintsLeft > 0 && !s.solved && s.draggingId === null && s.intersections > 0;
}

export function computeHint(s: GameSession): Hint | null {
  return getHint(s.puzzle.edges, s.positions, s.puzzle.solution);
}

/** Consumes one hint charge (the suggestion itself is shown by the UI). */
export function spendHint(s: GameSession): GameSession {
  if (!canUseHint(s)) return s;
  return { ...s, hintsLeft: s.hintsLeft - 1, hintsUsed: s.hintsUsed + 1 };
}

/** Grants extra hint charges (e.g. bought with coins). */
export function grantHints(s: GameSession, count: number): GameSession {
  return { ...s, hintsLeft: s.hintsLeft + count };
}

/** Applies a hint: the node jumps to the suggested place. Consumes one hint. */
export function applyHint(s: GameSession, hint: Hint): GameSession {
  if (!canUseHint(s)) return s;
  const from = { ...s.positions[hint.nodeId] };
  const positions = s.positions.slice();
  positions[hint.nodeId] = { ...hint.target };
  const record: MoveRecord = { nodeId: hint.nodeId, from, to: { ...hint.target } };
  const next = withIntersections(
    {
      ...s,
      history: [...s.history, record].slice(-GameConfig.maxUndo),
      hintsLeft: s.hintsLeft - 1,
      hintsUsed: s.hintsUsed + 1,
    },
    positions,
  );
  return { ...next, solved: isSolved(s.puzzle.edges, positions) };
}

export function restartSession(s: GameSession, hints: number): GameSession {
  return createSession(s.puzzle, hints);
}
