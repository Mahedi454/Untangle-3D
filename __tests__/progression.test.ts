import { gemsForLevelUp, levelFromXp, xpForSolve, xpToReach } from '../src/constants/progression';
import { MISSIONS } from '../src/constants/missions';
import {
  applyMissionEvent,
  claimMission,
  claimableCount,
  emptyMissions,
  listMissions,
  refreshMissions,
  weekKey,
} from '../src/engine/missionEngine';
import { mergeMissions } from '../src/services/progressMerge';
import { sanitizeProgress } from '../src/services/storageService';
import { useProgressStore } from '../src/store/progressStore';

describe('player level / XP', () => {
  it('has increasing thresholds', () => {
    expect(xpToReach(1)).toBe(0);
    expect(xpToReach(2)).toBe(100);
    expect(xpToReach(3)).toBe(300);
    expect(xpToReach(10)).toBe(4500);
  });

  it('derives level and progress from total XP', () => {
    expect(levelFromXp(0)).toMatchObject({ level: 1, current: 0, needed: 100 });
    expect(levelFromXp(99).level).toBe(1);
    expect(levelFromXp(100)).toMatchObject({ level: 2, current: 0, needed: 200 });
    expect(levelFromXp(250)).toMatchObject({ level: 2, current: 150 });
    expect(levelFromXp(4500).level).toBe(10);
    for (let xp = 0; xp < 20000; xp += 37) {
      const info = levelFromXp(xp);
      expect(xpToReach(info.level)).toBeLessThanOrEqual(xp);
      expect(xpToReach(info.level + 1)).toBeGreaterThan(xp);
    }
  });

  it('gives more XP for harder, better and hint-free solves', () => {
    const base = { difficulty: 'easy', stars: 2, hintsUsed: 0, mode: 'level' } as const;
    expect(xpForSolve({ ...base, difficulty: 'expert' })).toBeGreaterThan(xpForSolve(base));
    expect(xpForSolve({ ...base, stars: 3 })).toBeGreaterThan(xpForSolve(base));
    expect(xpForSolve({ ...base, hintsUsed: 2 })).toBeLessThan(xpForSolve(base));
    expect(xpForSolve({ ...base, mode: 'daily' })).toBeGreaterThan(xpForSolve(base));
  });

  it('awards gems only on milestone levels', () => {
    expect(gemsForLevelUp(1, 4)).toBe(0);
    expect(gemsForLevelUp(4, 5)).toBe(5);
    expect(gemsForLevelUp(1, 10)).toBe(10);
  });
});

describe('missions', () => {
  const monday = new Date(2026, 10, 30, 12); // Mon 30 Nov 2026
  const tuesday = new Date(2026, 11, 1, 12);

  it('computes the week start (Monday)', () => {
    expect(weekKey(new Date(2026, 11, 6))).toBe('2026-11-30'); // Sunday
    expect(weekKey(monday)).toBe('2026-11-30');
  });

  it('counts events and caps at the target', () => {
    let m = emptyMissions(monday);
    for (let i = 0; i < 7; i++) m = applyMissionEvent(m, { puzzles: 1 }, monday);
    const puzzles = listMissions(m, 'daily', monday).find((v) => v.def.id === 'd_puzzles')!;
    expect(puzzles.progress).toBe(5);
    expect(puzzles.complete).toBe(true);
  });

  it('claims once and only when complete', () => {
    let m = emptyMissions(monday);
    expect(claimMission(m, 'd_puzzles', monday)).toBeNull();
    m = applyMissionEvent(m, { puzzles: 5 }, monday);
    expect(claimableCount(m, monday)).toBe(1);
    const first = claimMission(m, 'd_puzzles', monday)!;
    expect(first.reward).toEqual(MISSIONS.find((x) => x.id === 'd_puzzles')!.reward);
    expect(claimMission(first.state, 'd_puzzles', monday)).toBeNull();
    expect(claimableCount(first.state, monday)).toBe(0);
  });

  it('resets daily missions on a new day but keeps weekly ones inside the week', () => {
    let m = emptyMissions(monday);
    m = applyMissionEvent(m, { puzzles: 5, levels: 4 }, monday);
    const next = refreshMissions(m, tuesday);
    expect(listMissions(next, 'daily', tuesday).every((v) => v.progress === 0)).toBe(true);
    expect(
      listMissions(next, 'weekly', tuesday).find((v) => v.def.id === 'w_levels')!.progress,
    ).toBe(4);
    const later = refreshMissions(m, new Date(2026, 11, 7, 9));
    expect(
      listMissions(later, 'weekly', new Date(2026, 11, 7, 9)).every((v) => v.progress === 0),
    ).toBe(true);
  });

  it('merges two devices without losing progress or claims', () => {
    const a = applyMissionEvent(emptyMissions(monday), { puzzles: 2 }, monday);
    let b = applyMissionEvent(emptyMissions(monday), { puzzles: 5 }, monday);
    b = claimMission(b, 'd_puzzles', monday)!.state;
    const merged = mergeMissions(a, b);
    const row = listMissions(merged, 'daily', monday).find((v) => v.def.id === 'd_puzzles')!;
    expect(row.progress).toBe(5);
    expect(row.claimed).toBe(true);
  });

  it('sanitizes broken saved mission data', () => {
    const p = sanitizeProgress({
      missions: { daily: { d_puzzles: { progress: 999, claimed: 'x' } } },
    });
    const row = listMissions(p.missions, 'daily').find((v) => v.def.id === 'd_puzzles')!;
    expect(row.progress).toBe(5);
    expect(row.claimed).toBe(false);
  });
});

