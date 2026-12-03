import AsyncStorage from '@react-native-async-storage/async-storage';
import { GameConfig } from '../src/constants/gameConfig';
import {
  createDefaultProgress,
  defaultSettings,
  sanitizeProgress,
  sanitizeSettings,
  storageService,
} from '../src/services/storageService';
import { evaluateAchievements, useProgressStore } from '../src/store/progressStore';

describe('storageService', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it('returns safe defaults when nothing is stored', async () => {
    expect(await storageService.loadProgress()).toEqual(createDefaultProgress());
    expect(await storageService.loadSettings()).toEqual(defaultSettings);
  });

  it('round-trips progress', async () => {
    const p = createDefaultProgress();
    p.coins = 123;
    p.unlockedLevel = 7;
    p.completed = { '6': { stars: 3, score: 900, moves: 10, timeSeconds: 33 } };
    p.endless.highScore = 4500;
    await storageService.saveProgress(p);
    const loaded = await storageService.loadProgress();
    expect(loaded.coins).toBe(123);
    expect(loaded.unlockedLevel).toBe(7);
    expect(loaded.completed['6']).toEqual({ stars: 3, score: 900, moves: 10, timeSeconds: 33 });
    expect(loaded.endless.highScore).toBe(4500);
  });

  it('round-trips settings', async () => {
    await storageService.saveSettings({
      ...defaultSettings,
      sound: false,
      theme: 'dark',
      language: 'fr',
    });
    const s = await storageService.loadSettings();
    expect(s.sound).toBe(false);
    expect(s.theme).toBe('dark');
    expect(s.language).toBe('fr');
  });

  it('survives corrupted JSON', async () => {
    await AsyncStorage.setItem(GameConfig.storageKeys.progress, '{not json');
    await AsyncStorage.setItem(GameConfig.storageKeys.settings, 'garbage');
    expect(await storageService.loadProgress()).toEqual(createDefaultProgress());
    expect(await storageService.loadSettings()).toEqual(defaultSettings);
  });

  it('sanitizes wrong types and out-of-range values', () => {
    const p = sanitizeProgress({
      coins: 'lots',
      unlockedLevel: 9999,
      totalPlaytime: -5,
      completed: {
        '1': { stars: 3, score: 100, moves: 5, timeSeconds: 10 },
        '5000': { stars: 3, score: 1, moves: 1, timeSeconds: 1 },
        '2': { stars: 0, score: 1, moves: 1, timeSeconds: 1 },
        x: 'bad',
      },
      endless: { highScore: 'nope' },
      dailyCompleted: ['2026-01-01', 'bad', 5],
      playerName: '   ',
    });
    expect(p.coins).toBe(createDefaultProgress().coins);
    expect(p.unlockedLevel).toBe(1000);
    expect(p.totalPlaytime).toBe(0);
    expect(Object.keys(p.completed)).toEqual(['1']);
    expect(p.endless.highScore).toBe(0);
    expect(p.dailyCompleted).toEqual(['2026-01-01']);
    expect(p.playerName).toBe('Player');
  });

  it('never leaves the next level locked after a completed level', () => {
    const p = sanitizeProgress({
      unlockedLevel: 1,
      completed: { '12': { stars: 1, score: 1, moves: 1, timeSeconds: 1 } },
    });
    expect(p.unlockedLevel).toBe(13);
  });

  it('sanitizes settings', () => {
    expect(sanitizeSettings({ sound: 'yes', theme: 'neon', language: 'xx' })).toEqual(
      defaultSettings,
    );
    expect(sanitizeSettings(null)).toEqual(defaultSettings);
  });
});

describe('progressStore', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    await useProgressStore.getState().resetProgress();
  });

  it('completing a level unlocks the next, keeps the best result and persists', async () => {
    const store = useProgressStore.getState();
    const first = store.completeLevel(1, { stars: 2, score: 500, moves: 9, timeSeconds: 30 }, 20);
    expect(first.isNewBest).toBe(true);
    expect(useProgressStore.getState().unlockedLevel).toBe(2);

    const worse = useProgressStore
      .getState()
      .completeLevel(1, { stars: 1, score: 300, moves: 12, timeSeconds: 50 }, 15);
    expect(worse.isNewBest).toBe(false);
    // replaying a cleared level pays nothing unless it earns new stars
    expect(worse.coins).toBe(0);
    const saved = useProgressStore.getState().completed['1'];
    expect(saved.score).toBe(500);
    expect(saved.stars).toBe(2);

    const better = useProgressStore
      .getState()
      .completeLevel(1, { stars: 3, score: 800, moves: 8, timeSeconds: 20 }, 25);
    expect(better.isNewBest).toBe(true);
    expect(better.coins).toBe(GameConfig.coinsPerStar);
    expect(useProgressStore.getState().completed['1'].stars).toBe(3);

    const raw = await AsyncStorage.getItem(GameConfig.storageKeys.progress);
    expect(JSON.parse(raw as string).completed['1'].score).toBe(800);

    // Simulate restart: hydrate from storage.
    await useProgressStore.getState().hydrate();
    expect(useProgressStore.getState().completed['1'].score).toBe(800);
    expect(useProgressStore.getState().unlockedLevel).toBe(2);
  });

  it('spending coins respects the balance', () => {
    const { coins } = useProgressStore.getState();
    expect(useProgressStore.getState().spendCoins(coins + 1)).toBe(false);
    expect(useProgressStore.getState().spendCoins(10)).toBe(true);
    expect(useProgressStore.getState().coins).toBe(coins - 10);
  });

  it('unlocks achievements once and rewards coins', () => {
    const data = createDefaultProgress();
    data.totalPuzzlesSolved = 1;
    const a = evaluateAchievements(data);
    expect(a.unlocked).toContain('first_solve');
    expect(a.reward).toBeGreaterThan(0);
    const again = evaluateAchievements({ ...data, achievements: a.achievements });
    expect(again.unlocked).not.toContain('first_solve');
  });

  it('records endless runs on a sorted top-10 board', () => {
    for (let i = 1; i <= 12; i++) useProgressStore.getState().finishEndlessRun(i * 100, i, i);
    const s = useProgressStore.getState();
    expect(s.endlessRuns).toHaveLength(10);
    expect(s.endlessRuns[0].score).toBe(1200);
    expect(s.endless.highScore).toBe(1200);
  });
});
