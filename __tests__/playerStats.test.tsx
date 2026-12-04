/** The Profile/Statistics counters must not cause re-renders when unrelated progress changes. */
import { act, create } from 'react-test-renderer';
import { usePlayerStats } from '../src/hooks/usePlayerStats';
import { emptyKingdom } from '../src/engine/kingdomEngine';
import { useProgressStore } from '../src/store/progressStore';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function count(use: () => unknown) {
  const renders = { n: 0 };
  function Probe() {
    use();
    renders.n++;
    return null;
  }
  act(() => {
    create(<Probe />);
  });
  return renders;
}

describe('usePlayerStats', () => {
  beforeEach(() => useProgressStore.setState({ ...useProgressStore.getState(), coins: 10 }));

  it('re-renders for its own counters', () => {
    const r = count(usePlayerStats);
    const before = r.n;
    act(() => useProgressStore.setState({ totalPuzzlesSolved: 99 }));
    expect(r.n).toBe(before + 1);
  });

  it('does not re-render for kingdom, coin or mission changes', () => {
    const r = count(usePlayerStats);
    const before = r.n;
    act(() => useProgressStore.setState({ kingdom: { ...emptyKingdom(), land: 3 } }));
    act(() => useProgressStore.setState({ coins: 999 }));
    act(() => useProgressStore.setState({ trophies: 5 }));
    expect(r.n).toBe(before);
  });

  it('the whole-store subscription it replaces re-rendered on every one of those', () => {
    const r = count(() => useProgressStore());
    const before = r.n;
    act(() => useProgressStore.setState({ kingdom: { ...emptyKingdom(), land: 4 } }));
    act(() => useProgressStore.setState({ coins: 1000 }));
    act(() => useProgressStore.setState({ trophies: 6 }));
    expect(r.n).toBe(before + 3);
  });
});
