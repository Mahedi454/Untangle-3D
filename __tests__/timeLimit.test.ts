import { getBand } from '../src/constants/levels';
import { useGameStore } from '../src/store/gameStore';

jest.mock('../src/services/audioService', () => ({
  audioService: { play: jest.fn(), haptic: jest.fn(), init: jest.fn() },
}));

describe('level countdown', () => {
  it('uses the fixed time per difficulty', () => {
    expect(getBand('beginner').timeLimit).toBe(120);
    expect(getBand('easy').timeLimit).toBe(180);
    expect(getBand('medium').timeLimit).toBe(300);
    expect(getBand('hard').timeLimit).toBe(480);
    expect(getBand('expert').timeLimit).toBe(600);
    expect(getBand('master').timeLimit).toBe(720);
    expect(getBand('legend').timeLimit).toBe(900);
  });

  it.each([
    [1, 120],
    [100, 180],
    [200, 300],
    [300, 480],
    [500, 600],
    [600, 720],
    [900, 900],
  ])('level %i has a %i second limit and fails when it runs out', (level, limit) => {
    const s = useGameStore.getState();
    s.startLevel(level);
    expect(useGameStore.getState().timeLimit).toBe(limit);
    useGameStore.getState().tick(limit - 1);
    expect(useGameStore.getState().status).toBe('playing');
    useGameStore.getState().tick(2);
    expect(useGameStore.getState().status).toBe('lost');
    useGameStore.getState().restart();
    expect(useGameStore.getState().status).toBe('playing');
    expect(useGameStore.getState().elapsed).toBe(0);
    expect(useGameStore.getState().timeLimit).toBe(limit);
  });
});
