import { useLocalSearchParams, useRouter } from 'expo-router';
import { Heart, Home, Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react-native';
import { useEffect } from 'react';
import { BackHandler, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CustomButton } from '../components/common/CustomButton';
import { IconButton } from '../components/common/IconButton';
import { Modal } from '../components/common/Modal';
import { Screen } from '../components/layout/Screen';
import { BattleBanner } from '../components/game/BattleBanner';
import { GameBoard } from '../components/game/GameBoard';
import { GameTimer } from '../components/game/GameTimer';
import { HintButton } from '../components/game/HintButton';
import { MoveCounter } from '../components/game/MoveCounter';
import { ScoreDisplay } from '../components/game/ScoreDisplay';
import { UndoButton } from '../components/game/UndoButton';
import { DefeatModal, VictoryModal } from '../components/game/VictoryModal';
import { Brand } from '../constants/colors';
import { getBand } from '../constants/levels';
import { Typography } from '../constants/typography';
import { useT, useTheme } from '../hooks/useGame';
import { useSound } from '../hooks/useSound';
import { useGameTimer } from '../hooks/useTimer';
import { useGameStore } from '../store/gameStore';
import { useProgressStore } from '../store/progressStore';
import { useSettingsStore } from '../store/settingsStore';

type Mode = 'level' | 'endless' | 'daily';

function parseMode(v: string | string[] | undefined): Mode {
  const s = Array.isArray(v) ? v[0] : v;
  return s === 'endless' || s === 'daily' ? s : 'level';
}

export default function GameScreen() {
  const t = useT();
  const theme = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const params = useLocalSearchParams<{ mode?: string; level?: string; battle?: string }>();
  const mode = parseMode(params.mode);
  const isBattle = params.battle === '1';
  const requestedLevel = Math.max(1, parseInt(String(params.level ?? '1'), 10) || 1);

  const { click } = useSound();
  const sound = useSettingsStore((s) => s.sound);
  const music = useSettingsStore((s) => s.music);
  const updateSettings = useSettingsStore((s) => s.update);

  const status = useGameStore((s) => s.status);
  const level = useGameStore((s) => s.level);
  const config = useGameStore((s) => s.config);
  const intersections = useGameStore((s) => s.session?.intersections ?? 0);
  const endless = useGameStore((s) => s.endless);
  const best = useProgressStore((s) => s.completed[String(level)]?.score ?? 0);
  const pause = useGameStore((s) => s.pause);
  const resume = useGameStore((s) => s.resume);
  const restart = useGameStore((s) => s.restart);

  useGameTimer();

  // Start the requested game when the screen mounts; leaving the screen ends the run.
  useEffect(() => {
    const store = useGameStore.getState();
    if (mode === 'endless') store.startEndless();
    else if (mode === 'daily') store.startDaily();
    else if (isBattle) store.startBattle(requestedLevel);
    else store.startLevel(requestedLevel);
    return () => {
      useGameStore.getState().quit();
    };
  }, [mode, requestedLevel, isBattle]);

  // Android hardware back: pause instead of leaving mid-game.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      const s = useGameStore.getState().status;
      if (s === 'playing') {
        useGameStore.getState().pause();
        return true;
      }
      if (s === 'paused') {
        useGameStore.getState().resume();
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, []);

  const goHome = () => {
    useGameStore.getState().quit();
    router.dismissTo('/home');
  };

  const exit = () => {
    useGameStore.getState().quit();
    if (router.canGoBack()) router.back();
    else router.replace('/home');
  };

  const landscape = width > height;
  const boardSize = landscape
    ? Math.floor(Math.min(height - insets.top - insets.bottom - 24, width * 0.52))
    : Math.floor(Math.min(width - 32, (height - insets.top - insets.bottom) * 0.56));
  const band = config ? getBand(config.difficulty) : null;
  const title =
    mode === 'endless'
      ? `${t('round')} ${endless.round}`
      : mode === 'daily'
        ? t('dailyChallenge')
        : `${t('level')} ${level}`;

  const score = mode === 'endless' ? endless.score : best;
  const scoreLabel = mode === 'endless' ? t('score') : t('best');

  const modals = (
    <>
      <Modal visible={status === 'paused'} onRequestClose={resume}>
        <Text style={[styles.pauseTitle, { color: theme.text }]}>{t('paused')}</Text>
        <View style={styles.pauseBody}>
          <CustomButton
            label={t('resume')}
            variant="success"
            size="lg"
            fullWidth
            icon={<Play size={22} color="#fff" fill="#fff" />}
            onPress={resume}
          />
          <CustomButton
            label={t('restart')}
            variant="primary"
            fullWidth
            icon={<RotateCcw size={20} color="#fff" />}
            onPress={restart}
          />
          <View style={styles.toggles}>
            <IconButton
              size={48}
              label={t('sound')}
              caption={t('sound')}
              active={sound}
              icon={(c) =>
                sound ? <Volume2 size={20} color={c} /> : <VolumeX size={20} color={c} />
              }
              onPress={() => updateSettings({ sound: !sound })}
              silent
            />
            <IconButton
              size={48}
              label={t('music')}
              caption={t('music')}
              active={music}
              icon={(c) =>
                music ? <Volume2 size={20} color={c} /> : <VolumeX size={20} color={c} />
              }
              onPress={() => updateSettings({ music: !music })}
              silent
            />
          </View>
          <CustomButton
            label={t('quit')}
            variant="ghost"
            ghostColor={Brand.danger}
            icon={<Home size={20} color={Brand.danger} />}
            onPress={() => {
              click();
              exit();
            }}
          />
        </View>
      </Modal>

      <VictoryModal
        onNextLevel={() => useGameStore.getState().startLevel(useGameStore.getState().level + 1)}
        onExit={exit}
      />
      <DefeatModal onExit={exit} />
    </>
  );

  const pauseHomeButtons = (
    <>
      <IconButton
        size={46}
        label={t('pause')}
        icon={(c) => <Pause size={22} color={c} />}
        onPress={pause}
      />
      <IconButton
        size={46}
        label={t('goHome')}
        icon={(c) => <Home size={22} color={c} />}
        onPress={goHome}
      />
    </>
  );
  const titleEl = (
    <View style={styles.titleWrap}>
      <Text style={[styles.title, { color: theme.text }]} accessibilityRole="header">
        {title}
      </Text>
      {band ? (
        <View style={[styles.chip, { backgroundColor: band.color }]}>
          <Text style={styles.chipText}>{t(band.id)}</Text>
        </View>
      ) : null}
    </View>
  );
  const soundButton = (
    <>
      <IconButton
        size={46}
        label={sound ? 'Sound on' : 'Sound off'}
        active={!sound}
        icon={(c) => (sound ? <Volume2 size={22} color={c} /> : <VolumeX size={22} color={c} />)}
        onPress={() => updateSettings({ sound: !sound })}
        silent
      />
    </>
  );
  const hudEl = (
    <View style={[styles.hud, { backgroundColor: theme.surfaceStrong, borderColor: theme.border }]}>
      <GameTimer />
      <ScoreDisplay label={scoreLabel} value={score} />
      <MoveCounter />
      <ScoreDisplay
        label={t('crossings')}
        value={intersections}
        color={intersections === 0 ? Brand.success : Brand.danger}
      />
    </View>
  );
  const extrasEl = (
    <>
      <BattleBanner />

      {mode === 'endless' ? (
        <View style={styles.endlessRow}>
          <View style={styles.hearts} accessibilityLabel={`${t('lives')} ${endless.lives}`}>
            {Array.from({ length: 3 }, (_, i) => (
              <Heart
                key={i}
                size={20}
                color={Brand.danger}
                fill={i < endless.lives ? Brand.danger : 'transparent'}
                opacity={i < endless.lives ? 1 : 0.35}
              />
            ))}
          </View>
          <Text style={[styles.streak, { color: theme.textMuted }]}>
            {t('streak')}: {endless.streak}
          </Text>
        </View>
      ) : null}
    </>
  );
  const boardEl = (
    <View style={styles.boardWrap}>
      {status === 'paused' ? (
        <View
          style={[
            styles.hidden,
            {
              width: boardSize,
              height: boardSize,
              borderColor: theme.border,
              backgroundColor: theme.surfaceStrong,
            },
          ]}
        >
          <Pause size={54} color={theme.textMuted} />
        </View>
      ) : (
        <GameBoard size={boardSize} />
      )}
    </View>
  );
  const actionsEl = (
    <View style={styles.actions}>
      <UndoButton />
      <HintButton />
      <IconButton
        label={t('restart')}
        caption={t('restart')}
        silent={false}
        icon={(c) => <RotateCcw size={24} color={c} />}
        onPress={restart}
      />
    </View>
  );

  if (landscape) {
    return (
      <Screen fullWidth bottomInset={false}>
        <View style={styles.landRow}>
          <View style={styles.landBoard}>{boardEl}</View>
          <View style={styles.landSide}>
            <View style={styles.landHeader}>
              <View style={styles.landButtons}>
                {pauseHomeButtons}
                {soundButton}
              </View>
              {titleEl}
            </View>
            {hudEl}
            {extrasEl}
            {actionsEl}
          </View>
        </View>
        {modals}
      </Screen>
    );
  }

  return (
    <Screen>
      <View style={styles.header}>
        <View style={styles.headerSide}>{pauseHomeButtons}</View>
        {titleEl}
        <View style={[styles.headerSide, styles.headerRight]}>{soundButton}</View>
      </View>

      {hudEl}

      {extrasEl}

      {boardEl}

      {actionsEl}

      {modals}
    </Screen>
  );
}

const styles = StyleSheet.create({
  landRow: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 16 },
  landBoard: { alignItems: 'center', justifyContent: 'center' },
  landSide: { flex: 1, justifyContent: 'center', gap: 6 },
  landHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  landButtons: { flexDirection: 'row', gap: 6 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  headerSide: { width: 104, flexDirection: 'row', alignItems: 'center', gap: 8 },
  headerRight: { justifyContent: 'flex-end' },
  titleWrap: { flex: 1, alignItems: 'center', gap: 4 },
  title: { ...Typography.heading },
  chip: { paddingHorizontal: 12, paddingVertical: 2, borderRadius: 999 },
  chipText: { color: '#fff', ...Typography.caption },
  hud: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    borderRadius: 20,
    borderWidth: 1,
    paddingVertical: 10,
    paddingHorizontal: 8,
  },
  endlessRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 8,
    marginTop: 8,
  },
  hearts: { flexDirection: 'row', gap: 4 },
  streak: { ...Typography.subheading },
  boardWrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  hidden: { borderRadius: 28, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  actions: {
    flexDirection: 'row',
    justifyContent: 'space-evenly',
    paddingTop: 6,
    paddingBottom: 6,
  },
  pauseTitle: { ...Typography.title, textAlign: 'center', marginBottom: 16 },
  pauseBody: { gap: 12, alignItems: 'stretch' },
  toggles: { flexDirection: 'row', justifyContent: 'center', gap: 28 },
});
