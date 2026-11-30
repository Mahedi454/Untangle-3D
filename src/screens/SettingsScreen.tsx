import {
  ChevronRight,
  LogOut,
  Mail,
  Languages,
  Moon,
  Music,
  Shield,
  Smartphone,
  Sun,
  Trash2,
  Volume2,
} from 'lucide-react-native';
import type { ReactNode } from 'react';
import { useState } from 'react';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Alert, Linking, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { Avatar } from '../components/common/Avatar';
import { CustomButton } from '../components/common/CustomButton';
import { GlassCard } from '../components/common/GlassCard';
import { Modal } from '../components/common/Modal';
import { PressableScale } from '../components/common/PressableScale';
import { AppHeader } from '../components/layout/AppHeader';
import { Screen } from '../components/layout/Screen';
import { Brand } from '../constants/colors';
import { levelFromXp } from '../constants/progression';
import { GameConfig } from '../constants/gameConfig';
import { LANGUAGE_NAMES } from '../constants/i18n';
import { Typography } from '../constants/typography';
import { useT, useTheme } from '../hooks/useGame';
import { useSound } from '../hooks/useSound';
import { signOut } from '../api/auth';
import { pushSave } from '../services/cloudSync';
import { isBackendConfigured } from '../api/supabase';
import { useAuthStore } from '../store/authStore';
import { useProgressStore } from '../store/progressStore';
import { useSettingsStore } from '../store/settingsStore';
import type { LanguageCode, ThemeMode } from '../types/user.types';

/** Coloured rounded square that holds a row icon. */
function IconBubble({ color, children }: { color: string; children: ReactNode }) {
  return <View style={[styles.bubble, { backgroundColor: `${color}26` }]}>{children}</View>;
}

/** Tappable list row: coloured icon, label and a chevron. Pass `textColor` for neutral rows. */
function ActionRow({
  icon,
  label,
  color,
  textColor,
  onPress,
}: {
  icon: ReactNode;
  label: string;
  color: string;
  textColor?: string;
  onPress: () => void;
}) {
  const theme = useTheme();
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      pressedScale={0.98}
      style={styles.actionRow}
    >
      <IconBubble color={color}>{icon}</IconBubble>
      <Text style={[styles.rowLabel, { color: textColor ?? color, flex: 1 }]}>{label}</Text>
      <ChevronRight size={20} color={theme.textMuted} />
    </PressableScale>
  );
}

function SectionLabel({ text }: { text: string }) {
  const theme = useTheme();
  return <Text style={[styles.sectionLabel, { color: theme.textMuted }]}>{text}</Text>;
}

