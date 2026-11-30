import { Gem, Lock } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Svg from 'react-native-svg';
import {
  BUILDINGS,
  BUILDING_CATEGORIES,
  RARITY_COLORS,
  type BuildingCategory,
  type BuildingDef,
  type BuildingType,
} from '../../constants/buildings';
import { Brand } from '../../constants/colors';
import type { TranslationKey } from '../../constants/i18n';
import { Fonts, Typography } from '../../constants/typography';
import { buildLimit, hasSpaceFor, ownedCount, townHallNeeded } from '../../engine/kingdomEngine';
import { useT } from '../../hooks/useGame';
import { formatPlaytime } from '../../utils/formatting';
import type { KingdomState } from '../../types/user.types';
import { CoinIcon } from '../common/CoinBadge';
import { CustomButton } from '../common/CustomButton';
import { Modal } from '../common/Modal';
import { PressableScale } from '../common/PressableScale';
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
  const w = 92;
  const h = 78;
  const tw = def.w > 1 ? 84 : 58;
  return (
    <Svg width={w} height={h}>
      <BuildingArt type={def.id} level={1} flip={false} cx={w / 2} cy={h * 0.74} tw={tw} />
    </Svg>
  );
}

/**
 * The building shop: every building is shown at once in a grid. Locked or unaffordable ones stay
 * visible but dimmed, and tapping one explains what is missing.
 */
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
  const [note, setNote] = useState<string | null>(null);
  const [category, setCategory] = useState<BuildingCategory | 'all'>('all');
  const { width, height } = useWindowDimensions();
  const wide = width >= 700;
  const cols = wide ? 5 : 3;
  const cardWidth = wide ? 128 : (`${100 / cols - 1.6}%` as const);

  useEffect(() => {
    if (!visible) setNote(null);
  }, [visible]);

  const shown = BUILDINGS.filter((b) => category === 'all' || b.category === category);

  const reason = (def: BuildingDef): TranslationKey | null => {
    if (playerLevel < def.unlockLevel) return 'needPlayerLevel';
    if (ownedCount(kingdom, def.id) >= buildLimit(kingdom, def.id)) {
      return buildLimit(kingdom, def.id) === 0 ? 'needTownHall' : 'limitReached';
    }
    if (coins < def.cost.coins) return 'notEnoughCoins';
    if (gems < def.cost.gems) return 'notEnoughGems';
    if (!hasSpaceFor(kingdom, def.id)) return 'noSpace';
    return null;
  };

  const choose = (def: BuildingDef) => {
    const why = reason(def);
    if (why === null) {
      onPick(def.id);
    } else if (why === 'needPlayerLevel') {
      setNote(`${t(`bld_${def.id}` as TranslationKey)}: ${t(why)} ${def.unlockLevel}`);
    } else if (why === 'needTownHall') {
      setNote(`${t(`bld_${def.id}` as TranslationKey)}: ${t(why)} ${townHallNeeded(def.id)}`);
    } else {
      setNote(`${t(`bld_${def.id}` as TranslationKey)}: ${t(why)}`);
    }
  };

  return (
    <Modal dark visible={visible} onRequestClose={onClose} wide={wide}>
      {wide ? null : <Text style={styles.title}>{t('shop')}</Text>}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.tabsScroll}
        contentContainerStyle={styles.tabs}
      >
        {(['all', ...BUILDING_CATEGORIES] as const).map((c) => (
          <PressableScale
            key={c}
            onPress={() => setCategory(c)}
            accessibilityRole="tab"
            accessibilityState={{ selected: category === c }}
            style={[styles.tab, category === c && styles.tabActive]}
          >
            <Text style={[styles.tabText, category === c && styles.tabTextActive]}>
              {t(
                c === 'all'
                  ? 'catAll'
                  : (`cat${c[0].toUpperCase()}${c.slice(1)}` as TranslationKey),
              )}
            </Text>
          </PressableScale>
        ))}
      </ScrollView>
      <ScrollView
        horizontal={wide}
        style={wide ? undefined : { maxHeight: Math.max(120, height - 350) }}
        contentContainerStyle={wide ? styles.row : styles.grid}
        showsVerticalScrollIndicator={false}
      >
        {shown.length === 0 ? <Text style={styles.empty}>{t('nothingHere')}</Text> : null}
        {shown.map((def) => {
          const why = reason(def);
          const locked = playerLevel < def.unlockLevel;
          const color = RARITY_COLORS[def.rarity];
          return (
            <PressableScale
              key={def.id}
              onPress={() => choose(def)}
              accessibilityRole="button"
              accessibilityLabel={`${t(`bld_${def.id}` as TranslationKey)}, ${t(def.rarity)}`}
              accessibilityState={{ disabled: why !== null }}
              pressedScale={0.96}
              style={[
                styles.card,
                { width: cardWidth, borderColor: color },
                why !== null && styles.dim,
              ]}
            >
              <View style={[styles.rarityBar, { backgroundColor: color }]} />
              <View style={styles.preview}>
                <Preview def={def} />
                {locked ? (
                  <View style={styles.lock}>
                    <Lock size={14} color="#fff" />
                    <Text style={styles.lockText}>{def.unlockLevel}</Text>
                  </View>
                ) : null}
              </View>
              <Text style={styles.name} numberOfLines={2}>
                {t(`bld_${def.id}` as TranslationKey)}
              </Text>
              <View style={styles.priceRow}>
                {def.cost.coins > 0 ? (
                  <View style={styles.price}>
                    <CoinIcon size={13} />
                    <Text
                      style={[styles.priceText, coins < def.cost.coins && !locked && styles.short]}
                    >
                      {def.cost.coins}
                    </Text>
                  </View>
                ) : null}
                {def.cost.gems > 0 ? (
                  <View style={styles.price}>
                    <Gem size={13} color={Brand.cyan} />
                    <Text
                      style={[styles.priceText, gems < def.cost.gems && !locked && styles.short]}
                    >
                      {def.cost.gems}
                    </Text>
                  </View>
                ) : null}
              </View>
              <Text style={styles.owned}>
                {formatPlaytime(def.buildSeconds)} · {ownedCount(kingdom, def.id)}/
                {buildLimit(kingdom, def.id)}
              </Text>
            </PressableScale>
          );
        })}
      </ScrollView>
      <View style={styles.noteSlot}>{note ? <Text style={styles.note}>{note}</Text> : null}</View>
      <CustomButton label={t('done')} variant="ghost" ghostColor="#B7C1DC" onPress={onClose} />
    </Modal>
  );
}

