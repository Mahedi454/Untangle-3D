import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import {
  ArrowUpCircle,
  FlipHorizontal2,
  Gem,
  Hammer,
  ListChecks,
  Lock,
  Move,
  Palette,
  Play,
  RotateCcw,
  RotateCw,
  Trash2,
  Trophy,
  X,
} from 'lucide-react-native';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Avatar } from '../components/common/Avatar';
import { CoinIcon } from '../components/common/CoinBadge';
import { CustomButton } from '../components/common/CustomButton';
import { Modal } from '../components/common/Modal';
import { PressableScale } from '../components/common/PressableScale';
import { ProgressBar } from '../components/common/ProgressBar';
import { BuildingShop } from '../components/kingdom/BuildingShop';
import { KingdomWorld, TILE_W, worldSize } from '../components/kingdom/KingdomWorld';
import { BottomNavigation } from '../components/layout/BottomNavigation';
import {
  THEMES,
  getBuilding,
  getTheme,
  type BuildingType,
  type KingdomTheme,
} from '../constants/buildings';
import { Brand, Gradients } from '../constants/colors';
import type { TranslationKey } from '../constants/i18n';
import { levelFromXp } from '../constants/progression';
import { Fonts, Typography } from '../constants/typography';
import {
  kingdomLevel,
  landSize,
  pendingCoins,
  sellRefund,
  totalPending,
  upgradeCost,
  validAnchors,
} from '../engine/kingdomEngine';
import { useT } from '../hooks/useGame';
import { useGameProgress } from '../hooks/useGameProgress';
import { useSound } from '../hooks/useSound';
import { useProgressStore, type BuildResult } from '../store/progressStore';
import { formatCompact, formatNumber } from '../utils/formatting';

type Mode =
  { kind: 'idle' } | { kind: 'place'; type: BuildingType } | { kind: 'move'; uid: string };

const MIN_ZOOM = 0.5;
const MAX_ZOOM = 2.2;

const ERROR_KEYS: Record<string, TranslationKey> = {
  level: 'needPlayerLevel',
  coins: 'notEnoughCoins',
  gems: 'notEnoughGems',
  blocked: 'noSpace',
  max_level: 'maxLevel',
};

function clampPan(v: number, worldPx: number, viewPx: number): number {
  'worklet';
  const lim = Math.max(0, (worldPx - viewPx) / 2);
  return Math.min(lim, Math.max(-lim, v));
}

/** A resource bar in the top-right corner (value on the left, icon on the right). */
function ResourceBar({ value, icon, label }: { value: number; icon: ReactNode; label: string }) {
  return (
    <View style={styles.resBar} accessibilityLabel={`${label} ${value}`}>
      <Text style={styles.resValue} numberOfLines={1}>
        {formatNumber(value)}
      </Text>
      <View style={styles.resIcon}>{icon}</View>
    </View>
  );
}

function SquareButton({
  icon,
  label,
  onPress,
  badge,
}: {
  icon: ReactNode;
  label: string;
  onPress: () => void;
  badge?: number;
}) {
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={styles.squareBtn}
    >
      {icon}
      {badge ? (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{badge}</Text>
        </View>
      ) : null}
    </PressableScale>
  );
}

/**
 * Kingdom tab: a full-screen village in the style of a base-builder. Drag to look around, pinch to
 * zoom, tap a building to manage it, and use Build to place new ones.
 */