function ToggleRow({
  icon,
  label,
  value,
  onChange,
}: {
  icon: ReactNode;
  label: string;
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  const theme = useTheme();
  const { click } = useSound();
  return (
    <View style={styles.row}>
      <View style={styles.rowLeft}>
        {icon}
        <Text style={[styles.rowLabel, { color: theme.text }]}>{label}</Text>
      </View>
      <Switch
        value={value}
        onValueChange={(v) => {
          click();
          onChange(v);
        }}
        trackColor={{ false: theme.boardGrid, true: Brand.primaryLight }}
        thumbColor={value ? Brand.primary : '#f4f3f4'}
        accessibilityLabel={label}
      />
    </View>
  );
}

function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { id: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  const theme = useTheme();
  const { click } = useSound();
  return (
    <View style={[styles.segment, { backgroundColor: theme.boardGrid }]}>
      {options.map((o) => {
        const selected = o.id === value;
        return (
          <PressableScale
            key={o.id}
            style={[styles.segItem, selected && { backgroundColor: Brand.primary }]}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            onPress={() => {
              click();
              onChange(o.id);
            }}
          >
            <Text
              style={[styles.segText, { color: selected ? '#fff' : theme.textMuted }]}
              numberOfLines={1}
              adjustsFontSizeToFit
            >
              {o.label}
            </Text>
          </PressableScale>
        );
      })}
    </View>
  );
}

export default function SettingsScreen() {
  const t = useT();
  const theme = useTheme();
  const settings = useSettingsStore();
  const update = useSettingsStore((s) => s.update);
  const resetProgress = useProgressStore((s) => s.resetProgress);
  const [confirming, setConfirming] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const router = useRouter();
  const email = useAuthStore((s) => s.email);
  const wipeLocal = useProgressStore((s) => s.wipeLocal);
  const playerName = useProgressStore((s) => s.playerName);
  const avatar = useProgressStore((s) => s.avatar);
  const xp = useProgressStore((s) => s.xp);

  const confirmSignOut = async () => {
    // Make sure the latest progress is in the cloud before it is removed from this device.
    await pushSave();
    await signOut();
    await wipeLocal();
    setSigningOut(false);
    router.replace('/login');
  };

  const openPrivacy = async () => {
    try {
      await Linking.openURL(GameConfig.privacyPolicyUrl);
    } catch {
      Alert.alert(t('privacy'), GameConfig.privacyPolicyUrl);
    }
  };

  return (
    <Screen>
      <AppHeader title={t('settings')} />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <LinearGradient
          colors={['#5B3FE0', '#3E7BFA']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.profile}
        >
          <View style={styles.profileDeco} pointerEvents="none" />
          <Avatar name={playerName} index={avatar} size={56} />
          <View style={{ flex: 1 }}>
            <Text style={styles.profileName} numberOfLines={1}>
              {playerName}
            </Text>
            <Text style={styles.profileSub} numberOfLines={1}>
              {t('playerLevel')} {levelFromXp(xp).level}
              {isBackendConfigured && email ? ` · ${email}` : ''}
            </Text>
          </View>
        </LinearGradient>

        <SectionLabel text={t('sound')} />
        <GlassCard style={styles.card}>
          <ToggleRow
            icon={
              <IconBubble color={Brand.primary}>
                <Volume2 size={20} color={Brand.primary} />
              </IconBubble>
            }
            label={t('sound')}
            value={settings.sound}
            onChange={(sound) => update({ sound })}
          />
          <ToggleRow
            icon={
              <IconBubble color={Brand.secondary}>
                <Music size={20} color={Brand.secondary} />
              </IconBubble>
            }
            label={t('music')}
            value={settings.music}
            onChange={(music) => update({ music })}
          />
          <ToggleRow
            icon={
              <IconBubble color={Brand.success}>
                <Smartphone size={20} color={Brand.success} />
              </IconBubble>
            }
            label={t('vibration')}
            value={settings.vibration}
            onChange={(vibration) => update({ vibration })}
          />
        </GlassCard>

        <SectionLabel text={`${t('theme')} · ${t('language')}`} />
        <GlassCard style={styles.card}>
          <View style={styles.rowLeft}>
            <IconBubble color={Brand.accent}>
              {theme.dark ? (
                <Moon size={20} color={Brand.accentDark} />
              ) : (
                <Sun size={20} color={Brand.accentDark} />
              )}
            </IconBubble>
            <Text style={[styles.rowLabel, { color: theme.text }]}>{t('theme')}</Text>
          </View>
          <Segmented<ThemeMode>
            value={settings.theme}
            onChange={(theme_) => update({ theme: theme_ })}
            options={[
              { id: 'light', label: t('themeLight') },
              { id: 'dark', label: t('themeDark') },
              { id: 'system', label: t('themeSystem') },
            ]}
          />
        </GlassCard>

        <GlassCard style={styles.card}>
          <View style={styles.rowLeft}>
            <IconBubble color={Brand.blue}>
              <Languages size={20} color={Brand.blue} />
            </IconBubble>
            <Text style={[styles.rowLabel, { color: theme.text }]}>{t('language')}</Text>
          </View>
          <Segmented<LanguageCode>
            value={settings.language}
            onChange={(language) => update({ language })}
            options={(Object.keys(LANGUAGE_NAMES) as LanguageCode[]).map((id) => ({
              id,
              label: LANGUAGE_NAMES[id],
            }))}
          />
        </GlassCard>

        <SectionLabel text={t('account')} />
        <GlassCard style={styles.listCard} padding={6}>
          <View style={styles.infoRow}>
            <IconBubble color={Brand.blue}>
              <Mail size={20} color={Brand.blue} />
            </IconBubble>
            <View style={{ flex: 1 }}>
              {isBackendConfigured ? (
                <>
                  <Text style={[styles.infoCaption, { color: theme.textMuted }]}>
                    {t('signedInAs')}
                  </Text>
                  <Text style={[styles.rowLabel, { color: theme.text }]} numberOfLines={1}>
                    {email ?? '…'}
                  </Text>
                </>
              ) : (
                <Text style={[styles.rowLabel, { color: theme.textMuted }]}>
                  {t('offlineMode')}
                </Text>
              )}
            </View>
          </View>
          {isBackendConfigured ? (
            <>
              <View style={[styles.divider, { backgroundColor: theme.border }]} />
              <ActionRow
                color={Brand.danger}
                icon={<LogOut size={20} color={Brand.danger} />}
                label={t('signOut')}
                onPress={() => setSigningOut(true)}
              />
            </>
          ) : null}
        </GlassCard>

        <SectionLabel text={t('privacy')} />
        <GlassCard style={styles.listCard} padding={6}>
          <ActionRow
            color={Brand.primary}
            icon={<Shield size={20} color={Brand.primary} />}
            label={t('privacy')}
            textColor={theme.text}
            onPress={openPrivacy}
          />
          <View style={[styles.divider, { backgroundColor: theme.border }]} />
          <ActionRow
            color={Brand.danger}
            icon={<Trash2 size={20} color={Brand.danger} />}
            label={t('resetProgress')}
            onPress={() => setConfirming(true)}
          />
        </GlassCard>
        <Text style={[styles.version, { color: theme.textMuted }]}>
          UNTANGLE 3D · {t('version')} 1.0.0
        </Text>
      </ScrollView>

      <Modal visible={signingOut} onRequestClose={() => setSigningOut(false)}>
        <Text style={[Typography.heading, { color: theme.text }]}>{t('signOutConfirmTitle')}</Text>
        <Text style={[Typography.body, { color: theme.textMuted, marginTop: 8 }]}>
          {t('signOutConfirmBody')}
        </Text>
        <View style={styles.modalRow}>
          <CustomButton
            label={t('cancel')}
            variant="ghost"
            ghostColor={theme.textMuted}
            onPress={() => setSigningOut(false)}
          />
          <CustomButton label={t('signOut')} variant="danger" onPress={confirmSignOut} />
        </View>
      </Modal>

      <Modal visible={confirming} onRequestClose={() => setConfirming(false)}>
        <Text style={[Typography.heading, { color: theme.text }]}>{t('resetConfirmTitle')}</Text>
        <Text style={[Typography.body, { color: theme.textMuted, marginTop: 8 }]}>
          {t('resetConfirmBody')}
        </Text>
        <View style={styles.modalRow}>
          <CustomButton
            label={t('cancel')}
            variant="ghost"
            ghostColor={theme.textMuted}
            onPress={() => setConfirming(false)}
          />
          <CustomButton
            label={t('reset')}
            variant="danger"
            onPress={() => {
              void resetProgress();
              setConfirming(false);
            }}
          />
        </View>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  scroll: { gap: 12, paddingBottom: 16, paddingTop: 4 },
  bubble: {
    width: 38,
    height: 38,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionLabel: { ...Typography.caption, marginTop: 6, marginLeft: 6 },
  profile: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    borderRadius: 26,
    padding: 16,
    overflow: 'hidden',
  },
  profileDeco: {
    position: 'absolute',
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: 'rgba(255,255,255,0.12)',
    top: -60,
    right: -30,
  },
  profileName: { ...Typography.heading, color: '#fff' },
  profileSub: { ...Typography.caption, color: 'rgba(255,255,255,0.88)' },
  card: { gap: 12 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 44,
  },
  rowLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  rowLabel: { ...Typography.subheading },
  segment: { flexDirection: 'row', borderRadius: 16, padding: 4, gap: 4 },
  segItem: {
    flex: 1,
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segText: { ...Typography.caption, fontSize: 13 },
  listCard: { gap: 0 },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10 },
  infoCaption: { ...Typography.caption },
  actionRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10, minHeight: 56 },
  divider: { height: 1, marginHorizontal: 10, opacity: 0.6 },
  version: { ...Typography.caption, textAlign: 'center', marginTop: 4 },
  modalRow: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 18 },
});
