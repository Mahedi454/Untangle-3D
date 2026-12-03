import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import {
  ArrowUpCircle,
  Bell,
  Check,
  Crosshair,
  ZoomIn,
  ZoomOut,
  FlipHorizontal2,
  Gem,
  Hammer,
  Home,
  Info,
  ListChecks,
  Lock,
  Medal,
  Move,
  Palette,
  Play,
  Plus,
  Settings,
  Trash2,
  Trophy,
  X,
} from 'lucide-react-native';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDecay,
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
import { LevelCompare } from '../components/kingdom/LevelCompare';
import { KingdomWorld, worldPoint, worldSize } from '../components/kingdom/KingdomWorld';
import { BuildingBadges } from '../components/kingdom/BuildingBadges';
import {
  MAX_ZOOM,
  MIN_ZOOM,
  fitCamera,
  hudSafeRect,
  kingdomBounds,
} from '../components/kingdom/camera';
import {
  RARITY_COLORS,
  THEMES,
  getBuilding,
  getTheme,
  type BuildingType,
  type KingdomTheme,
} from '../constants/buildings';
import { Brand, Gradients } from '../constants/colors';
import { GameConfig } from '../constants/gameConfig';
import type { TranslationKey } from '../constants/i18n';
import { levelFromXp } from '../constants/progression';
import { Fonts, Typography } from '../constants/typography';
import {
  totalBuilders as countBuilders,
  busyBuilders,
  finishGemCost,
  isUnderJob,
  kingdomLevel,
  expandBlock,
  footprint,
  expandCost,
  landLevel,
  landSize,
  townHallLevel,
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
import { formatCompact, formatNumber, formatPlaytime } from '../utils/formatting';

type Mode =
  { kind: 'idle' } | { kind: 'place'; type: BuildingType } | { kind: 'move'; uid: string };

const ERROR_KEYS: Record<string, TranslationKey> = {
  level: 'needPlayerLevel',
  coins: 'notEnoughCoins',
  gems: 'notEnoughGems',
  blocked: 'noSpace',
  max_level: 'maxLevel',
  builders: 'allBuildersBusy',
  limit: 'limitReached',
};

/** How far the world may be dragged past its own edge, so the kingdom can always be brought clear of the HUD. */
const PAN_SLACK = 140;

function clampPan(v: number, worldPx: number, viewPx: number): number {
  'worklet';
  const lim = Math.max(0, (worldPx - viewPx) / 2) + PAN_SLACK;
  return Math.min(lim, Math.max(-lim, v));
}

/** Kingdom HUD palette: forest panels, emerald buttons, golden Play, royal-blue Build. */
const GOLD = '#F5A623';
const ROYAL = '#347CF2';
const PANEL = 'rgba(23,59,44,0.92)';
const EDGE = 'rgba(120,214,170,0.35)';

function ResourceBar({
  value,
  icon,
  label,
  onPlus,
  tint,
}: {
  value: number;
  icon: ReactNode;
  label: string;
  onPlus?: () => void;
  /** Accent colour of the pill's border. */
  tint: string;
}) {
  return (
    <View style={[styles.resBar, { borderColor: tint }]} accessibilityLabel={`${label} ${value}`}>
      <View style={styles.resIcon}>{icon}</View>
      <Text style={styles.resValue} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
        {formatNumber(value)}
      </Text>
      {onPlus ? (
        <PressableScale
          onPress={onPlus}
          accessibilityRole="button"
          accessibilityLabel={`${label} +`}
          style={styles.plus}
        >
          <Plus size={16} color="#fff" strokeWidth={3} />
        </PressableScale>
      ) : null}
    </View>
  );
}

/** Rounded-square navigation key: emerald face, subtle highlight, optional short caption below. */
function SquareButton({
  icon,
  label,
  onPress,
  badge,
  caption,
}: {
  icon: ReactNode;
  label: string;
  onPress: () => void;
  badge?: number;
  /** Short text shown under the button (used by the left navigation). */
  caption?: string;
}) {
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={styles.squareWrap}
    >
      <View style={styles.squareBtn}>
        <LinearGradient
          colors={['#2F9E6E', '#1F6B4A']}
          start={{ x: 0, y: 0 }}
          end={{ x: 0, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
        <View style={styles.squareSheen} pointerEvents="none" />
        {icon}
      </View>
      {badge ? (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{badge}</Text>
        </View>
      ) : null}
      {caption ? (
        <Text
          style={styles.squareCaption}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.7}
        >
          {caption}
        </Text>
      ) : null}
    </PressableScale>
  );
}

function ActionButton({
  icon,
  label,
  onPress,
  tone = 'plain',
  disabled,
}: {
  icon: ReactNode;
  label: string;
  onPress: () => void;
  tone?: 'plain' | 'primary' | 'danger';
  disabled?: boolean;
}) {
  return (
    <PressableScale
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={[
        styles.action,
        tone === 'primary' && { backgroundColor: Brand.primary },
        tone === 'danger' && { backgroundColor: 'rgba(255,100,124,0.25)' },
        disabled && { opacity: 0.45 },
      ]}
    >
      {icon}
      <Text style={styles.actionLabel} numberOfLines={1}>
        {label}
      </Text>
    </PressableScale>
  );
}

/**
 * Kingdom: an immersive, landscape village. Drag (with momentum) to look around, pinch to zoom,
 * tap a building to manage it, Build to place new ones. The tab bar is hidden here; the menu button
 * returns to the main game.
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
  const [infoOpen, setInfoOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [preview, setPreview] = useState<{ col: number; row: number } | null>(null);
  const [buildersOpen, setBuildersOpen] = useState(false);
  const [view, setView] = useState({ w: 0, h: 0 });
  const { width: winW, height: winH } = useWindowDimensions();
  const portrait = winH > winW;

  const levelInfo = levelFromXp(xp);
  const info = kingdomLevel(kingdom);
  const landLvl = landLevel(kingdom);
  const land = landSize(landLvl);
  const theme = getTheme(kingdom.theme);
  const { W, H } = worldSize();

  // ---- camera: pan with momentum, pinch zoom, animated re-centring
  const panX = useSharedValue(0);
  const panY = useSharedValue(0);
  const scale = useSharedValue(1);
  const startX = useSharedValue(0);
  const startY = useSharedValue(0);
  const startScale = useSharedValue(1);
  const minZoom = useSharedValue(MIN_ZOOM);
  const vw = useSharedValue(1);
  const vh = useSharedValue(1);
  const framed = useRef('');

  // The default framing fits the whole kingdom (land, fence and every building with its height)
  // into the part of the screen that the HUD leaves free.
  const hud = useMemo(
    () => ({
      L: Math.max(insets.left, 12),
      R: Math.max(insets.right, 12),
      T: Math.max(insets.top, 8),
      B: Math.max(insets.bottom, 8),
    }),
    [insets.left, insets.right, insets.top, insets.bottom],
  );
  const fit = useCallback(
    (w: number, h: number) =>
      fitCamera(kingdomBounds(kingdom.buildings, land), hudSafeRect({ w, h }, hud), { w, h }),
    [kingdom.buildings, land, hud],
  );
  const fitRef = useRef(fit);
  fitRef.current = fit;

  // Frame the kingdom whenever the screen size or the land size changes (e.g. portrait -> landscape).
  useEffect(() => {
    if (view.w === 0) return;
    const key = `${view.w}x${view.h}|${land}`;
    if (framed.current === key) return;
    framed.current = key;
    vw.value = view.w;
    vh.value = view.h;
    minZoom.value = MIN_ZOOM;
    const f = fitRef.current(view.w, view.h);
    scale.value = f.scale;
    panX.value = clampPan(f.panX, W * f.scale, view.w);
    panY.value = clampPan(f.panY, H * f.scale, view.h);
  }, [view, land, W, H, vw, vh, minZoom, scale, panX, panY]);

  const worldStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: panX.value }, { translateY: panY.value }, { scale: scale.value }],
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
      })
      .onEnd((e) => {
        const limX = Math.max(0, (W * scale.value - vw.value) / 2) + PAN_SLACK;
        const limY = Math.max(0, (H * scale.value - vh.value) / 2) + PAN_SLACK;
        panX.value = withDecay({
          velocity: e.velocityX,
          clamp: [-limX, limX],
          deceleration: 0.994,
        });
        panY.value = withDecay({
          velocity: e.velocityY,
          clamp: [-limY, limY],
          deceleration: 0.994,
        });
      });
    const pinch = Gesture.Pinch()
      .onBegin(() => {
        startScale.value = scale.value;
      })
      .onUpdate((e) => {
        const s = Math.min(MAX_ZOOM, Math.max(minZoom.value, startScale.value * e.scale));
        scale.value = s;
        panX.value = clampPan(panX.value, W * s, vw.value);
        panY.value = clampPan(panY.value, H * s, vh.value);
      });
    return Gesture.Simultaneous(pan, pinch);
  }, [W, H, panX, panY, scale, startX, startY, startScale, vw, vh, minZoom]);

  /** Smoothly brings a world point to the middle of the screen. */
  const centreOn = useCallback(
    (wx: number, wy: number, zoom?: number) => {
      const s = zoom ?? scale.value;
      const tx = clampPan(-(wx - W / 2) * s, W * s, vw.value);
      const ty = clampPan(-(wy - H / 2) * s, H * s, vh.value);
      if (zoom !== undefined) scale.value = withTiming(s, { duration: 350 });
      panX.value = withTiming(tx, { duration: 350 });
      panY.value = withTiming(ty, { duration: 350 });
    },
    [W, H, panX, panY, scale, vw, vh],
  );

  const zoomBy = useCallback(
    (factor: number) => {
      const old = scale.value;
      const next = Math.min(MAX_ZOOM, Math.max(minZoom.value, old * factor));
      const k = next / old;
      scale.value = withTiming(next, { duration: 220 });
      panX.value = withTiming(clampPan(panX.value * k, W * next, vw.value), { duration: 220 });
      panY.value = withTiming(clampPan(panY.value * k, H * next, vh.value), { duration: 220 });
    },
    [W, H, minZoom, panX, panY, scale, vw, vh],
  );

  const recentre = useCallback(() => {
    play('click');
    const f = fit(vw.value, vh.value);
    scale.value = withTiming(f.scale, { duration: 350 });
    panX.value = withTiming(clampPan(f.panX, W * f.scale, vw.value), { duration: 350 });
    panY.value = withTiming(clampPan(f.panY, H * f.scale, vh.value), { duration: 350 });
  }, [W, H, fit, panX, panY, play, scale, vw, vh]);

  const hasJobs = kingdom.buildings.some((b) => b.job);
  useEffect(() => {
    const tick = () => {
      const n = Date.now();
      useProgressStore.getState().settleKingdom(n);
      setNow(n);
    };
    tick();
    const id = setInterval(tick, hasJobs ? 1000 : 15000);
    return () => clearInterval(id);
  }, [hasJobs]);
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
  const jobs = useMemo(() => {
    const out: Record<string, { kind: 'build' | 'upgrade'; label: string }> = {};
    for (const b of kingdom.buildings) {
      if (b.job && isUnderJob(b, now)) {
        out[b.uid] = { kind: b.job.kind, label: formatPlaytime((b.job.endsAt - now) / 1000) };
      }
    }
    return out;
  }, [kingdom.buildings, now]);
  const expandBlocked = expandBlock(kingdom);
  const totalBuilders = countBuilders(kingdom, now);
  const freeCount = totalBuilders - busyBuilders(kingdom, now);
  const selectedBuilding = kingdom.buildings.find((b) => b.uid === selected) ?? null;
  const selectedDef = selectedBuilding ? getBuilding(selectedBuilding.type) : null;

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

  const select = (uid: string | null) => {
    setSelected(uid);
    if (!uid) return;
    const b = store().kingdom.buildings.find((x) => x.uid === uid);
    if (!b) return;
    const def = getBuilding(b.type);
    const [wx, wy] = worldPoint(b.col + (def.w - 1) / 2, b.row + (def.h - 1) / 2);
    centreOn(wx, wy);
  };

  const onTilePress = (col: number, row: number) => {
    if (mode.kind === 'place' || mode.kind === 'move') {
      if (!highlight?.has(`${col},${row}`)) return;
      if (mode.kind === 'place' && (mode.type === 'wall' || mode.type === 'gate')) {
        // fences go down with a single tap
        const r = store().buildBuilding(mode.type, col, row);
        if (r.ok) play('move');
        else fail(r);
        return;
      }
      play('click');
      setPreview({ col, row });
    } else {
      // tapping the ground of a building that is hidden behind another one selects it
      const hit = store().kingdom.buildings.find((b) =>
        footprint(b.type, b.col, b.row).some((c) => c.col === col && c.row === row),
      );
      if (hit) select(hit.uid);
      else setSelected(null);
    }
  };

  const onBuildingPress = (uid: string) => {
    if (mode.kind !== 'idle') return;
    play('click');
    select(selected === uid ? null : uid);
  };

  const cancelMode = () => {
    setMode({ kind: 'idle' });
    setPreview(null);
  };

  const confirmPlacement = () => {
    if (!preview) return;
    if (mode.kind === 'place') {
      const r = store().buildBuilding(mode.type, preview.col, preview.row);
      if (r.ok && (mode.type === 'wall' || mode.type === 'gate')) {
        // fences are laid one tile after another
        play('move');
        setPreview(null);
      } else if (r.ok) {
        play('victory');
        cancelMode();
        select(r.uid ?? null);
        setToast(t('built'));
      } else fail(r);
    } else if (mode.kind === 'move') {
      const r = store().moveBuilding(mode.uid, preview.col, preview.row);
      if (r.ok) {
        play('move');
        cancelMode();
      } else fail(r);
    }
  };

  const finishJobNow = (uid: string) => {
    const r = store().finishNow(uid);
    if (r.ok) {
      play('victory');
      setToast(t('built'));
    } else fail(r);
  };

  const expand = () => {
    const r = store().expandLand();
    if (r.ok) {
      play('victory');
      setToast(t('landExpanded'));
    } else if (r.error === 'coins') setToast(t('notEnoughCoins'));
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

  const goTo = (href: '/home' | '/modes' | '/compete' | '/profile' | '/settings') => {
    setMenuOpen(false);
    router.replace(href);
  };

  const L = Math.max(insets.left, 12);
  const R = Math.max(insets.right, 12);
  const T = Math.max(insets.top, 8);
  const B = Math.max(insets.bottom, 8);
  const busy = mode.kind !== 'idle' || selectedBuilding !== null;
  const unlockedThemes = THEMES.filter((th) => th.unlockLevel <= info.level);
  const upCost = selectedBuilding ? upgradeCost(selectedBuilding) : null;
  const notifCount = progress.claimableMissions + (pendingTotal > 0 ? 1 : 0);

  const levelNow = progress.currentLevel;
  const rewardMin = GameConfig.baseCoinsPerLevel + GameConfig.coinsPerStar;
  const rewardMax = GameConfig.baseCoinsPerLevel + GameConfig.coinsPerStar * 3;

  return (
    <View style={[styles.root, { backgroundColor: theme.ground }]}>
      <StatusBar hidden />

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
                kingdomLevel={landLvl}
                selectedUid={selected}
                highlight={highlight}
                ghostType={ghostType}
                pending={pending}
                jobs={jobs}
                preview={ghostType && preview ? { type: ghostType, ...preview } : null}
                onTilePress={onTilePress}
                onBuildingPress={onBuildingPress}
              />
            </Animated.View>
          </GestureDetector>
        ) : null}
      </View>

      {/* level, job and coin badges: screen space, so they stay small and readable at every zoom */}
      {view.w > 0 ? (
        <BuildingBadges
          buildings={kingdom.buildings}
          pending={pending}
          jobs={jobs}
          scale={scale}
          panX={panX}
          panY={panY}
          viewW={view.w}
          viewH={view.h}
        />
      ) : null}

      {/* TOP LEFT: player, levels, xp, achievements */}
      <View
        style={[
          styles.topLeft,
          portrait ? { top: T, left: L, right: R + 128 } : { top: T, left: L },
        ]}
        pointerEvents="box-none"
      >
        <PressableScale
          onPress={() => setDetailsOpen(true)}
          accessibilityRole="button"
          accessibilityLabel={`${t('kingdomOf')} ${name}`}
          style={[styles.profile, portrait && { maxWidth: undefined }]}
        >
          <View>
            <Avatar name={name} index={progress.avatar} size={44} />
            <View style={styles.levelBadge}>
              <Text style={styles.levelBadgeText}>{levelInfo.level}</Text>
            </View>
          </View>
          <View style={styles.profileText}>
            <Text style={styles.profileName} numberOfLines={1}>
              {name}
            </Text>
            <Text style={styles.profileSub} numberOfLines={1}>
              {t('playerLevel')} {levelInfo.level} · {t('kingdomLevel')} {info.level}
            </Text>
            <View style={styles.xpRow}>
              <View style={{ flex: 1 }}>
                <ProgressBar progress={levelInfo.progress} height={7} colors={Gradients.progress} />
              </View>
              <Text style={styles.xpText} numberOfLines={1}>
                {formatCompact(levelInfo.current)}/{formatCompact(levelInfo.needed)} XP
              </Text>
            </View>
          </View>
        </PressableScale>
      </View>

      {/* TOP RIGHT: resources */}
      <View
        style={[styles.topRight, portrait ? styles.topRightCol : null, { top: T, right: R }]}
        pointerEvents="box-none"
      >
        <ResourceBar
          value={coins}
          label={t('coinsEarned')}
          tint={GOLD}
          icon={<CoinIcon size={22} />}
          onPlus={() => router.replace('/modes')}
        />
        <ResourceBar
          value={gems}
          label={t('gems')}
          tint="#45E6D2"
          icon={<Gem size={22} color={Brand.cyan} fill="rgba(69,230,210,0.3)" />}
          onPlus={() => router.replace('/missions')}
        />
        <PressableScale
          onPress={() => setBuildersOpen(true)}
          accessibilityRole="button"
          accessibilityLabel={`${t('builders')} ${freeCount}/${totalBuilders}`}
          style={[styles.resBar, { borderColor: ROYAL }]}
        >
          <View style={styles.resIcon}>
            <Hammer size={22} color={GOLD} />
          </View>
          <Text style={styles.resValue}>
            {freeCount}/{totalBuilders}
          </Text>
        </PressableScale>
      </View>

      {/* LEFT: tasks, leaderboard, achievements, notifications (with short captions) */}
      {!busy ? (
        <View
          style={[styles.leftCol, { left: L, top: portrait ? T + 112 : T + 68 }]}
          pointerEvents="box-none"
        >
          <SquareButton
            label={t('missions')}
            caption={t('missions')}
            badge={progress.claimableMissions}
            icon={<ListChecks size={22} color="#fff" />}
            onPress={() => router.replace('/missions')}
          />
          <SquareButton
            label={t('leaderboard')}
            caption={t('leaderboard')}
            icon={<Medal size={22} color="#fff" />}
            onPress={() => router.replace('/leaderboard')}
          />
          <SquareButton
            label={t('achievements')}
            caption={t('achievements')}
            icon={<Trophy size={22} color={GOLD} />}
            onPress={() => router.replace('/achievements')}
          />
          <SquareButton
            label={t('notifications')}
            caption={t('notifications')}
            badge={notifCount}
            icon={<Bell size={22} color="#fff" />}
            onPress={() => setNotifOpen(true)}
          />
        </View>
      ) : null}

      {/* RIGHT: settings, customization, zoom in, zoom out, centre, home */}
      {!busy ? (
        <View
          style={[styles.rightCol, { right: R, top: portrait ? T + 142 : T + 56 }]}
          pointerEvents="box-none"
        >
          <SquareButton
            label={t('settings')}
            icon={<Settings size={22} color="#fff" />}
            onPress={() => router.replace('/settings')}
          />
          <SquareButton
            label={t('islandTheme')}
            icon={<Palette size={22} color="#fff" />}
            onPress={() => setThemeOpen(true)}
          />
          <SquareButton
            label="Zoom in"
            icon={<ZoomIn size={22} color="#fff" />}
            onPress={() => zoomBy(1.6)}
          />
          <SquareButton
            label="Zoom out"
            icon={<ZoomOut size={22} color="#fff" />}
            onPress={() => zoomBy(1 / 1.6)}
          />
          <SquareButton
            label={t('recenter')}
            icon={<Crosshair size={22} color="#fff" />}
            onPress={recentre}
          />
          <SquareButton
            label={t('backToGame')}
            icon={<Home size={22} color="#fff" />}
            onPress={() => setMenuOpen(true)}
          />
        </View>
      ) : null}

      {toast ? (
        <View style={[styles.toast, { top: T + 10 }]} pointerEvents="none">
          <Text style={styles.toastText}>{toast}</Text>
        </View>
      ) : null}

      {/* BOTTOM CENTRE: collect, or the placing banner, or the selected building's actions */}
      {mode.kind !== 'idle' ? (
        <View style={[styles.banner, { bottom: B }]}>
          <Text style={styles.bannerText} numberOfLines={2}>
            {mode.kind === 'place'
              ? `${t('placeHint')}: ${t(`bld_${mode.type}` as TranslationKey)}`
              : t('moveHint')}
          </Text>
          {preview ? (
            <PressableScale
              onPress={confirmPlacement}
              accessibilityRole="button"
              accessibilityLabel={t('confirm')}
              style={[styles.bannerClose, { backgroundColor: Brand.success }]}
            >
              <Check size={22} color="#fff" strokeWidth={3} />
            </PressableScale>
          ) : null}
          <PressableScale
            onPress={cancelMode}
            accessibilityRole="button"
            accessibilityLabel={t('cancel')}
            style={styles.bannerClose}
          >
            <X size={20} color="#fff" />
          </PressableScale>
        </View>
      ) : selectedBuilding && selectedDef ? (
        <View style={[styles.contextBar, { bottom: B }]}>
          <View style={styles.contextHead}>
            <View
              style={[styles.rarityDot, { backgroundColor: RARITY_COLORS[selectedDef.rarity] }]}
            />
            <Text style={styles.contextTitle} numberOfLines={1}>
              {t(`bld_${selectedBuilding.type}` as TranslationKey)}
            </Text>
            <Text style={styles.contextLevel}>
              {jobs[selectedBuilding.uid]
                ? `${t(jobs[selectedBuilding.uid].kind === 'build' ? 'constructing' : 'upgrading')} · ${jobs[selectedBuilding.uid].label}`
                : `${t('level')} ${selectedBuilding.level}/${selectedDef.maxLevel}`}
            </Text>
            <PressableScale
              onPress={() => setSelected(null)}
              accessibilityRole="button"
              accessibilityLabel={t('cancel')}
              style={styles.closeBtn}
            >
              <X size={18} color="#fff" />
            </PressableScale>
          </View>
          <View style={styles.actionRow}>
            {selectedBuilding.job && isUnderJob(selectedBuilding, now) ? (
              <ActionButton
                icon={<Gem size={22} color={Brand.cyan} />}
                label={`${t('finishNow')} ${finishGemCost(selectedBuilding.job.endsAt - now)}`}
                tone="primary"
                onPress={() => finishJobNow(selectedBuilding.uid)}
              />
            ) : upCost !== null ? (
              <ActionButton
                icon={<ArrowUpCircle size={22} color="#fff" />}
                label={`${t('upgrade')} ${formatCompact(upCost)}`}
                tone="primary"
                onPress={upgrade}
              />
            ) : (
              <ActionButton
                icon={<ArrowUpCircle size={22} color={Brand.success} />}
                label={t('maxLevel')}
                disabled
                onPress={() => undefined}
              />
            )}
            {selectedDef.production && (pending[selectedBuilding.uid] ?? 0) > 0 ? (
              <ActionButton
                icon={<CoinIcon size={22} />}
                label={`${t('collect')} ${pending[selectedBuilding.uid]}`}
                onPress={collect}
              />
            ) : null}
            <ActionButton
              icon={<Info size={22} color="#fff" />}
              label={t('info')}
              onPress={() => setInfoOpen(true)}
            />
            <ActionButton
              icon={<Move size={22} color="#fff" />}
              label={t('moveBuilding')}
              onPress={() => {
                setPreview(null);
                setMode({ kind: 'move', uid: selectedBuilding.uid });
              }}
            />
            <ActionButton
              icon={<FlipHorizontal2 size={22} color="#fff" />}
              label={t('flipBuilding')}
              onPress={() => store().flipBuilding(selectedBuilding.uid)}
            />
            <ActionButton
              icon={<Trash2 size={22} color={Brand.danger} />}
              label={`${t('sell')} +${sellRefund(selectedBuilding)}`}
              tone="danger"
              onPress={sell}
            />
          </View>
        </View>
      ) : pendingTotal > 0 ? (
        <PressableScale
          onPress={collect}
          accessibilityRole="button"
          accessibilityLabel={`${t('collect')} ${pendingTotal}`}
          style={[styles.collect, { bottom: portrait ? B + 76 : B }]}
        >
          <CoinIcon size={22} />
          <Text style={styles.collectText}>+{formatCompact(pendingTotal)}</Text>
        </PressableScale>
      ) : null}

      {/* BOTTOM: Play and Build share one aligned row above the safe area */}
      {!busy ? (
        <View style={[styles.bottomBar, { left: L, right: R, bottom: B }]} pointerEvents="box-none">
          <PressableScale
            onPress={() => router.replace('/modes')}
            accessibilityRole="button"
            accessibilityLabel={`${t('challenge')}, ${t('rewardPreview')} +${rewardMin}-${rewardMax}`}
            style={styles.challenge}
          >
            <Play size={28} color="#fff" fill="#fff" />
            <View style={{ flexShrink: 1 }}>
              <Text style={styles.challengeTitle}>{t('play')}</Text>
              <View style={styles.rewardRow}>
                <Text style={styles.challengeSub} numberOfLines={1}>
                  {t('level')} {levelNow}
                </Text>
                <CoinIcon size={12} />
                <Text style={styles.rewardText} numberOfLines={1}>
                  +{rewardMin}-{rewardMax}
                </Text>
              </View>
            </View>
          </PressableScale>
          <PressableScale
            onPress={() => setShopOpen(true)}
            accessibilityRole="button"
            accessibilityLabel={t('build')}
            style={styles.build}
          >
            <Hammer size={30} color="#fff" />
            <Text style={styles.buildLabel}>{t('build')}</Text>
          </PressableScale>
        </View>
      ) : null}

      <BuildingShop
        visible={shopOpen}
        kingdom={kingdom}
        playerLevel={levelInfo.level}
        coins={coins}
        gems={gems}
        onClose={() => setShopOpen(false)}
        onPick={(type) => {
          setShopOpen(false);
          setSelected(null);
          setPreview(null);
          setMode({ kind: 'place', type });
        }}
      />

      {/* building info */}
      <Modal
        dark
        visible={infoOpen && selectedBuilding !== null}
        onRequestClose={() => setInfoOpen(false)}
      >
        {selectedBuilding && selectedDef ? (
          <View style={styles.modalBody}>
            <Text style={styles.modalTitle}>
              {t(`bld_${selectedBuilding.type}` as TranslationKey)}
            </Text>
            <Text style={[styles.rarityText, { color: RARITY_COLORS[selectedDef.rarity] }]}>
              {t(selectedDef.rarity)} · {t('level')} {selectedBuilding.level}/{selectedDef.maxLevel}
            </Text>
            <LevelCompare
              type={selectedBuilding.type}
              level={selectedBuilding.level}
              levelLabel={t('level')}
            />
            <Text style={styles.detailMuted}>{selectedDef.description}</Text>
            <Text style={styles.detailRow}>
              {t('footprint')}: {selectedDef.w}x{selectedDef.h}
            </Text>
            <Text style={styles.detailRow}>
              {t('kingdomPointsLabel')}: {selectedDef.points * selectedBuilding.level}
            </Text>
            {selectedDef.production ? (
              <Text style={styles.detailRow}>
                {t('income')}: {selectedDef.production[selectedBuilding.level - 1]} {t('perHour')}
              </Text>
            ) : null}
            <Text style={styles.detailRow}>
              {t('refund')}: {sellRefund(selectedBuilding)}
            </Text>
            <CustomButton
              label={t('done')}
              variant="primary"
              fullWidth
              onPress={() => setInfoOpen(false)}
            />
          </View>
        ) : null}
      </Modal>

      {/* notifications: real things waiting for the player */}
      <Modal dark visible={notifOpen} onRequestClose={() => setNotifOpen(false)}>
        <View style={styles.modalBody}>
          <Text style={styles.modalTitle}>{t('notifications')}</Text>
          {notifCount === 0 ? <Text style={styles.detailMuted}>{t('nothingNew')}</Text> : null}
          {progress.claimableMissions > 0 ? (
            <CustomButton
              label={`${progress.claimableMissions} ${t('missionsReady')}`}
              variant="primary"
              fullWidth
              onPress={() => {
                setNotifOpen(false);
                router.replace('/missions');
              }}
            />
          ) : null}
          {pendingTotal > 0 ? (
            <CustomButton
              label={`${pendingTotal} ${t('coinsWaiting')}`}
              variant="accent"
              fullWidth
              onPress={() => {
                collect();
                setNotifOpen(false);
              }}
            />
          ) : null}
          <CustomButton
            label={t('done')}
            variant="ghost"
            ghostColor="#B7C1DC"
            onPress={() => setNotifOpen(false)}
          />
        </View>
      </Modal>

      {/* back to the main game */}
      <Modal dark visible={menuOpen} onRequestClose={() => setMenuOpen(false)}>
        <View style={styles.modalBody}>
          <Text style={styles.modalTitle}>{t('backToGame')}</Text>
          <CustomButton
            label={t('home')}
            variant="primary"
            fullWidth
            onPress={() => goTo('/home')}
          />
          <CustomButton
            label={t('play')}
            variant="success"
            fullWidth
            onPress={() => goTo('/modes')}
          />
          <CustomButton
            label={t('compete')}
            variant="secondary"
            fullWidth
            onPress={() => goTo('/compete')}
          />
          <CustomButton
            label={t('profile')}
            variant="accent"
            fullWidth
            onPress={() => goTo('/profile')}
          />
          <CustomButton
            label={t('cancel')}
            variant="ghost"
            ghostColor="#B7C1DC"
            onPress={() => setMenuOpen(false)}
          />
        </View>
      </Modal>

      <Modal dark visible={buildersOpen} onRequestClose={() => setBuildersOpen(false)}>
        <View style={styles.modalBody}>
          <Text style={styles.modalTitle}>
            {t('builders')} {freeCount}/{totalBuilders} {t('buildersFree')}
          </Text>
          {Object.keys(jobs).length === 0 ? (
            <Text style={styles.detailMuted}>{t('noJobs')}</Text>
          ) : (
            kingdom.buildings
              .filter((b) => jobs[b.uid])
              .map((b) => (
                <View key={b.uid} style={styles.jobRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.detailRow} numberOfLines={1}>
                      {t(`bld_${b.type}` as TranslationKey)}
                    </Text>
                    <Text style={styles.detailMuted}>
                      {t(b.job?.kind === 'build' ? 'constructing' : 'upgrading')} ·{' '}
                      {jobs[b.uid].label} {t('timeLeft')}
                    </Text>
                  </View>
                  <ActionButton
                    icon={<Gem size={18} color={Brand.cyan} />}
                    label={`${finishGemCost((b.job?.endsAt ?? now) - now)}`}
                    tone="primary"
                    onPress={() => finishJobNow(b.uid)}
                  />
                </View>
              ))
          )}
          <CustomButton
            label={t('done')}
            variant="primary"
            fullWidth
            onPress={() => setBuildersOpen(false)}
          />
        </View>
      </Modal>

      <Modal dark visible={themeOpen} onRequestClose={() => setThemeOpen(false)}>
        <View style={styles.modalBody}>
          <Text style={styles.modalTitle}>{t('islandTheme')}</Text>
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

      <Modal dark visible={detailsOpen} onRequestClose={() => setDetailsOpen(false)}>
        <View style={styles.modalBody}>
          <Text style={styles.modalTitle}>
            {t('kingdomOf')} {name}
          </Text>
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
          <Text style={styles.detailRow}>
            {t('townHallLevel')}: {townHallLevel(kingdom)}
          </Text>
          {expandBlocked === 'max' ? (
            <Text style={styles.detailMuted}>{t('landMax')}</Text>
          ) : expandBlocked === 'kingdom_level' ? (
            <Text style={styles.detailMuted}>
              {t('expandNeedsLevel')} {landLvl + 1}
            </Text>
          ) : null}
          {expandBlocked !== 'max' ? (
            <CustomButton
              label={`${t('expandLand')} · ${formatCompact(expandCost(landLvl))}`}
              variant="accent"
              fullWidth
              disabled={expandBlocked !== null}
              onPress={expand}
            />
          ) : null}
          <CustomButton
            label={t('done')}
            variant="primary"
            fullWidth
            onPress={() => setDetailsOpen(false)}
          />
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  jobRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  root: { flex: 1, overflow: 'hidden' },
  world: { position: 'absolute' },
  topLeft: { position: 'absolute' },
  profile: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: PANEL,
    borderRadius: 22,
    padding: 7,
    paddingRight: 14,
    borderWidth: 2,
    borderBottomWidth: 4,
    borderColor: 'rgba(255,255,255,0.35)',
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 5,
    maxWidth: 330,
  },
  levelBadge: {
    position: 'absolute',
    left: -5,
    bottom: -5,
    minWidth: 22,
    height: 22,
    paddingHorizontal: 4,
    borderRadius: 11,
    backgroundColor: Brand.primary,
    borderWidth: 2,
    borderColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  levelBadgeText: { color: '#fff', fontFamily: Fonts.headingExtra, fontSize: 11 },
  profileText: { gap: 2, width: 130 },
  profileName: { ...Typography.subheading, color: '#fff', fontSize: 14 },
  profileSub: { ...Typography.caption, color: '#B7C1DC', fontSize: 11 },
  trophy: { alignItems: 'center', gap: 1 },
  trophyText: { ...Typography.caption, color: Brand.accent },
  topRight: { position: 'absolute', flexDirection: 'row', gap: 8, alignItems: 'center' },
  topRightCol: { flexDirection: 'column', alignItems: 'flex-end', gap: 6, width: 120 },
  resBar: {
    flexDirection: 'row',
    alignItems: 'center',
    minWidth: 96,
    width: '100%',
    height: 36,
    backgroundColor: PANEL,
    borderRadius: 18,
    paddingHorizontal: 6,
    borderWidth: 2,
    borderBottomWidth: 3,
    gap: 4,
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
  resIcon: { width: 26, alignItems: 'center' },
  resValue: { ...Typography.subheading, color: '#fff', flex: 1, textAlign: 'center', fontSize: 15 },
  plus: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: Brand.success,
    borderWidth: 2,
    borderColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  leftCol: { position: 'absolute', gap: 16 },
  rightCol: { position: 'absolute', gap: 14 },
  squareWrap: { width: 64, alignItems: 'center' },
  squareBtn: {
    width: 48,
    height: 52,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.45)',
    borderBottomWidth: 5,
    borderBottomColor: '#124A32',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 3 },
    elevation: 5,
  },
  squareCaption: {
    marginTop: 2,
    width: 64,
    textAlign: 'center',
    color: '#F5F1E8',
    fontFamily: Fonts.heading,
    fontSize: 10,
    textShadowColor: 'rgba(0,0,0,0.7)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  bottomBar: { position: 'absolute', flexDirection: 'row', gap: 12 },
  xpRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  xpText: { ...Typography.caption, color: '#F5F1E8', fontSize: 10 },
  squareSheen: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '44%',
    backgroundColor: 'rgba(255,255,255,0.18)',
  },
  badge: {
    position: 'absolute',
    top: -6,
    right: -6,
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    paddingHorizontal: 4,
    backgroundColor: Brand.secondary,
    borderWidth: 2,
    borderColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { color: '#fff', fontFamily: Fonts.headingExtra, fontSize: 10 },
  toast: {
    position: 'absolute',
    alignSelf: 'center',
    backgroundColor: 'rgba(16,21,43,0.92)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
  },
  toastText: { ...Typography.subheading, color: '#fff' },
  challenge: {
    flex: 1,
    height: 64,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: GOLD,
    borderRadius: 20,
    paddingHorizontal: 14,
    borderWidth: 3,
    borderBottomWidth: 8,
    borderBottomColor: '#B26F00',
    borderColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
  },
  challengeTitle: { color: '#fff', fontFamily: Fonts.headingExtra, fontSize: 20, lineHeight: 24 },
  challengeSub: { color: 'rgba(255,255,255,0.9)', ...Typography.caption },
  rewardRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  rewardText: { color: '#fff', ...Typography.caption },
  build: {
    flex: 1,
    height: 64,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: ROYAL,
    borderRadius: 20,
    borderWidth: 3,
    borderBottomWidth: 8,
    borderBottomColor: '#1F55B8',
    borderColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
  },
  buildLabel: { color: '#fff', fontFamily: Fonts.headingExtra, fontSize: 20 },
  collect: {
    position: 'absolute',
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Brand.accent,
    borderRadius: 999,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderWidth: 2,
    borderBottomWidth: 6,
    borderBottomColor: '#B7791A',
    borderColor: '#fff',
  },
  collectText: { ...Typography.heading, color: '#4A3600' },
  banner: {
    position: 'absolute',
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: PANEL,
    borderRadius: 18,
    paddingLeft: 16,
    paddingRight: 8,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: EDGE,
    maxWidth: '70%',
  },
  bannerText: { ...Typography.subheading, color: '#fff', flexShrink: 1 },
  bannerClose: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  contextBar: {
    position: 'absolute',
    alignSelf: 'center',
    backgroundColor: PANEL,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: EDGE,
    gap: 6,
    maxWidth: '92%',
  },
  contextHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  rarityDot: { width: 10, height: 10, borderRadius: 5 },
  contextTitle: { ...Typography.subheading, color: '#fff', flexShrink: 1 },
  contextLevel: { ...Typography.caption, color: Brand.accent },
  closeBtn: {
    marginLeft: 'auto',
    width: 30,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap', justifyContent: 'center' },
  action: {
    minWidth: 78,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    gap: 2,
  },
  actionLabel: { ...Typography.caption, color: '#fff', fontSize: 11 },
  modalBody: { gap: 10 },
  modalTitle: { ...Typography.title, color: '#fff', textAlign: 'center' },
  rarityText: { ...Typography.subheading, textAlign: 'center' },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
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
  detailRow: { ...Typography.subheading, color: '#fff' },
  detailMuted: { ...Typography.caption, color: '#B7C1DC' },
});
