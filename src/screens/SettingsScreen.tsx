import {
  LogOut,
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
import { Alert, Linking, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { CustomButton } from '../components/common/CustomButton';
import { GlassCard } from '../components/common/GlassCard';
import { Modal } from '../components/common/Modal';
import { PressableScale } from '../components/common/PressableScale';
import { AppHeader } from '../components/layout/AppHeader';
import { Screen } from '../components/layout/Screen';
import { Brand } from '../constants/colors';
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
        <GlassCard style={styles.card}>
          <ToggleRow
            icon={<Volume2 size={22} color={Brand.primary} />}
            label={t('sound')}
            value={settings.sound}
            onChange={(sound) => update({ sound })}
          />
          <ToggleRow
            icon={<Music size={22} color={Brand.secondary} />}
            label={t('music')}
            value={settings.music}
            onChange={(music) => update({ music })}
          />
          <ToggleRow
            icon={<Smartphone size={22} color={Brand.success} />}
            label={t('vibration')}
            value={settings.vibration}
            onChange={(vibration) => update({ vibration })}
          />
        </GlassCard>

        <GlassCard style={styles.card}>
          <View style={styles.rowLeft}>
            {theme.dark ? (
              <Moon size={22} color={Brand.accentDark} />
            ) : (
              <Sun size={22} color={Brand.accentDark} />
            )}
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
            <Languages size={22} color={Brand.primary} />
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

        <GlassCard style={styles.card}>
          <Text style={[styles.rowLabel, { color: theme.text }]}>{t('account')}</Text>
          {isBackendConfigured ? (
            <>
              <Text style={[styles.accountText, { color: theme.textMuted }]} numberOfLines={1}>
                {t('signedInAs')} {email ?? '…'}
              </Text>
              <CustomButton
                label={t('signOut')}
                variant="ghost"
                ghostColor={Brand.danger}
                icon={<LogOut size={20} color={Brand.danger} />}
                fullWidth
                onPress={() => setSigningOut(true)}
              />
            </>
          ) : (
            <Text style={[styles.accountText, { color: theme.textMuted }]}>{t('offlineMode')}</Text>
          )}
        </GlassCard>

        <GlassCard style={styles.card}>
          <CustomButton
            label={t('privacy')}
            variant="ghost"
            ghostColor={theme.text}
            icon={<Shield size={20} color={theme.text} />}
            fullWidth
            onPress={openPrivacy}
          />
          <CustomButton
            label={t('resetProgress')}
            variant="danger"
            fullWidth
            icon={<Trash2 size={20} color="#fff" />}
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
  scroll: { gap: 14, paddingBottom: 16, paddingTop: 4 },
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
  accountText: { ...Typography.body },
  version: { ...Typography.caption, textAlign: 'center', marginTop: 4 },
  modalRow: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 18 },
});
