import { mergeProgress } from '../src/services/progressMerge';
import { createDefaultProgress } from '../src/services/storageService';
import { claimUsername, parseClaimResponse } from '../src/services/usernameService';

describe('parseClaimResponse', () => {
  it('maps server answers', () => {
    expect(parseClaimResponse({ ok: true, username: 'Neo' })).toEqual({
      ok: true,
      username: 'Neo',
    });
    expect(parseClaimResponse({ ok: false, error: 'taken' })).toEqual({
      ok: false,
      error: 'taken',
    });
    expect(parseClaimResponse({ ok: false, error: 'reserved' })).toEqual({
      ok: false,
      error: 'reserved',
    });
    expect(parseClaimResponse({ ok: false, error: 'invalid' })).toEqual({
      ok: false,
      error: 'chars',
    });
  });

  it('maps the cooldown from change_username', () => {
    expect(parseClaimResponse({ ok: false, error: 'cooldown' })).toEqual({
      ok: false,
      error: 'cooldown',
    });
  });

  it('treats malformed or auth responses as a network problem', () => {
    expect(parseClaimResponse(null)).toEqual({ ok: false, error: 'network' });
    expect(parseClaimResponse({ ok: false, error: 'auth' })).toEqual({
      ok: false,
      error: 'network',
    });
    expect(parseClaimResponse('x')).toEqual({ ok: false, error: 'network' });
  });
});

describe('claimUsername without a backend', () => {
  it('still validates the format', async () => {
    expect(await claimUsername('ab')).toEqual({ ok: false, error: 'length' });
    expect(await claimUsername('Neo_01')).toEqual({ ok: true, username: 'Neo_01' });
  });
});

describe('mergeProgress', () => {
  it('keeps the best of both saves and never loses progress', () => {
    const a = createDefaultProgress();
    const b = createDefaultProgress();
    a.playerName = 'Mine';
    a.usernameLocked = true;
    a.coins = 100;
    a.completed = {
      '1': { stars: 2, score: 500, moves: 9, timeSeconds: 40 },
      '2': { stars: 3, score: 900, moves: 7, timeSeconds: 30 },
    };
    a.dailyCompleted = ['2026-11-01'];
    b.coins = 250;
    b.unlockedLevel = 5;
    b.completed = {
      '1': { stars: 3, score: 450, moves: 8, timeSeconds: 50 },
      '4': { stars: 1, score: 100, moves: 20, timeSeconds: 99 },
    };
    b.dailyCompleted = ['2026-11-02'];
    b.endless.highScore = 777;

    const m = mergeProgress(a, b);
    expect(m.playerName).toBe('Mine');
    expect(m.usernameLocked).toBe(true);
    expect(m.coins).toBe(250);
    expect(m.unlockedLevel).toBe(5);
    expect(Object.keys(m.completed).sort()).toEqual(['1', '2', '4']);
    expect(m.completed['1']).toEqual({ stars: 3, score: 500, moves: 8, timeSeconds: 40 });
    expect(m.dailyCompleted).toEqual(['2026-11-01', '2026-11-02']);
    expect(m.endless.highScore).toBe(777);
  });

  it('is idempotent', () => {
    const a = createDefaultProgress();
    a.coins = 5;
    expect(mergeProgress(a, a)).toEqual(mergeProgress(mergeProgress(a, a), a));
  });
});
