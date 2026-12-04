import { useRouter } from 'expo-router';
import {
  BarChart3,
  Check,
  ChevronRight,
  Clock,
  ListChecks,
  Medal,
  Pencil,
  Settings,
  Sparkles,
  Star,
  Trophy,
  Zap,
} from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Avatar } from '../components/common/Avatar';
import { CoinIcon } from '../components/common/CoinBadge';
import { WalletPill } from '../components/common/WalletPill';
import { ProgressBar } from '../components/common/ProgressBar';
import { CustomButton } from '../components/common/CustomButton';
import { GlassCard } from '../components/common/GlassCard';
import { Modal } from '../components/common/Modal';
import { PressableScale } from '../components/common/PressableScale';
import { AppHeader } from '../components/layout/AppHeader';
import { BottomNavigation } from '../components/layout/BottomNavigation';
import { Screen } from '../components/layout/Screen';
import { Brand, Gradients } from '../constants/colors';
import { levelFromXp } from '../constants/progression';
import { leagueFor } from '../engine/battleEngine';
import { AVATAR_COLORS } from '../constants/progression';
import type { TranslationKey } from '../constants/i18n';
import { Fonts, Typography } from '../constants/typography';
import { useT, useTheme } from '../hooks/useGame';
import { useGameProgress } from '../hooks/useGameProgress';
import { usePlayerStats } from '../hooks/usePlayerStats';
import { USERNAME_MAX, validateUsername, type UsernameError } from '../services/usernameService';
import { useProgressStore } from '../store/progressStore';
import { formatNumber, formatPlaytime } from '../utils/formatting';

function Stat({
  label,
  value,
  icon,
  tint,
}: {
  label: string;
  value: string;
  icon: ReactNode;
  tint: string;
}) {
  const theme = useTheme();
  return (
    <View style={[styles.stat, { backgroundColor: `${tint}1F`, borderColor: `${tint}44` }]}>
      <View style={[styles.statIcon, { backgroundColor: `${tint}33` }]}>{icon}</View>
      <Text
        style={[styles.statValue, { color: theme.text }]}
        numberOfLines={1}
        adjustsFontSizeToFit
      >
        {value}
      </Text>
      <Text style={[styles.statLabel, { color: theme.textMuted }]} numberOfLines={2}>
        {label}
      </Text>
    </View>
  );
}

function LinkRow({
  icon,
  label,
  onPress,
}: {
  icon: ReactNode;
  label: string;
  onPress: () => void;
}) {
  const theme = useTheme();
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      pressedScale={0.98}
      style={[styles.link, { backgroundColor: theme.surfaceStrong, borderColor: theme.border }]}
    >
      <View style={[styles.linkIcon, { backgroundColor: theme.surface }]}>{icon}</View>
      <Text style={[styles.linkText, { color: theme.text }]}>{label}</Text>
      <ChevronRight size={20} color={theme.textMuted} />
    </PressableScale>
  );
}

/** Profile tab: real data from this device; hub for achievements, statistics and settings. */
const ERROR_KEYS: Record<UsernameError, TranslationKey> = {
  length: 'usernameLength',
  chars: 'usernameChars',
  reserved: 'usernameReserved',
  taken: 'usernameTaken',
  cooldown: 'usernameCooldown',
  network: 'usernameNetwork',
};