const styles = StyleSheet.create({
  tabsScroll: { flexGrow: 0, marginBottom: 8 },
  tabs: { gap: 6, paddingHorizontal: 2 },
  tab: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  tabActive: { backgroundColor: Brand.primary },
  tabText: { ...Typography.caption, color: '#B7C1DC' },
  tabTextActive: { color: '#fff' },
  empty: { ...Typography.caption, color: '#B7C1DC', padding: 16 },
  title: { ...Typography.heading, color: '#fff', textAlign: 'center', marginBottom: 6 },
  row: { flexDirection: 'row', gap: 8, paddingHorizontal: 2, paddingBottom: 4 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' },
  card: {
    minWidth: 96,
    alignItems: 'center',
    borderWidth: 1.5,
    borderRadius: 16,
    paddingBottom: 8,
    overflow: 'hidden',
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  dim: { opacity: 0.55 },
  rarityBar: { height: 4, alignSelf: 'stretch' },
  preview: { height: 78, alignItems: 'center', justifyContent: 'center', marginTop: 4 },
  lock: {
    position: 'absolute',
    top: 2,
    right: 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    backgroundColor: 'rgba(16,21,43,0.85)',
    borderRadius: 10,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  lockText: { color: '#fff', fontFamily: Fonts.headingExtra, fontSize: 11 },
  name: {
    ...Typography.caption,
    color: '#fff',
    textAlign: 'center',
    minHeight: 30,
    paddingHorizontal: 4,
    marginTop: 2,
  },
  priceRow: { flexDirection: 'row', gap: 8, alignItems: 'center', minHeight: 18 },
  price: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  priceText: { ...Typography.caption, color: '#fff' },
  short: { color: Brand.danger },
  owned: { ...Typography.caption, fontSize: 10, color: '#B7C1DC', marginTop: 2 },
  noteSlot: { minHeight: 24, justifyContent: 'center', paddingVertical: 4 },
  note: { ...Typography.caption, color: Brand.accent, textAlign: 'center' },
});
