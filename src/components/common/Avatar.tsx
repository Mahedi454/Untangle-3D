import { StyleSheet, Text, View } from 'react-native';
import { AVATAR_COLORS } from '../../constants/progression';
import { Fonts } from '../../constants/typography';

interface Props {
  name: string;
  /** Index into AVATAR_COLORS. */
  index: number;
  size?: number;
}

/** Round profile bubble: the player's chosen colour with their initial. */
export function Avatar({ name, index, size = 40 }: Props) {
  const color = AVATAR_COLORS[Math.min(AVATAR_COLORS.length - 1, Math.max(0, index))];
  return (
    <View
      style={[
        styles.base,
        { width: size, height: size, borderRadius: size / 2, backgroundColor: color },
      ]}
      accessibilityLabel={name}
    >
      <View
        style={[
          styles.shine,
          { width: size * 0.4, height: size * 0.24, top: size * 0.12, left: size * 0.16 },
        ]}
      />
      <Text style={[styles.letter, { fontSize: size * 0.44 }]}>
        {name.slice(0, 1).toUpperCase()}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  base: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  shine: { position: 'absolute', borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.35)' },
  letter: { color: '#fff', fontFamily: Fonts.headingExtra },
});