export default function ProfileScreen() {
  const t = useT();
  const theme = useTheme();
  const router = useRouter();
  const progress = useGameProgress();
  const p = usePlayerStats();
  const renameUser = useProgressStore((st) => st.renameUser);
  const setAvatar = useProgressStore((st) => st.setAvatar);
  const trophies = useProgressStore((st) => st.trophies);
  const league = leagueFor(trophies);
  const levelInfo = levelFromXp(progress.xp);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState<UsernameError | null>(null);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);

  const format = draft.length > 0 ? validateUsername(draft) : null;
  const shownError = error ?? format;
  const canSave = draft.length > 0 && format === null && !busy;

  const openEditor = () => {
    setDraft(progress.playerName);
    setError(null);
    setEditing(true);
  };

  const save = async () => {
    if (!canSave) return;
    setBusy(true);
    const result = await renameUser(draft);
    setBusy(false);
    if (result.ok) {
      setEditing(false);
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } else {
      setError(result.error);
    }
  };

  return (
    <Screen>
      <AppHeader
        title={t('profile')}
        showBack={false}
        right={<WalletPill coins={progress.coins} gems={progress.gems} />}
      />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <LinearGradient
          colors={['#5B3FE0', '#3E7BFA', '#36B8FF']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.hero}
        >
          <View style={styles.decoA} pointerEvents="none" />
          <View style={styles.decoB} pointerEvents="none" />
          <View style={styles.avatarRing}>
            <Avatar name={progress.playerName} index={progress.avatar} size={92} />
            <View style={styles.levelBadge}>
              <Text style={styles.levelBadgeText}>{levelInfo.level}</Text>
            </View>
          </View>
          <View style={styles.nameRow}>
            <Text style={styles.name} numberOfLines={1}>
              {progress.playerName}
            </Text>
            <PressableScale
              onPress={openEditor}
              accessibilityRole="button"
              accessibilityLabel={t('editUsername')}
              style={styles.editBtn}
            >
              <Pencil size={16} color="#fff" />
            </PressableScale>
          </View>
          {saved ? <Text style={styles.saved}>{t('usernameUpdated')}</Text> : null}
          <View style={styles.chips}>
            <View style={[styles.chip, { backgroundColor: `${league.color}33` }]}>
              <Trophy size={14} color={league.color} fill={league.color} />
              <Text style={styles.chipText}>
                {t(`league_${league.id}` as TranslationKey)} · {trophies}
              </Text>
            </View>
            <View style={styles.chip}>
              <Star size={14} color={Brand.accent} fill={Brand.accent} />
              <Text style={styles.chipText}>
                {t('level')} {progress.currentLevel}
              </Text>
            </View>
            <View style={styles.chip}>
              <Zap size={14} color="#fff" />
              <Text style={styles.chipText}>{formatNumber(progress.totalScore)}</Text>
            </View>
          </View>
          <View style={styles.xp}>
            <View style={styles.xpRow}>
              <Text style={styles.xpLevel}>
                {t('playerLevel')} {levelInfo.level}
              </Text>
              <Text style={styles.xpText}>
                {formatNumber(levelInfo.current)} / {formatNumber(levelInfo.needed)} XP
              </Text>
            </View>
            <ProgressBar progress={levelInfo.progress} height={10} colors={Gradients.coin} />
          </View>
        </LinearGradient>

        <GlassCard style={styles.pickerCard} padding={14}>
          <Text style={[styles.pickerLabel, { color: theme.textMuted }]}>{t('chooseAvatar')}</Text>
          <View style={styles.picker}>
            {AVATAR_COLORS.map((color, i) => (
              <PressableScale
                key={color}
                onPress={() => setAvatar(i)}
                accessibilityRole="button"
                accessibilityLabel={`${t('chooseAvatar')} ${i + 1}`}
                accessibilityState={{ selected: i === progress.avatar }}
                style={[
                  styles.swatch,
                  { backgroundColor: color },
                  i === progress.avatar && styles.swatchActive,
                ]}
              >
                {i === progress.avatar ? <Check size={16} color="#fff" strokeWidth={3.5} /> : null}
              </PressableScale>
            ))}
          </View>
        </GlassCard>

        <View style={styles.statGrid}>
          <Stat
            tint={Brand.cyan}
            icon={<Sparkles size={18} color={Brand.cyan} />}
            label={t('puzzlesSolved')}
            value={formatNumber(p.totalPuzzlesSolved)}
          />
          <Stat
            tint={Brand.accent}
            icon={<Star size={18} color={Brand.accent} fill={Brand.accent} />}
            label={t('totalStars')}
            value={`${progress.stars}`}
          />
          <Stat
            tint={Brand.primary}
            icon={<Medal size={18} color="#9C86FF" />}
            label={t('highScore')}
            value={formatNumber(p.endlessHighScore)}
          />
          <Stat
            tint={Brand.blue}
            icon={<Clock size={18} color={Brand.blue} />}
            label={t('playtime')}
            value={formatPlaytime(p.totalPlaytime)}
          />
          <Stat
            tint={Brand.accent}
            icon={<CoinIcon size={18} />}
            label={t('totalCoinsEarned')}
            value={formatNumber(p.totalCoinsEarned)}
          />
          <Stat
            tint={Brand.success}
            icon={<Zap size={18} color={Brand.success} />}
            label={t('noHintSolves')}
            value={formatNumber(p.noHintSolves)}
          />
        </View>

        <LinkRow
          icon={<ListChecks size={22} color={Brand.cyan} />}
          label={t('missions')}
          onPress={() => router.push('/missions')}
        />
        <LinkRow
          icon={<Trophy size={22} color={Brand.accent} />}
          label={t('achievements')}
          onPress={() => router.push('/achievements')}
        />
        <LinkRow
          icon={<BarChart3 size={22} color={Brand.blue} />}
          label={t('statistics')}
          onPress={() => router.push('/statistics')}
        />
        <LinkRow
          icon={<Settings size={22} color={Brand.primaryLight} />}
          label={t('settings')}
          onPress={() => router.push('/settings')}
        />
      </ScrollView>
      <BottomNavigation active="profile" />
      <Modal visible={editing} onRequestClose={() => setEditing(false)}>
        <Text style={[Typography.heading, { color: theme.text }]}>{t('editUsername')}</Text>

        <Text style={[Typography.caption, { color: theme.textMuted, marginTop: 6 }]}>
          {t('changeLimitInfo')}
        </Text>

        <TextInput
          value={draft}

          onChangeText={(v) => {
            setError(null);

            setDraft(v.replace(/\s/g, ''));
          }}

          maxLength={USERNAME_MAX}

          autoCapitalize="none"

          autoCorrect={false}

          autoFocus

          placeholder={t('newUsername')}

          placeholderTextColor={theme.textMuted}

          accessibilityLabel={t('newUsername')}

          style={[
            styles.input,

            {
              color: theme.text,

              backgroundColor: theme.surface,

              borderColor: shownError ? Brand.danger : theme.border,
            },
          ]}
        />

        <Text style={[styles.error, { color: Brand.danger }]}>
          {shownError ? t(ERROR_KEYS[shownError]) : ' '}
        </Text>

        <View style={styles.modalRow}>
          <CustomButton
            label={t('cancel')}

            variant="ghost"

            ghostColor={theme.textMuted}

            onPress={() => setEditing(false)}
          />

          <CustomButton
            label={t('confirmUsername')}

            variant="success"

            loading={busy}

            disabled={!canSave}

            onPress={save}
          />
        </View>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  scroll: { gap: 12, paddingBottom: 16 },
  hero: {
    alignItems: 'center',
    gap: 8,
    borderRadius: 28,
    padding: 20,
    overflow: 'hidden',
    shadowColor: '#3E2FB8',
    shadowOpacity: 0.35,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  decoA: {
    position: 'absolute',
    width: 190,
    height: 190,
    borderRadius: 95,
    backgroundColor: 'rgba(255,255,255,0.10)',
    top: -70,
    right: -50,
  },
  decoB: {
    position: 'absolute',
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: 'rgba(255,255,255,0.08)',
    bottom: -50,
    left: -40,
  },
  avatarRing: {
    padding: 4,
    borderRadius: 60,
    backgroundColor: 'rgba(255,255,255,0.9)',
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 5 },
    elevation: 6,
  },
  levelBadge: {
    position: 'absolute',
    right: -6,
    bottom: -4,
    minWidth: 34,
    height: 34,
    paddingHorizontal: 6,
    borderRadius: 17,
    backgroundColor: Brand.accent,
    borderWidth: 3,
    borderColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  levelBadgeText: { color: '#4A3600', fontFamily: Fonts.headingExtra, fontSize: 15 },
  name: { ...Typography.title, color: '#fff', flexShrink: 1 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 10, maxWidth: '100%', marginTop: 4 },
  editBtn: {
    width: 34,
    height: 34,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.18)',
  },
  chipText: { ...Typography.caption, color: '#fff', fontSize: 13 },
  xp: { alignSelf: 'stretch', marginTop: 6, gap: 6 },
  xpRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  xpLevel: { ...Typography.subheading, color: '#fff' },
  xpText: { ...Typography.caption, color: 'rgba(255,255,255,0.85)' },
  pickerCard: { gap: 10 },
  statGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  statIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  linkIcon: {
    width: 40,
    height: 40,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickerLabel: { ...Typography.caption, textAlign: 'center' },
  picker: { flexDirection: 'row', justifyContent: 'space-between' },
  swatch: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 3,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  swatchActive: { borderColor: '#fff', transform: [{ scale: 1.12 }] },
  saved: { ...Typography.caption, color: '#C8FFE3' },
  input: {
    borderWidth: 2,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginTop: 12,
    ...Typography.subheading,
  },
  error: { ...Typography.caption, marginTop: 6, minHeight: 18 },
  modalRow: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 8 },
  sub: { ...Typography.body },
  stat: {
    width: '48.4%',
    flexGrow: 1,
    alignItems: 'center',
    gap: 4,
    borderRadius: 20,
    borderWidth: 1,
    paddingVertical: 14,
    paddingHorizontal: 8,
  },
  statValue: { ...Typography.title, fontSize: 24 },
  statLabel: { ...Typography.caption, textAlign: 'center' },
  link: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  linkText: { ...Typography.subheading, flex: 1 },
});
