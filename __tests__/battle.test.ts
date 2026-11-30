jest.mock('../src/services/audioService', () => ({
  audioService: { play: jest.fn(), haptic: jest.fn() },
}));

import {
  LEAGUES,
  LOSS_TROPHIES,
  WIN_TROPHIES,
  didWin,
  leagueFor,
  rivalFor,
  trophyChange,
} from '../src/engine/battleEngine';
import * as svc from '../src/services/arenaService';
import { mergeProgress } from '../src/services/progressMerge';
import { createDefaultProgress, sanitizeProgress } from '../src/services/storageService';
import { useGameStore } from '../src/store/gameStore';
import { useProgressStore } from '../src/store/progressStore';

describe('battle engine', () => {
  it('maps trophies to leagues with progress', () => {
    expect(leagueFor(0).id).toBe('bronze');
    expect(leagueFor(99).id).toBe('bronze');
    expect(leagueFor(100).id).toBe('silver');
    expect(leagueFor(1500).id).toBe('champion');
    expect(leagueFor(1500).nextAt).toBeNull();
    expect(leagueFor(50).progress).toBeCloseTo(0.5);
    expect(LEAGUES.map((l) => l.min)).toEqual([...LEAGUES.map((l) => l.min)].sort((a, b) => a - b));
  });

  it('gives trophies for a win and takes some for a loss, never below zero', () => {
    expect(trophyChange(50, true)).toBe(WIN_TROPHIES);
    expect(trophyChange(50, false)).toBe(-LOSS_TROPHIES);
    expect(trophyChange(5, false)).toBe(-5);
    expect(trophyChange(0, false)).toBe(-0);
  });

  it('creates beatable rivals that get faster as trophies grow', () => {
    const weak = rivalFor(0, 60, 180, 'seed');
    const strong = rivalFor(1500, 60, 180, 'seed');
    expect(weak.time).toBeGreaterThan(strong.time);
    expect(rivalFor(0, 500, 120, 'x').time).toBeLessThanOrEqual(108);
    expect(rivalFor(2000, 1, 120, 'x').time).toBeGreaterThanOrEqual(10);
    expect(rivalFor(300, 60, 180, 'a')).toEqual(rivalFor(300, 60, 180, 'a'));
    expect(weak.name.length).toBeGreaterThan(0);
  });

  it('wins only by solving faster than the rival', () => {
    expect(didWin(30, 40)).toBe(true);
    expect(didWin(40, 40)).toBe(false);
    expect(didWin(null, 40)).toBe(false);
  });
});

describe('battle flow', () => {
  beforeEach(async () => {
    await useProgressStore.getState().resetProgress();
  });

  it('records results, keeps history and floors trophies at zero', () => {
    const s = () => useProgressStore.getState();
    const base = { at: 1, level: 1, rival: 'Mira', rivalTime: 30 };
    expect(s().recordBattle({ ...base, yourTime: 20, won: true })).toEqual({
      delta: WIN_TROPHIES,
      trophies: WIN_TROPHIES,
    });
    expect(s().recordBattle({ ...base, yourTime: null, won: false }).trophies).toBe(
      WIN_TROPHIES - LOSS_TROPHIES,
    );
    for (let i = 0; i < 30; i++) s().recordBattle({ ...base, yourTime: null, won: false });
    expect(s().trophies).toBe(0);
    expect(s().battles).toHaveLength(20);
  });

  it('a battle ends with a recorded result when time runs out, once only', () => {
    const g = () => useGameStore.getState();
    g().startBattle(1);
    expect(g().battle?.rivalTime).toBeGreaterThanOrEqual(10);
    g().tick(g().timeLimit + 5);
    expect(g().status).toBe('lost');
    expect(g().battle?.result?.won).toBe(false);
    const count = useProgressStore.getState().battles.length;
    expect(count).toBe(1);
    g().tick(5);
    expect(useProgressStore.getState().battles).toHaveLength(count);
  });

  it('replaying a battle puzzle is practice and does not count', () => {
    const g = () => useGameStore.getState();
    g().startBattle(1);
    g().restart();
    expect(g().battle).toBeNull();
  });
});

describe('battle persistence and merge', () => {
  it('sanitizes saved trophies and battles', () => {
    const p = sanitizeProgress({
      trophies: -5,
      battles: [
        {
          id: 'a',
          at: 5,
          level: 3,
          rival: 'Mira',
          rivalTime: 20,
          yourTime: 12,
          won: true,
          delta: 28,
        },
        'junk',
      ],
    });
    expect(p.trophies).toBe(0);
    expect(p.battles).toHaveLength(1);
    expect(p.battles[0].won).toBe(true);
  });

  it('merges by taking the best trophies and the union of battles', () => {
    const a = createDefaultProgress();
    const b = createDefaultProgress();
    a.trophies = 40;
    b.trophies = 90;
    a.battles = [
      { id: 'x', at: 1, level: 1, rival: 'A', rivalTime: 9, yourTime: 5, won: true, delta: 28 },
    ];
    b.battles = [
      ...a.battles,
      {
        id: 'y',
        at: 2,
        level: 2,
        rival: 'B',
        rivalTime: 9,
        yourTime: null,
        won: false,
        delta: -14,
      },
    ];
    const m = mergeProgress(a, b);
    expect(m.trophies).toBe(90);
    expect(m.battles.map((x) => x.id)).toEqual(['y', 'x']);
  });
});

describe('arena service parsing', () => {
  it('parses server battle answers and rejects junk', () => {
    expect(svc.parseBattleResponse({ ok: true, won: true, delta: 28, trophies: 128 })).toEqual({
      ok: true,
      won: true,
      delta: 28,
      trophies: 128,
    });
    expect(svc.parseBattleResponse({ ok: false, error: 'too_fast' })).toEqual({
      ok: false,
      error: 'too_fast',
    });
    expect(svc.parseBattleResponse(null)).toEqual({ ok: false, error: 'network' });
    expect(svc.parseBattleResponse({ ok: true, trophies: 'x' })).toEqual({
      ok: false,
      error: 'network',
    });
  });

  it('parses the leaderboard and drops malformed rows', () => {
    const board = svc.parseBoard({
      top: [{ rank: 1, username: 'Neo', trophies: 90 }, { rank: 'x' }, 7],
      me: { rank: 4, trophies: 50 },
    });
    expect(board.top).toEqual([{ rank: 1, username: 'Neo', trophies: 90 }]);
    expect(board.me).toEqual({ rank: 4, trophies: 50 });
    expect(svc.parseBoard('nope')).toEqual({ top: [], me: null });
  });

  it('works offline: no backend means no server call and local trophies stay', async () => {
    const r = await svc.submitBattle({ level: 1, rival: 'Mira', rivalTime: 30, yourTime: 20 });
    expect(r.ok).toBe(false);
    expect(await svc.fetchArenaBoard()).toBeNull();
  });
});
