import { useT } from '../../hooks/useGame';
import { useGameStore } from '../../store/gameStore';
import { ScoreDisplay } from './ScoreDisplay';

export function MoveCounter() {
  const t = useT();
  const moves = useGameStore((s) => s.session?.moves ?? 0);
  return <ScoreDisplay label={t('moves')} value={moves} />;
}
