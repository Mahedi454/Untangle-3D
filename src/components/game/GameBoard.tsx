import { useMemo, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Svg, {
  Circle,
  Defs,
  Line,
  LinearGradient,
  Rect,
  RadialGradient,
  Stop,
} from 'react-native-svg';
import { Brand, shade } from '../../constants/colors';
import { GameConfig, NODE_COLORS } from '../../constants/gameConfig';
import { findNodeAt } from '../../engine/gameController';
import { useTheme } from '../../hooks/useGame';
import { useGameStore } from '../../store/gameStore';
import type { Point } from '../../types/game.types';
import { GameEdge } from './GameEdge';
import { GameNode } from './GameNode';

interface Props {
  size: number;
}

const GRID_LINES = 8;

/**
 * Interactive puzzle board. A single pan gesture picks the nearest node on touch and drags it;
 * the engine recomputes intersections on every move.
 */
export function GameBoard({ size }: Props) {
  const theme = useTheme();
  const session = useGameStore((s) => s.session);
  const status = useGameStore((s) => s.status);
  const hint = useGameStore((s) => s.activeHint);
  const puzzleId = useGameStore((s) => s.puzzleId);

  const grabOffset = useRef<Point>({ x: 0, y: 0 });
  const active = useRef(false);

  const nodeRadius = Math.max(12, (GameConfig.nodeRadius * size) / 360);
  const edgeWidth = Math.max(3, (4 * size) / 360);
  const playing = status === 'playing';

  const pan = useMemo(
    () =>
      Gesture.Pan()
        .minDistance(0)
        .runOnJS(true)
        .enabled(playing)
        .onBegin((e) => {
          const store = useGameStore.getState();
          const s = store.session;
          if (!s) return;
          const touch = { x: e.x / size, y: e.y / size };
          const id = findNodeAt(
            s.positions,
            touch,
            (nodeRadius * GameConfig.touchRadiusFactor) / size,
          );
          if (id === null) return;
          const pos = s.positions[id];
          grabOffset.current = { x: pos.x - touch.x, y: pos.y - touch.y };
          active.current = true;
          store.grab(id);
        })
        .onUpdate((e) => {
          if (!active.current) return;
          useGameStore.getState().drag({
            x: e.x / size + grabOffset.current.x,
            y: e.y / size + grabOffset.current.y,
          });
        })
        .onFinalize(() => {
          if (!active.current) return;
          active.current = false;
          useGameStore.getState().release();
        }),
    [size, nodeRadius, playing],
  );

  const gridPositions = useMemo(
    () => Array.from({ length: GRID_LINES - 1 }, (_, i) => ((i + 1) / GRID_LINES) * size),
    [size],
  );

  if (!session) return <View style={{ width: size, height: size }} />;

  const { positions, puzzle, edgeFlags, draggingId, solved } = session;
  const order = positions
    .map((_, i) => i)
    .sort((a, b) => Number(a === draggingId) - Number(b === draggingId));
  const hintNode = hint ? positions[hint.nodeId] : null;

  return (
    <GestureDetector gesture={pan}>
      <View
        style={[
          styles.board,
          { width: size, height: size, shadowColor: theme.shadow, borderColor: theme.border },
        ]}
        accessible
        accessibilityLabel={`Puzzle board with ${puzzle.nodeCount} nodes. ${session.intersections} crossings remaining.`}
      >
        <Svg key={puzzleId} width={size} height={size}>
          <Defs>
            <LinearGradient id="board-bg" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={theme.boardBackground[0]} />
              <Stop offset="1" stopColor={theme.boardBackground[1]} />
            </LinearGradient>
            {NODE_COLORS.map((c, i) => (
              <RadialGradient
                key={c}
                id={`node-${i}`}
                cx="35%"
                cy="30%"
                rx="75%"
                ry="75%"
                fx="35%"
                fy="30%"
              >
                <Stop offset="0" stopColor={shade(c, 0.55)} />
                <Stop offset="0.45" stopColor={c} />
                <Stop offset="1" stopColor={shade(c, -0.35)} />
              </RadialGradient>
            ))}
          </Defs>
          <Rect x={0} y={0} width={size} height={size} fill="url(#board-bg)" />
          {gridPositions.map((p) => (
            <Line
              key={`v${p}`}
              x1={p}
              y1={0}
              x2={p}
              y2={size}
              stroke={theme.boardGrid}
              strokeWidth={1}
            />
          ))}
          {gridPositions.map((p) => (
            <Line
              key={`h${p}`}
              x1={0}
              y1={p}
              x2={size}
              y2={p}
              stroke={theme.boardGrid}
              strokeWidth={1}
            />
          ))}

          {puzzle.edges.map(([a, b], i) => (
            <GameEdge
              key={i}
              x1={positions[a].x * size}
              y1={positions[a].y * size}
              x2={positions[b].x * size}
              y2={positions[b].y * size}
              intersecting={edgeFlags[i]}
              solved={solved}
              normalColor={theme.edge}
              shadowColor={theme.edgeShadow}
              width={edgeWidth}
            />
          ))}

          {hint && hintNode ? (
            <>
              <Line
                x1={hintNode.x * size}
                y1={hintNode.y * size}
                x2={hint.target.x * size}
                y2={hint.target.y * size}
                stroke={Brand.accent}
                strokeWidth={3}
                strokeDasharray="8 8"
                strokeLinecap="round"
                opacity={0.9}
              />
              <Circle
                cx={hint.target.x * size}
                cy={hint.target.y * size}
                r={nodeRadius * 1.1}
                fill="rgba(255,209,102,0.25)"
                stroke={Brand.accent}
                strokeWidth={3}
                strokeDasharray="6 5"
              />
            </>
          ) : null}

          {order.map((i) => (
            <GameNode
              key={i}
              cx={positions[i].x * size}
              cy={positions[i].y * size}
              radius={nodeRadius}
              gradientId={`node-${i % NODE_COLORS.length}`}
              dragging={draggingId === i}
              hinted={hint?.nodeId === i}
            />
          ))}
        </Svg>
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  board: {
    borderRadius: 28,
    overflow: 'hidden',
    borderWidth: 1,
    shadowOpacity: 0.28,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 10,
  },
});
