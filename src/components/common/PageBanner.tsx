import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Gradients } from '../../constants/colors';
import { Typography } from '../../constants/typography';
import { ProgressBar } from './ProgressBar';

interface Props {
  colors: readonly [string, string];
  icon: ReactNode;
  headline: string;
  sub?: string;
  /** 0..1, shows a bar under the text. */
  progress?: number;
  /** Extra content on the right (for example coin and gem badges). */
  right?: ReactNode;
}

/** Colourful summary card shown at the top of a page: icon, big number, caption, optional bar. */
export function PageBanner({ colors, icon, headline, sub, progress, right }: Props) {
  return (
    <LinearGradient
      colors={[colors[0], colors[1]]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.banner}
    >
      <View style={styles.decoA} pointerEvents="none" />
      <View style={styles.decoB} pointerEvents="none" />
      <View style={styles.row}>
        <View style={styles.icon}>{icon}</View>
        <View style={styles.text}>
          <Text style={styles.headline} numberOfLines={1} adjustsFontSizeToFit>
            {headline}
          </Text>
          {sub ? (
            <Text style={styles.sub} numberOfLines={1}>
              {sub}
            </Text>
          ) : null}
        </View>
        {right}
      </View>
      {progress !== undefined ? (
        <ProgressBar progress={progress} height={9} colors={Gradients.coin} />
      ) : null}
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  banner: {
    borderRadius: 26,
    padding: 16,
    gap: 12,
    overflow: 'hidden',
    shadowColor: '#2B1E80',
    shadowOpacity: 0.28,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 7 },
    elevation: 6,
  },
  decoA: {
    position: 'absolute',
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: 'rgba(255,255,255,0.12)',
    top: -60,
    right: -30,
  },
  decoB: {
    position: 'absolute',
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: 'rgba(255,255,255,0.08)',
    bottom: -40,
    left: 30,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  icon: {
    width: 54,
    height: 54,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { flex: 1, gap: 2 },
  headline: { ...Typography.title, color: '#fff', fontSize: 28 },
  sub: { ...Typography.subheading, color: 'rgba(255,255,255,0.88)' },
});
