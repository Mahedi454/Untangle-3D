import { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import { Brand } from '../../constants/colors';
import { CONNECTS_WALLS, getBuilding } from '../../constants/buildings';
import { Fonts } from '../../constants/typography';
import type { KingdomState } from '../../types/user.types';
import { modelSizeOf } from './model3d/sizes';
import { HEIGHT_PER_TILE_W, MODEL_SCALE, TILE_W, worldPoint, worldSize } from './worldMetrics';

/**
 * Level, job and coin badges above the buildings. They live in screen space (not inside the scaled
 * world), so they keep one small, readable size at every zoom and always sit just above the
 * building they belong to.
 */

interface Props {
  buildings: KingdomState['buildings'];
  /** Coins waiting per factory uid. */
  pending: Record<string, number>;
  jobs?: Record<string, { kind: 'build' | 'upgrade'; label: string }>;
  scale: SharedValue<number>;
  panX: SharedValue<number>;
  panY: SharedValue<number>;
  viewW: number;
  viewH: number;
}

const COLUMN_W = 84;
const COLUMN_H = 62;

/** World pixel position of the top-centre of a building (where its badges attach). */
export function badgeAnchor(b: KingdomState['buildings'][number]): [number, number] {
  const def = getBuilding(b.type);
  const [cx, cy] = worldPoint(b.col + (def.w - 1) / 2, b.row + (def.h - 1) / 2);
  const [sx, sy, sz] = modelSizeOf(b.type, b.level) ?? [def.w, def.w * 0.9, def.w];
  const tw = TILE_W * MODEL_SCALE;
  return [cx, cy - ((sx + sz) / 2) * (tw / 4) * 0.35 - sy * tw * HEIGHT_PER_TILE_W];
}

function Badge({
  b,
  coins,
  job,
  scale,
  panX,
  panY,
  viewW,
  viewH,
}: {
  b: KingdomState['buildings'][number];
  coins: number;
  job?: { kind: 'build' | 'upgrade'; label: string };
  scale: SharedValue<number>;
  panX: SharedValue<number>;
  panY: SharedValue<number>;
  viewW: number;
  viewH: number;
}) {
  const def = getBuilding(b.type);
  const [ax, ay] = badgeAnchor(b);
  const { W, H } = worldSize();
  const style = useAnimatedStyle(() => {
    const x = viewW / 2 + panX.value + (ax - W / 2) * scale.value;
    const y = viewH / 2 + panY.value + (ay - H / 2) * scale.value;
    return {
      opacity: scale.value < 0.3 ? 0 : 1,
      transformOrigin: 'center bottom',
      // smaller when zoomed out, never larger than the design size, so they stay readable but light
      transform: [
        { translateX: x - COLUMN_W / 2 },
        { translateY: y - COLUMN_H - 2 },
        { scale: Math.min(1, Math.max(0.68, scale.value * 1.1)) },
      ],
    };
  });
  // a level that is still being built has no level yet; never show more than the building's maximum
  const level = Math.min(b.level, def.maxLevel);
  const showLevel =
    def.maxLevel > 1 && !(job?.kind === 'build') && !CONNECTS_WALLS.includes(b.type);
  return (
    <Animated.View pointerEvents="none" style={[styles.column, style]}>
      {job ? (
        <View
          style={[styles.job, { borderColor: job.kind === 'build' ? Brand.accent : Brand.cyan }]}
        >
          <Text style={styles.jobText} numberOfLines={1}>
            {job.label}
          </Text>
        </View>
      ) : null}
      {coins > 0 ? (
        <View style={styles.coins}>
          <View style={styles.coinDot} />
          <Text style={styles.coinsText}>{coins > 99 ? '99+' : coins}</Text>
        </View>
      ) : null}
      {showLevel ? (
        <View style={styles.level}>
          <Text style={styles.levelText}>{level}</Text>
        </View>
      ) : null}
    </Animated.View>
  );
}

export const BuildingBadges = memo(function BuildingBadges({
  buildings,
  pending,
  jobs,
  scale,
  panX,
  panY,
  viewW,
  viewH,
}: Props) {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {buildings.map((b) => (
        <Badge
          key={b.uid}
          b={b}
          coins={pending[b.uid] ?? 0}
          job={jobs?.[b.uid]}
          scale={scale}
          panX={panX}
          panY={panY}
          viewW={viewW}
          viewH={viewH}
        />
      ))}
    </View>
  );
});

const styles = StyleSheet.create({
  column: {
    position: 'absolute',
    left: 0,
    top: 0,
    width: COLUMN_W,
    height: COLUMN_H,
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 3,
  },
  level: {
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 5,
    backgroundColor: Brand.accent,
    borderWidth: 1.5,
    borderColor: 'rgba(60,36,0,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  levelText: { fontFamily: Fonts.headingExtra, fontSize: 10, lineHeight: 13, color: '#4A3600' },
  coins: {
    height: 20,
    borderRadius: 10,
    paddingHorizontal: 6,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: Brand.accent,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  coinDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: Brand.accent,
    borderWidth: 1,
    borderColor: 'rgba(60,36,0,0.5)',
  },
  coinsText: { fontFamily: Fonts.headingExtra, fontSize: 10, lineHeight: 13, color: '#4A3600' },
  job: {
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 7,
    backgroundColor: '#10152B',
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  jobText: { fontFamily: Fonts.headingExtra, fontSize: 9, lineHeight: 12, color: '#FFFFFF' },
});
