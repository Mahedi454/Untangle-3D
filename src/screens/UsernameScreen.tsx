import { useRouter } from 'expo-router';
import { AtSign } from 'lucide-react-native';
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { CustomButton } from '../components/common/CustomButton';
import { GlassCard } from '../components/common/GlassCard';
import { Logo } from '../components/common/Logo';
import { Screen } from '../components/layout/Screen';
import { Brand } from '../constants/colors';
import type { TranslationKey } from '../constants/i18n';
import { Typography } from '../constants/typography';
import { useT, useTheme } from '../hooks/useGame';
import { USERNAME_MAX, validateUsername, type UsernameError } from '../services/usernameService';
import { useProgressStore } from '../store/progressStore';

const ERROR_KEYS: Record<UsernameError, TranslationKey> = {
  length: 'usernameLength',
  chars: 'usernameChars',
  reserved: 'usernameReserved',
  taken: 'usernameTaken',
  cooldown: 'usernameCooldown',
  network: 'usernameNetwork',
};

/** One-time, permanent username creation. */
export default function UsernameScreen() {
  const t = useT();
  const theme = useTheme();
  const router = useRouter();
  const chooseUsername = useProgressStore((s) => s.chooseUsername);
  const suggestion = useProgressStore.getState().playerName;
  const [name, setName] = useState(suggestion !== 'Player' ? suggestion : '');
  const [error, setError] = useState<UsernameError | null>(null);
  const [busy, setBusy] = useState(false);

  const format = name.length > 0 ? validateUsername(name) : null;
  const shownError = error ?? format;
  const canSubmit = name.length > 0 && format === null && !busy;

  const submit = async () => {
    if (!canSubmit) return;
    setBusy(true);
    const result = await chooseUsername(name);
    setBusy(false);
    if (result.ok) router.replace('/home');
    else setError(result.error);
  };

  return (
    <Screen>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.logo}>
            <Logo compact />
          </View>

          <GlassCard style={styles.card} padding={20}>
            <View style={styles.iconBubble}>
              <AtSign size={30} color="#fff" />
            </View>
            <Text style={[styles.title, { color: theme.text }]}>{t('chooseUsername')}</Text>
            <Text style={[styles.hint, { color: theme.textMuted }]}>{t('usernameHint')}</Text>

            <TextInput
              value={name}
              onChangeText={(v) => {
                setError(null);
                setName(v.replace(/\s/g, ''));
              }}
              maxLength={USERNAME_MAX}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="off"
              placeholder={t('usernamePlaceholder')}
              placeholderTextColor={theme.textMuted}
              returnKeyType="done"
              onSubmitEditing={submit}
              accessibilityLabel={t('chooseUsername')}
              style={[
                styles.input,
                {
                  color: theme.text,
                  backgroundColor: theme.surface,
                  borderColor: shownError ? Brand.danger : theme.border,
                },
              ]}
            />
            <View style={styles.meta}>
              <Text style={[styles.error, { color: Brand.danger }]}>
                {shownError ? t(ERROR_KEYS[shownError]) : ' '}
              </Text>
              <Text style={[styles.count, { color: theme.textMuted }]}>
                {name.length}/{USERNAME_MAX}
              </Text>
            </View>

            <CustomButton
              label={t('confirmUsername')}
              variant="success"
              size="lg"
              fullWidth
              disabled={!canSubmit}
              loading={busy}
              onPress={submit}
            />
          </GlassCard>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scroll: { flexGrow: 1, justifyContent: 'center', gap: 24, paddingVertical: 16 },
  logo: { alignItems: 'center' },
  card: { gap: 12, alignItems: 'stretch' },
  iconBubble: {
    alignSelf: 'center',
    width: 64,
    height: 64,
    borderRadius: 22,
    backgroundColor: Brand.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { ...Typography.title, textAlign: 'center' },
  hint: { ...Typography.body, textAlign: 'center' },
  input: {
    borderWidth: 2,
    borderRadius: 18,
    paddingHorizontal: 18,
    paddingVertical: 14,
    ...Typography.heading,
    textAlign: 'center',
  },
  meta: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 4 },
  error: { ...Typography.caption, flex: 1 },
  count: { ...Typography.caption },
});
