import { StyleSheet, Text, View } from 'react-native';
import { Gradients } from '../../constants/colors';
import { levelFromXp } from '../../constants/progression';
import { Typography } from '../../constants/typography';
import { useT, useTheme } from '../../hooks/useGame';
import { formatNumber } from '../../utils/formatting';
import { ProgressBar } from './ProgressBar';

interface Props {
  xp: number;
  /** Thin bar without text, for the home header. */
  slim?: boolean;
}

/** Player level and progress to the next level. */
export function XpBar({ xp, slim }: Props) {
  const theme = useTheme();
  const t = useT();
  const info = levelFromXp(xp);
  if (slim) {
    return <ProgressBar progress={info.progress} height={5} colors={Gradients.progress} />;
  }
  return (
    <View style={styles.wrap}>
      <View style={styles.row}>
        <Text style={[styles.level, { color: theme.text }]}>
          {t('playerLevel')} {info.level}
        </Text>
        <Text style={[styles.xp, { color: theme.textMuted }]}>
          {formatNumber(info.current)} / {formatNumber(info.needed)} XP
        </Text>
      </View>
      <ProgressBar progress={info.progress} height={10} colors={Gradients.progress} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 6, alignSelf: 'stretch' },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  level: { ...Typography.heading },
  xp: { ...Typography.caption },
});