describe('progress store rewards', () => {
  beforeEach(async () => {
    await useProgressStore.getState().resetProgress();
  });

  it('awardSolve adds XP, counts no-hint solves and feeds missions', () => {
    const before = useProgressStore.getState();
    const r = useProgressStore.getState().awardSolve({
      mode: 'level',
      difficulty: 'beginner',
      stars: 3,
      hintsUsed: 0,
      coinsEarned: 25,
    });
    const after = useProgressStore.getState();
    expect(r.xp).toBeGreaterThan(0);
    expect(after.xp).toBe(before.xp + r.xp);
    expect(after.noHintSolves).toBe(before.noHintSolves + 1);
    const daily = listMissions(after.missions, 'daily');
    expect(daily.find((v) => v.def.id === 'd_puzzles')!.progress).toBe(1);
    expect(daily.find((v) => v.def.id === 'd_stars')!.complete).toBe(true);
  });

  it('claiming a mission pays coins and XP once', () => {
    const s = useProgressStore.getState();
    s.awardSolve({ mode: 'level', difficulty: 'easy', stars: 3, hintsUsed: 0, coinsEarned: 10 });
    const coins = useProgressStore.getState().coins;
    const xp = useProgressStore.getState().xp;
    const reward = useProgressStore.getState().claimMissionReward('d_stars');
    expect(reward).not.toBeNull();
    expect(useProgressStore.getState().coins).toBeGreaterThanOrEqual(coins + reward!.coins);
    expect(useProgressStore.getState().xp).toBe(xp + reward!.xp);
    expect(useProgressStore.getState().claimMissionReward('d_stars')).toBeNull();
  });

  it('level-ups on milestone levels grant gems', () => {
    useProgressStore.setState({ xp: xpToReach(5) - 1 });
    const gems = useProgressStore.getState().gems;
    const r = useProgressStore.getState().awardSolve({
      mode: 'level',
      difficulty: 'expert',
      stars: 3,
      hintsUsed: 0,
      coinsEarned: 0,
    });
    expect(r.levelAfter).toBeGreaterThanOrEqual(5);
    expect(useProgressStore.getState().gems).toBeGreaterThanOrEqual(gems + 5);
  });

  it('tracks lifetime coins earned and avatar choice', () => {
    const before = useProgressStore.getState().totalCoinsEarned;
    useProgressStore.getState().addCoins(40);
    expect(useProgressStore.getState().totalCoinsEarned).toBe(before + 40);
    useProgressStore.getState().spendCoins(10);
    expect(useProgressStore.getState().totalCoinsEarned).toBe(before + 40);
    useProgressStore.getState().setAvatar(3);
    expect(useProgressStore.getState().avatar).toBe(3);
    useProgressStore.getState().setAvatar(99);
    expect(useProgressStore.getState().avatar).toBe(7);
  });
});
