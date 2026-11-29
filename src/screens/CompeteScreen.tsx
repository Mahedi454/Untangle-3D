import { useRouter } from 'expo-router';
import { Swords } from 'lucide-react-native';
import { ScrollView, StyleSheet } from 'react-native';
import { CoinBadge } from '../components/common/CoinBadge';
import { CustomButton } from '../components/common/CustomButton';
import { FeatureRoadmap } from '../components/common/FeatureRoadmap';
import { AppHeader } from '../components/layout/AppHeader';
import { BottomNavigation } from '../components/layout/BottomNavigation';
import { Screen } from '../components/layout/Screen';
import { useT } from '../hooks/useGame';
import { useGameProgress } from '../hooks/useGameProgress';

/** Compete tab. Global competition needs a backend (roadmap Phases 5-6). */
export default function CompeteScreen() {
  const t = useT();
  const router = useRouter();
  const progress = useGameProgress();
  return (
    <Screen>
      <AppHeader
        title={t('compete')}
        showBack={false}
        right={<CoinBadge amount={progress.coins} />}
      />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <FeatureRoadmap
          icon={Swords}
          title={t('compete')}
          description={t('competeDesc')}
          phase="Phases 5-6"
          requiresOnline
          features={[
            'Weekly global leagues: Bronze to Champion',
            'Daily challenge leaderboard (same puzzle for everyone)',
            'Global Wonder Project and limited-time events',
            'Guilds, missions and guild leaderboards',
          ]}
        />
        <CustomButton
          label={t('leaderboard')}
          variant="primary"
          fullWidth
          onPress={() => router.push('/leaderboard')}
        />
      </ScrollView>
      <BottomNavigation active="compete" />
    </Screen>
  );
}

const styles = StyleSheet.create({ scroll: { paddingBottom: 16, gap: 12 } });
