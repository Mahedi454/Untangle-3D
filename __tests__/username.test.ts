import { claimUsername, validateUsername } from '../src/services/usernameService';
import { useProgressStore } from '../src/store/progressStore';

describe('username', () => {
  it('validates format', () => {
    expect(validateUsername('ab')).toBe('length');
    expect(validateUsername('a'.repeat(17))).toBe('length');
    expect(validateUsername('bad name')).toBe('chars');
    expect(validateUsername('Admin')).toBe('reserved');
    expect(validateUsername('Neo_01')).toBeNull();
  });

  it('claims a valid name and rejects an invalid one', async () => {
    expect(await claimUsername('Neo_01')).toEqual({ ok: true, username: 'Neo_01' });
    expect(await claimUsername('x')).toEqual({ ok: false, error: 'length' });
  });

  it('is permanent once chosen, even after a progress reset', async () => {
    await useProgressStore.getState().resetProgress();
    const first = await useProgressStore.getState().chooseUsername('Alpha_1');
    expect(first.ok).toBe(true);
    const second = await useProgressStore.getState().chooseUsername('Beta_2');
    expect(second).toEqual({ ok: true, username: 'Alpha_1' });
    await useProgressStore.getState().resetProgress();
    expect(useProgressStore.getState().playerName).toBe('Alpha_1');
    expect(useProgressStore.getState().usernameLocked).toBe(true);
  });
});

describe('changing the username', () => {
  it('renames an existing username locally and keeps it locked', async () => {
    await useProgressStore.getState().resetProgress();
    await useProgressStore.getState().chooseUsername('First_1');
    const r = await useProgressStore.getState().renameUser('Second_2');
    expect(r).toEqual({ ok: true, username: 'Second_2' });
    expect(useProgressStore.getState().playerName).toBe('Second_2');
    expect(useProgressStore.getState().usernameLocked).toBe(true);
  });

  it('rejects an invalid new name and keeps the old one', async () => {
    await useProgressStore.getState().renameUser('Keep_Me');
    const r = await useProgressStore.getState().renameUser('x');
    expect(r.ok).toBe(false);
    expect(useProgressStore.getState().playerName).toBe('Keep_Me');
  });
});
