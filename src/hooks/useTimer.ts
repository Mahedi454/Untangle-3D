import { useEffect } from 'react';
import { AppState } from 'react-native';
import { useGameStore } from '../store/gameStore';

/**
 * Drives the game clock. Ticks are based on wall-clock deltas so the timer stays accurate even
 * if the JS thread stalls. Auto-pauses when the app goes to the background.
 */
export function useGameTimer(): void {
  useEffect(() => {
    let last = Date.now();
    const id = setInterval(() => {
      const now = Date.now();
      const dt = Math.min(1, (now - last) / 1000);
      last = now;
      useGameStore.getState().tick(dt);
    }, 200);

    const sub = AppState.addEventListener('change', (state) => {
      last = Date.now();
      if (state !== 'active') useGameStore.getState().pause();
    });
    return () => {
      clearInterval(id);
      sub.remove();
    };
  }, []);
}

/** Selector hook for the elapsed / remaining seconds. */
export function useClock(): { elapsed: number; remaining: number | null } {
  const elapsed = useGameStore((s) => s.elapsed);
  const limit = useGameStore((s) => s.timeLimit);
  return { elapsed, remaining: limit > 0 ? Math.max(0, limit - elapsed) : null };
}