export default function KingdomScreen() {
  const t = useT();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { play } = useSound();
  const progress = useGameProgress();

  const kingdom = useProgressStore((s) => s.kingdom);
  const coins = useProgressStore((s) => s.coins);
  const gems = useProgressStore((s) => s.gems);
  const xp = useProgressStore((s) => s.xp);
  const name = useProgressStore((s) => s.playerName);
  const store = useProgressStore.getState;

  const [mode, setMode] = useState<Mode>({ kind: 'idle' });
  const [selected, setSelected] = useState<string | null>(null);
  const [shopOpen, setShopOpen] = useState(false);
  const [themeOpen, setThemeOpen] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [rotation, setRotation] = useState<0 | 1 | 2 | 3>(0);
  const [view, setView] = useState({ w: 0, h: 0 });

  const playerLevel = levelFromXp(xp).level;
  const info = kingdomLevel(kingdom);
  const land = landSize(info.level);
  const theme = getTheme(kingdom.theme);
  const { W, H } = worldSize();

  // ---- camera: pan + pinch zoom + turntable rotation
  const panX = useSharedValue(0);
  const panY = useSharedValue(0);
  const scale = useSharedValue(1);
  const startX = useSharedValue(0);
  const startY = useSharedValue(0);
  const startScale = useSharedValue(1);
  const vw = useSharedValue(1);
  const vh = useSharedValue(1);
  const squeeze = useSharedValue(1);
  const framed = useRef(false);

  // Frame the unlocked land once the screen size is known.
  useEffect(() => {
    if (view.w === 0 || framed.current) return;
    framed.current = true;
    vw.value = view.w;
    vh.value = view.h;
    scale.value = Math.min(1.4, Math.max(MIN_ZOOM, (view.w * 0.98) / (land * TILE_W)));
  }, [view, land, vw, vh, scale]);

  const worldStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: panX.value },
      { translateY: panY.value },
      { scale: scale.value },
      { scaleX: squeeze.value },
    ],
  }));

  const gestures = useMemo(() => {
    const pan = Gesture.Pan()
      .minDistance(6)
      .onBegin(() => {
        startX.value = panX.value;
        startY.value = panY.value;
      })
      .onUpdate((e) => {
        panX.value = clampPan(startX.value + e.translationX, W * scale.value, vw.value);
        panY.value = clampPan(startY.value + e.translationY, H * scale.value, vh.value);
      });
    const pinch = Gesture.Pinch()
      .onBegin(() => {
        startScale.value = scale.value;
      })
      .onUpdate((e) => {
        const s = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, startScale.value * e.scale));
        scale.value = s;
        panX.value = clampPan(panX.value, W * s, vw.value);
        panY.value = clampPan(panY.value, H * s, vh.value);
      });
    return Gesture.Simultaneous(pan, pinch);
  }, [W, H, panX, panY, scale, startX, startY, startScale, vw, vh]);

  const turning = useRef(false);
  const rotate = useCallback(
    (dir: 1 | -1) => {
      if (turning.current) return;
      turning.current = true;
      play('move');
      squeeze.value = withSequence(
        withTiming(0.04, { duration: 150 }),
        withTiming(1, { duration: 220 }),
      );
      setTimeout(() => setRotation((r) => ((r + (dir === 1 ? 1 : 3)) % 4) as 0 | 1 | 2 | 3), 150);
      setTimeout(() => {
        turning.current = false;
      }, 380);
    },
    [play, squeeze],
  );

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 15000);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), 2200);
    return () => clearTimeout(id);
  }, [toast]);

  const pending = useMemo(() => {
    const out: Record<string, number> = {};
    for (const b of kingdom.buildings) {
      const p = pendingCoins(b, now);
      if (p > 0) out[b.uid] = p;
    }
    return out;
  }, [kingdom.buildings, now]);
  const pendingTotal = totalPending(kingdom, now);
  const selectedBuilding = kingdom.buildings.find((b) => b.uid === selected) ?? null;

  const highlight = useMemo(() => {
    if (mode.kind === 'place') return validAnchors(kingdom, mode.type);
    if (mode.kind === 'move') {
      const b = kingdom.buildings.find((x) => x.uid === mode.uid);
      return b ? validAnchors(kingdom, b.type, b.uid) : null;
    }
    return null;
  }, [mode, kingdom]);
  const ghostType: BuildingType | null =
    mode.kind === 'place'
      ? mode.type
      : mode.kind === 'move'
        ? (kingdom.buildings.find((b) => b.uid === mode.uid)?.type ?? null)
        : null;

  const fail = (r: BuildResult) => {
    if (!r.ok) setToast(t(ERROR_KEYS[r.error] ?? 'noSpace'));
  };

  const onTilePress = (col: number, row: number) => {
    if (mode.kind === 'place') {
      if (!highlight?.has(`${col},${row}`)) return;
      const r = store().buildBuilding(mode.type, col, row);
      if (r.ok) {
        play('victory');
        setMode({ kind: 'idle' });
        setSelected(r.uid ?? null);
        setToast(t('built'));
      } else fail(r);
    } else if (mode.kind === 'move') {
      if (!highlight?.has(`${col},${row}`)) return;
      const r = store().moveBuilding(mode.uid, col, row);
      if (r.ok) {
        play('move');
        setMode({ kind: 'idle' });
      } else fail(r);
    } else {
      setSelected(null);
    }
  };

  const onBuildingPress = (uid: string) => {
    if (mode.kind !== 'idle') return;
    play('click');
    setSelected((cur) => (cur === uid ? null : uid));
  };

  const collect = () => {
    const got = store().collectKingdomCoins();
    if (got > 0) {
      play('victory');
      setToast(`+${got} ${t('coinsEarned')}`);
    }
  };

  const upgrade = () => {
    if (!selectedBuilding) return;
    const r = store().upgradeBuilding(selectedBuilding.uid);
    if (r.ok) {
      play('victory');
      setToast(t('upgraded'));
    } else fail(r);
  };

  const sell = () => {
    if (!selectedBuilding) return;
    if (store().sellBuilding(selectedBuilding.uid).ok) {
      setSelected(null);
      setToast(t('sold'));
    }
  };

  const bottomOffset = insets.bottom + 96;
  const unlockedThemes = THEMES.filter((th) => th.unlockLevel <= info.level);
  const upCost = selectedBuilding ? upgradeCost(selectedBuilding) : null;

  return (
    <View style={[styles.root, { backgroundColor: theme.ground }]}>
      <StatusBar style="light" />

      {/* the map */}
      <View
        style={StyleSheet.absoluteFill}
        onLayout={(e) => {
          const { width, height } = e.nativeEvent.layout;
          setView({ w: width, h: height });
          vw.value = width;
          vh.value = height;
        }}
      >
        {view.w > 0 ? (
          <GestureDetector gesture={gestures}>
            <Animated.View
              style={[
                styles.world,
                { width: W, height: H, left: view.w / 2 - W / 2, top: view.h / 2 - H / 2 },
                worldStyle,
              ]}
            >
              <KingdomWorld
                kingdom={kingdom}
                kingdomLevel={info.level}
                selectedUid={selected}
                highlight={highlight}
                ghostType={ghostType}
                pending={pending}
                rotation={rotation}
                onTilePress={onTilePress}
                onBuildingPress={onBuildingPress}
              />
            </Animated.View>
          </GestureDetector>
        ) : null}
      </View>

      {/* top-left: profile */}
      <PressableScale
        onPress={() => setDetailsOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={t('kingdomOf') + ' ' + name}
        style={[styles.profile, { top: insets.top + 8 }]}
      >
        <View>
          <Avatar name={name} index={progress.avatar} size={52} />
          <View style={styles.levelBadge}>
            <Text style={styles.levelBadgeText}>{playerLevel}</Text>
          </View>
        </View>
        <View style={styles.profileText}>
          <Text style={styles.profileName} numberOfLines={1}>
            {name}
          </Text>
          <Text style={styles.profileSub}>
            {t('kingdomLevel')} {info.level}
          </Text>
          <ProgressBar progress={info.progress} height={6} colors={Gradients.progress} />
        </View>
      </PressableScale>

      {/* top-right: resources */}
      <View style={[styles.resources, { top: insets.top + 8 }]}>
        <ResourceBar value={coins} label={t('coinsEarned')} icon={<CoinIcon size={26} />} />
        <ResourceBar
          value={gems}
          label={t('gems')}
          icon={<Gem size={24} color={Brand.cyan} fill="rgba(69,230,210,0.3)" />}
        />
      </View>

      {/* left column */}
      <View style={[styles.leftCol, { top: insets.top + 96 }]}>
        <SquareButton
          label={t('missions')}
          badge={progress.claimableMissions}
          icon={<ListChecks size={26} color="#fff" />}
          onPress={() => router.push('/missions')}
        />
        <SquareButton
          label={t('achievements')}
          icon={<Trophy size={26} color={Brand.accent} />}
          onPress={() => router.push('/achievements')}
        />
        <SquareButton
          label={t('islandTheme')}
          icon={<Palette size={26} color="#fff" />}
          onPress={() => setThemeOpen(true)}
        />
      </View>

      {/* right column: rotate */}
      <View style={[styles.rightCol, { top: insets.top + 110 }]}>
        <SquareButton
          label={t('rotateLeft')}
          icon={<RotateCcw size={24} color="#fff" />}
          onPress={() => rotate(-1)}
        />
        <SquareButton
          label={t('rotateRight')}
          icon={<RotateCw size={24} color="#fff" />}
          onPress={() => rotate(1)}
        />
      </View>

      {toast ? (
        <View style={[styles.toast, { top: insets.top + 100 }]} pointerEvents="none">
          <Text style={styles.toastText}>{toast}</Text>
        </View>
      ) : null}

      {/* context bar: placing / moving banner or the selected building */}
      {mode.kind !== 'idle' ? (
        <View style={[styles.context, { bottom: bottomOffset + 96 }]}>
          <Text style={styles.bannerText}>
            {mode.kind === 'place'
              ? `${t('placeHint')}: ${t(`bld_${mode.type}` as TranslationKey)}`
              : t('moveHint')}
          </Text>
          <PressableScale
            onPress={() => setMode({ kind: 'idle' })}
            accessibilityRole="button"
            accessibilityLabel={t('cancel')}
            style={styles.bannerClose}
          >
            <X size={20} color="#fff" />
          </PressableScale>
        </View>
      ) : selectedBuilding ? (
        <View style={[styles.context, styles.contextColumn, { bottom: bottomOffset + 96 }]}>
          <View style={styles.contextTop}>
            <Text style={styles.contextTitle}>
              {t(`bld_${selectedBuilding.type}` as TranslationKey)}
            </Text>
            <Text style={styles.contextLevel}>
              {t('level')} {selectedBuilding.level}/3
            </Text>
          </View>
          {getBuilding(selectedBuilding.type).production ? (
            <Text style={styles.contextSub}>
              {t('income')}:{' '}
              {getBuilding(selectedBuilding.type).production![selectedBuilding.level - 1]}{' '}
              {t('perHour')}
            </Text>
          ) : null}
          <View style={styles.actions}>
            {upCost !== null ? (
              <CustomButton
                label={String(upCost)}
                size="sm"
                variant="primary"
                icon={<ArrowUpCircle size={18} color="#fff" />}
                accessibilityLabel={`${t('upgrade')} ${upCost}`}
                onPress={upgrade}
              />
            ) : (
              <Text style={styles.max}>{t('maxLevel')}</Text>
            )}
            <CustomButton
              size="sm"
              variant="secondary"
              icon={<Move size={18} color="#fff" />}
              accessibilityLabel={t('moveBuilding')}
              onPress={() => setMode({ kind: 'move', uid: selectedBuilding.uid })}
            />
            <CustomButton
              size="sm"
              variant="ghost"
              ghostColor="#fff"
              icon={<FlipHorizontal2 size={18} color="#fff" />}
              accessibilityLabel={t('flipBuilding')}
              onPress={() => store().flipBuilding(selectedBuilding.uid)}
            />
            <CustomButton
              label={`+${sellRefund(selectedBuilding)}`}
              size="sm"
              variant="ghost"
              ghostColor={Brand.danger}
              icon={<Trash2 size={18} color={Brand.danger} />}
              accessibilityLabel={t('sell')}
              onPress={sell}
            />
            <CustomButton
              size="sm"
              variant="ghost"
              ghostColor="#fff"
              icon={<X size={18} color="#fff" />}
              accessibilityLabel={t('cancel')}
              onPress={() => setSelected(null)}
            />
          </View>
        </View>
      ) : null}

      {/* bottom: Play (left) and Build (right) */}
      <View style={[styles.bottomRow, { bottom: bottomOffset }]} pointerEvents="box-none">
        <PressableScale
          onPress={() => router.push('/modes')}
          accessibilityRole="button"
          accessibilityLabel={t('play')}
          style={[styles.bigBtn, styles.playBtn]}
        >
          <Play size={30} color="#fff" fill="#fff" />
          <Text style={styles.bigLabel}>{t('play')}</Text>
        </PressableScale>

        {pendingTotal > 0 ? (
          <PressableScale
            onPress={collect}
            accessibilityRole="button"
            accessibilityLabel={`${t('collect')} ${pendingTotal}`}
            style={styles.collect}
          >
            <CoinIcon size={22} />
            <Text style={styles.collectText}>+{formatCompact(pendingTotal)}</Text>
          </PressableScale>
        ) : (
          <View />
        )}

        <PressableScale
          onPress={() => setShopOpen(true)}
          accessibilityRole="button"
          accessibilityLabel={t('build')}
          style={[styles.bigBtn, styles.buildBtn]}
        >
          <Hammer size={30} color="#fff" />
          <Text style={styles.bigLabel}>{t('build')}</Text>
        </PressableScale>
      </View>

      <View style={styles.tabs} pointerEvents="box-none">
        <BottomNavigation active="kingdom" />
      </View>

      <BuildingShop
        visible={shopOpen}
        kingdom={kingdom}
        playerLevel={playerLevel}
        coins={coins}
        gems={gems}
        onClose={() => setShopOpen(false)}
        onPick={(type) => {
          setShopOpen(false);
          setSelected(null);
          setMode({ kind: 'place', type });
        }}
      />

      <Modal visible={themeOpen} onRequestClose={() => setThemeOpen(false)}>
        <Text style={styles.modalTitle}>{t('islandTheme')}</Text>
        <View style={styles.chips}>
          {THEMES.map((th) => {
            const unlocked = unlockedThemes.includes(th);
            const active = th.id === kingdom.theme;
            return (
              <PressableScale
                key={th.id}
                disabled={!unlocked}
                onPress={() => {
                  store().setKingdomTheme(th.id as KingdomTheme);
                  setThemeOpen(false);
                }}
                accessibilityRole="button"
                accessibilityLabel={t(`theme_${th.id}` as TranslationKey)}
                accessibilityState={{ selected: active, disabled: !unlocked }}
                style={[styles.chip, active && styles.chipActive, !unlocked && styles.chipLocked]}
              >
                <View style={[styles.swatch, { backgroundColor: th.tileA }]} />
                <Text style={styles.chipText}>
                  {unlocked
                    ? t(`theme_${th.id}` as TranslationKey)
                    : `${t('kingdomLevel')} ${th.unlockLevel}`}
                </Text>
                {!unlocked ? <Lock size={14} color="#B7C1DC" /> : null}
              </PressableScale>
            );
          })}
        </View>
      </Modal>

      <Modal visible={detailsOpen} onRequestClose={() => setDetailsOpen(false)}>
        <Text style={styles.modalTitle}>
          {t('kingdomOf')} {name}
        </Text>
        <View style={styles.details}>
          <Text style={styles.detailRow}>
            {t('kingdomLevel')} {info.level}
          </Text>
          <ProgressBar progress={info.progress} height={10} colors={Gradients.progress} />
          <Text style={styles.detailMuted}>
            {info.points}
            {info.nextAt ? ` / ${info.nextAt}` : ''} {t('points')}
          </Text>
          <Text style={styles.detailRow}>
            {t('buildings')}: {kingdom.buildings.length}
          </Text>
          <Text style={styles.detailRow}>
            {t('land')}: {land}x{land}
          </Text>
          {land < 15 ? <Text style={styles.detailMuted}>{t('landHint')}</Text> : null}
        </View>
        <CustomButton
          label={t('done')}
          variant="primary"
          fullWidth
          onPress={() => setDetailsOpen(false)}
        />
      </Modal>
    </View>
  );
}

