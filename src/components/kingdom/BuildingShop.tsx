import { Gem, Lock } from 'lucide-react-native';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg from 'react-native-svg';
import {
  BUILDINGS,
  RARITY_COLORS,
  type BuildingDef,
  type BuildingType,
} from '../../constants/buildings';
import { Brand } from '../../constants/colors';
import type { TranslationKey } from '../../constants/i18n';
import { Typography } from '../../constants/typography';
import { hasSpaceFor, ownedCount } from '../../engine/kingdomEngine';
import { useT, useTheme } from '../../hooks/useGame';
import type { KingdomState } from '../../types/user.types';
import { CoinIcon } from '../common/CoinBadge';
import { CustomButton } from '../common/CustomButton';
import { Modal } from '../common/Modal';
import { BuildingArt } from './BuildingArt';

interface Props {
  visible: boolean;
  kingdom: KingdomState;
  playerLevel: number;
  coins: number;
  gems: number;
  onClose: () => void;
  onPick: (type: BuildingType) => void;
}

function Preview({ def }: { def: BuildingDef }) {
  const size = 84;
  const tw = def.w > 1 ? 70 : 64;
  return (
    <Svg width={size} height={size * 0.95}>
      <BuildingArt type={def.id} level={1} flip={false} cx={size / 2} cy={size * 0.72} tw={tw} />
    </Svg>
  );
}

/** Shop of buildings: rarity, price, owned count and why a building can't be bought yet. */
export function BuildingShop({
  visible,
  kingdom,
  playerLevel,
  coins,
  gems,
  onClose,
  onPick,
}: Props) {
  const t = useT();
  const theme = useTheme();

  const reason = (def: BuildingDef): TranslationKey | null => {
    if (playerLevel < def.unlockLevel) return 'needPlayerLevel';
    if (coins < def.cost.coins) return 'notEnoughCoins';
    if (gems < def.cost.gems) return 'notEnoughGems';
    if (!hasSpaceFor(kingdom, def.id)) return 'noSpace';
    return null;
  };

  return (
    <Modal visible={visible} onRequestClose={onClose}>
      <Text style={[styles.title, { color: theme.text }]}>{t('shop')}</Text>
      <ScrollView
        style={styles.list}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
      >
        {BUILDINGS.map((def) => {
          const why = reason(def);
          const locked = playerLevel < def.unlockLevel;
          return (
            <View
              key={def.id}
              style={[
                styles.card,
                { backgroundColor: theme.surface, borderColor: RARITY_COLORS[def.rarity] },
                locked && styles.dim,
              ]}
            >
              <View style={styles.preview}>
                <Preview def={def} />
              </View>
              <View style={styles.info}>
                <View style={styles.nameRow}>
                  <Text style={[styles.name, { color: theme.text }]} numberOfLines={1}>
                    {t(`bld_${def.id}` as TranslationKey)}
                  </Text>
                  <Text style={[styles.rarity, { color: RARITY_COLORS[def.rarity] }]}>
                    {t(def.rarity)}
                  </Text>
                </View>
                <View style={styles.priceRow}>
                  {def.cost.coins > 0 ? (
                    <View style={styles.price}>
                      <CoinIcon size={16} />
                      <Text style={[styles.priceText, { color: theme.text }]}>
                        {def.cost.coins}
                      </Text>
                    </View>
                  ) : null}
                  {def.cost.gems > 0 ? (
                    <View style={styles.price}>
                      <Gem size={16} color={Brand.cyan} />
                      <Text style={[styles.priceText, { color: theme.text }]}>{def.cost.gems}</Text>
                    </View>
                  ) : null}
                  <Text style={[styles.owned, { color: theme.textMuted }]}>
                    {t('owned')}: {ownedCount(kingdom, def.id)}
                  </Text>
                </View>
                {locked ? (
                  <View style={styles.lockRow}>
                    <Lock size={13} color={theme.textMuted} />
                    <Text style={[styles.lockText, { color: theme.textMuted }]}>
                      {t('needPlayerLevel')} {def.unlockLevel}
                    </Text>
                  </View>
                ) : why ? (
                  <Text style={[styles.lockText, { color: Brand.danger }]}>{t(why)}</Text>
                ) : null}
                <CustomButton
                  label={t('build')}
                  size="sm"
                  variant="success"
                  disabled={why !== null}
                  onPress={() => onPick(def.id)}
                  style={styles.buy}
                />
              </View>
            </View>
          );
        })}
      </ScrollView>
      <CustomButton
        label={t('done')}
        variant="ghost"
        ghostColor={theme.textMuted}
        onPress={onClose}
      />
    </Modal>
  );
}

const styles = StyleSheet.create({
  title: { ...Typography.title, textAlign: 'center', marginBottom: 10 },
  list: { maxHeight: 460 },
  listContent: { gap: 10, paddingBottom: 6 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1.5,
    borderRadius: 20,
    padding: 10,
  },
  dim: { opacity: 0.6 },
  preview: { width: 84, alignItems: 'center', justifyContent: 'center' },
  info: { flex: 1, gap: 4 },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: 6,
  },
  name: { ...Typography.subheading, flexShrink: 1 },
  rarity: { ...Typography.caption },
  priceRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  price: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  priceText: { ...Typography.subheading },
  owned: { ...Typography.caption, marginLeft: 'auto' },
  lockRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  lockText: { ...Typography.caption },
  buy: { alignSelf: 'flex-start' },
});
