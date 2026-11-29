import { useRouter } from 'expo-router';
import { BarChart3, ChevronRight, ListChecks, Pencil, Settings, Trophy } from 'lucide-react-native';
import { useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Avatar } from '../components/common/Avatar';
import { CoinBadge, GemBadge } from '../components/common/CoinBadge';
import { XpBar } from '../components/common/XpBar';
import { CustomButton } from '../components/common/CustomButton';
import { GlassCard } from '../components/common/GlassCard';
import { Modal } from '../components/common/Modal';
import { PressableScale } from '../components/common/PressableScale';
import { AppHeader } from '../components/layout/AppHeader';
import { BottomNavigation } from '../components/layout/BottomNavigation';
import { Screen } from '../components/layout/Screen';
import { Brand } from '../constants/colors';
import { AVATAR_COLORS } from '../constants/progression';
import type { TranslationKey } from '../constants/i18n';
import { Fonts, Typography } from '../constants/typography';
import { useT, useTheme } from '../hooks/useGame';
import { useGameProgress } from '../hooks/useGameProgress';
import { USERNAME_MAX, validateUsername, type UsernameError } from '../services/usernameService';
import { useProgressStore } from '../store/progressStore';
import { formatNumber, formatPlaytime } from '../utils/formatting';

function Stat({ label, value }: { label: string; value: string }) {
  const theme = useTheme();
  return (
    <View style={styles.stat}>
      <Text
        style={[styles.statValue, { color: theme.text }]}
        numberOfLines={1}
        adjustsFontSizeToFit
      >
        {value}
      </Text>
      <Text style={[styles.statLabel, { color: theme.textMuted }]}>{label}</Text>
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
      {icon}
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
  const p = useProgressStore();
  const renameUser = useProgressStore((st) => st.renameUser);
  const setAvatar = useProgressStore((st) => st.setAvatar);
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
        right={
          <View style={styles.badges}>
            <CoinBadge amount={progress.coins} compact />
            <GemBadge amount={progress.gems} compact />
          </View>
        }
      />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <GlassCard style={styles.hero} padding={20}>
          <Avatar name={progress.playerName} index={progress.avatar} size={88} />
          <View style={styles.nameRow}>
            <Text style={[styles.name, { color: theme.text }]} numberOfLines={1}>
              {progress.playerName}
            </Text>
            <PressableScale
              onPress={openEditor}
              accessibilityRole="button"
              accessibilityLabel={t('editUsername')}
              style={[
                styles.editBtn,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}
            >
              <Pencil size={16} color={theme.text} />
            </PressableScale>
          </View>
          {saved ? (
            <Text style={[styles.saved, { color: Brand.success }]}>{t('usernameUpdated')}</Text>
          ) : null}
          <Text style={[styles.sub, { color: theme.textMuted }]}>
            {t('level')} {progress.currentLevel} · {formatNumber(progress.totalScore)} {t('score')}
          </Text>
          <View style={styles.xp}>
            <XpBar xp={progress.xp} />
          </View>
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
                {null}
              </PressableScale>
            ))}
          </View>
        </GlassCard>

        <GlassCard style={styles.statsCard} padding={16}>
          <View style={styles.statRow}>
            <Stat label={t('puzzlesSolved')} value={formatNumber(p.totalPuzzlesSolved)} />
            <Stat label={t('totalStars')} value={`${progress.stars}`} />
          </View>
          <View style={styles.statRow}>
            <Stat label={t('highScore')} value={formatNumber(p.endless.highScore)} />
            <Stat label={t('playtime')} value={formatPlaytime(p.totalPlaytime)} />
          </View>
          <View style={styles.statRow}>
            <Stat label={t('totalCoinsEarned')} value={formatNumber(p.totalCoinsEarned)} />
            <Stat label={t('noHintSolves')} value={formatNumber(p.noHintSolves)} />
          </View>
        </GlassCard>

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
  hero: { alignItems: 'center', gap: 6 },
  avatar: {
    width: 84,
    height: 84,
    borderRadius: 42,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: '#fff', fontFamily: Fonts.headingExtra, fontSize: 38 },
  name: { ...Typography.title, flexShrink: 1 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 10, maxWidth: '100%' },
  editBtn: {
    width: 34,
    height: 34,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badges: { gap: 4, alignItems: 'flex-end' },
  xp: { alignSelf: 'stretch', marginTop: 8 },
  pickerLabel: { ...Typography.caption, marginTop: 10 },
  picker: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10 },
  swatch: { width: 34, height: 34, borderRadius: 17, borderWidth: 3, borderColor: 'transparent' },
  swatchActive: { borderColor: '#fff' },
  saved: { ...Typography.caption },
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
  statsCard: { gap: 14 },
  statRow: { flexDirection: 'row', gap: 12 },
  stat: { flex: 1, alignItems: 'center', gap: 2 },
  statValue: { ...Typography.title },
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
