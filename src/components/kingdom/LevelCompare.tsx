import { ChevronRight } from 'lucide-react-native';
import { StyleSheet, Text, View } from 'react-native';
import Svg from 'react-native-svg';
import { getBuilding, type BuildingType } from '../../constants/buildings';
import { Brand } from '../../constants/colors';
import { Typography } from '../../constants/typography';
import { BuildingArt } from './BuildingArt';

interface Props {
  type: BuildingType;
  level: number;
  /** Label for the word "Level". */
  levelLabel: string;
}

const W = 120;
const H = 112;

function Preview({ type, level }: { type: BuildingType; level: number }) {
  const def = getBuilding(type);
  const tw = def.w > 1 ? 104 : 74;
  return (
    <Svg width={W} height={H}>
      <BuildingArt type={type} level={level} flip={false} cx={W / 2} cy={H * 0.74} tw={tw} />
    </Svg>
  );
}

/** Current building next to its next-level look, so an upgrade is a visible reward. */
export function LevelCompare({ type, level, levelLabel }: Props) {
  const max = getBuilding(type).maxLevel;
  const hasNext = level < max;
  return (
    <View style={styles.row}>
      <View style={styles.cell}>
        <Preview type={type} level={level} />
        <Text style={styles.caption}>
          {levelLabel} {level}
        </Text>
      </View>
      {hasNext ? (
        <>
          <ChevronRight size={26} color={Brand.accent} />
          <View style={[styles.cell, styles.next]}>
            <Preview type={type} level={level + 1} />
            <Text style={[styles.caption, { color: Brand.accent }]}>
              {levelLabel} {level + 1}
            </Text>
          </View>
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4 },
  cell: {
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: 18,
    paddingBottom: 6,
  },
  next: { borderWidth: 1.5, borderColor: Brand.accent },
  caption: { ...Typography.caption, color: '#B7C1DC' },
});
