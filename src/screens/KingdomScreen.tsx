import { Castle } from 'lucide-react-native';
import { ScrollView, StyleSheet } from 'react-native';
import { CoinBadge } from '../components/common/CoinBadge';
import { FeatureRoadmap } from '../components/common/FeatureRoadmap';
import { AppHeader } from '../components/layout/AppHeader';
import { BottomNavigation } from '../components/layout/BottomNavigation';
import { Screen } from '../components/layout/Screen';
import { useT } from '../hooks/useGame';
import { useGameProgress } from '../hooks/useGameProgress';

/** Kingdom tab. The island and building system arrives in roadmap Phase 4. */
export default function KingdomScreen() {
  const t = useT();
  const progress = useGameProgress();
  return (
    <Screen>
      <AppHeader
        title={t('kingdom')}
        showBack={false}
        right={<CoinBadge amount={progress.coins} />}
      />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <FeatureRoadmap
          icon={Castle}
          title={t('kingdom')}
          description={t('kingdomDesc')}
          phase="Phase 4"
          features={[
            'Your own island with placeable, movable buildings',
            'Small House, Castle, Puzzle Tower, Coin Factory, Royal Palace and more',
            'Building upgrades, new areas and island themes',
            'Spend the coins you earn from puzzles',
          ]}
        />
      </ScrollView>
      <BottomNavigation active="kingdom" />
    </Screen>
  );
}

const styles = StyleSheet.create({ scroll: { paddingBottom: 16 } });
