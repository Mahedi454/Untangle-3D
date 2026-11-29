import { calculateScore, calculateStars } from '../src/engine/scoreCalculator';
import type { ScoreInput } from '../src/types/game.types';

const base: ScoreInput = {
  timeSeconds: 30,
  parTimeSeconds: 40,
  moves: 8,
  parMoves: 10,
  hintsUsed: 0,
  difficulty: 'easy',
  nodeCount: 8,
};

describe('calculateScore', () => {
  it('awards 3 stars for excellent performance', () => {
    expect(calculateScore(base).stars).toBe(3);
  });

  it('awards 2 stars for good performance', () => {
    expect(calculateScore({ ...base, timeSeconds: 80, moves: 14 }).stars).toBe(2);
  });

  it('awards at least 1 star for completion', () => {
    const r = calculateScore({ ...base, timeSeconds: 9999, moves: 999, hintsUsed: 3 });
    expect(r.stars).toBe(1);
    expect(r.score).toBeGreaterThanOrEqual(0);
  });

  it('faster is better', () => {
    expect(calculateScore({ ...base, timeSeconds: 20 }).score).toBeGreaterThan(
      calculateScore({ ...base, timeSeconds: 200 }).score,
    );
  });

  it('fewer moves is better', () => {
    expect(calculateScore({ ...base, moves: 10 }).score).toBeGreaterThan(
      calculateScore({ ...base, moves: 40 }).score,
    );
  });

  it('hints reduce the score', () => {
    expect(calculateScore({ ...base, hintsUsed: 2 }).score).toBeLessThan(
      calculateScore(base).score,
    );
  });

  it('higher difficulty yields a higher score for the same performance', () => {
    expect(calculateScore({ ...base, difficulty: 'expert' }).score).toBeGreaterThan(
      calculateScore({ ...base, difficulty: 'beginner' }).score,
    );
  });

  it('more stars give more coins', () => {
    expect(calculateScore(base).coins).toBeGreaterThan(
      calculateScore({ ...base, timeSeconds: 9999, moves: 999 }).coins,
    );
  });

  it('guards against zero time and zero moves', () => {
    const r = calculateScore({ ...base, timeSeconds: 0, moves: 0 });
    expect(Number.isFinite(r.score)).toBe(true);
  });
});

describe('calculateStars', () => {
  it('maps thresholds', () => {
    expect(calculateStars(1)).toBe(3);
    expect(calculateStars(0.8)).toBe(3);
    expect(calculateStars(0.6)).toBe(2);
    expect(calculateStars(0.2)).toBe(1);
  });
});