const PANEL = 'rgba(16,21,43,0.78)';

const styles = StyleSheet.create({
  root: { flex: 1, overflow: 'hidden' },
  world: { position: 'absolute' },
  profile: {
    position: 'absolute',
    left: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: PANEL,
    borderRadius: 18,
    padding: 8,
    paddingRight: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
    maxWidth: '58%',
  },
  levelBadge: {
    position: 'absolute',
    left: -6,
    bottom: -6,
    minWidth: 24,
    height: 24,
    paddingHorizontal: 4,
    borderRadius: 12,
    backgroundColor: Brand.primary,
    borderWidth: 2,
    borderColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  levelBadgeText: { color: '#fff', fontFamily: Fonts.headingExtra, fontSize: 12 },
  profileText: { gap: 3, minWidth: 80, flexShrink: 1 },
  profileName: { ...Typography.subheading, color: '#fff' },
  profileSub: { ...Typography.caption, color: '#B7C1DC' },
  resources: { position: 'absolute', right: 10, gap: 8, alignItems: 'flex-end' },
  resBar: {
    flexDirection: 'row',
    alignItems: 'center',
    minWidth: 118,
    height: 34,
    backgroundColor: PANEL,
    borderRadius: 17,
    paddingLeft: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
  },
  resValue: {
    ...Typography.subheading,
    color: '#fff',
    flex: 1,
    textAlign: 'right',
    paddingRight: 8,
  },
  resIcon: { marginRight: -4, width: 34, alignItems: 'center' },
  leftCol: { position: 'absolute', left: 10, gap: 10 },
  rightCol: { position: 'absolute', right: 10, gap: 10 },
  squareBtn: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: PANEL,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    top: -6,
    right: -6,
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    paddingHorizontal: 5,
    backgroundColor: Brand.secondary,
    borderWidth: 2,
    borderColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { color: '#fff', fontFamily: Fonts.headingExtra, fontSize: 11 },
  toast: {
    position: 'absolute',
    alignSelf: 'center',
    backgroundColor: 'rgba(16,21,43,0.92)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
  },
  toastText: { ...Typography.subheading, color: '#fff' },
  context: {
    position: 'absolute',
    left: 12,
    right: 12,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: PANEL,
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  contextColumn: { flexDirection: 'column', alignItems: 'stretch', gap: 8 },
  contextTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  contextTitle: { ...Typography.heading, color: '#fff' },
  contextLevel: { ...Typography.subheading, color: Brand.accent },
  contextSub: { ...Typography.caption, color: '#B7C1DC' },
  actions: { flexDirection: 'row', gap: 8, alignItems: 'center', flexWrap: 'wrap' },
  max: { ...Typography.subheading, color: Brand.success },
  bannerText: { ...Typography.subheading, color: '#fff', flex: 1 },
  bannerClose: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center' },
  bottomRow: {
    position: 'absolute',
    left: 12,
    right: 12,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  bigBtn: {
    width: 84,
    height: 84,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    borderWidth: 3,
    borderColor: '#fff',
    shadowColor: '#000',
    shadowOpacity: 0.35,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
  },
  playBtn: { backgroundColor: '#FF9F1C' },
  buildBtn: { backgroundColor: '#3E7BFA' },
  bigLabel: { color: '#fff', fontFamily: Fonts.headingExtra, fontSize: 16 },
  collect: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Brand.accent,
    borderRadius: 999,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderWidth: 2,
    borderColor: '#fff',
    marginBottom: 14,
  },
  collectText: { ...Typography.heading, color: '#4A3600' },
  tabs: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  modalTitle: { ...Typography.title, color: '#fff', textAlign: 'center', marginBottom: 12 },
  chips: { gap: 10 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.15)',
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  chipActive: { borderColor: Brand.primary },
  chipLocked: { opacity: 0.6 },
  swatch: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.5)',
  },
  chipText: { ...Typography.subheading, color: '#fff', flex: 1 },
  details: { gap: 8, marginBottom: 14 },
  detailRow: { ...Typography.subheading, color: '#fff' },
  detailMuted: { ...Typography.caption, color: '#B7C1DC' },
});
