import { Undo2 } from 'lucide-react-native';
import { useT } from '../../hooks/useGame';
import { useGameStore } from '../../store/gameStore';
import { IconButton } from '../common/IconButton';

export function UndoButton() {
  const t = useT();
  const canUndo = useGameStore((s) => (s.session?.history.length ?? 0) > 0);
  const undo = useGameStore((s) => s.undo);
  return (
    <IconButton
      label={t('undo')}
      caption={t('undo')}
      disabled={!canUndo}
      silent
      onPress={undo}
      icon={(color) => <Undo2 size={24} color={color} />}
    />
  );
}
