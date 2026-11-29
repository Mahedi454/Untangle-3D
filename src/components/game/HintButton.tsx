import { Lightbulb } from 'lucide-react-native';
import { GameConfig } from '../../constants/gameConfig';
import { useT } from '../../hooks/useGame';
import { useGameStore } from '../../store/gameStore';
import { useProgressStore } from '../../store/progressStore';
import { IconButton } from '../common/IconButton';

/** Shows a suggested node move. Falls back to buying a hint with coins when none are left. */
export function HintButton() {
  const t = useT();
  const hintsLeft = useGameStore((s) => s.session?.hintsLeft ?? 0);
  const intersections = useGameStore((s) => s.session?.intersections ?? 0);
  const coins = useProgressStore((s) => s.coins);
  const requestHint = useGameStore((s) => s.requestHint);

  const canBuy = hintsLeft === 0 && coins >= GameConfig.hintCost;
  const disabled = intersections === 0 || (hintsLeft === 0 && !canBuy);

  return (
    <IconButton
      label={hintsLeft > 0 ? t('hint') : `${t('hintCost')} (${GameConfig.hintCost})`}
      caption={hintsLeft > 0 ? t('hint') : canBuy ? `${GameConfig.hintCost}c` : t('noHints')}
      badge={hintsLeft > 0 ? hintsLeft : undefined}
      disabled={disabled}
      silent
      onPress={() => {
        requestHint();
      }}
      icon={(color) => <Lightbulb size={24} color={color} />}
    />
  );
}
