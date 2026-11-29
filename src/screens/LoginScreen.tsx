import { useRouter } from 'expo-router';
import { Mail, ShieldCheck } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  OTP_LENGTH,
  isValidCode,
  isValidEmail,
  normalizeEmail,
  requestEmailCode,
  verifyEmailCode,
  type AuthError,
} from '../api/auth';
import { CustomButton } from '../components/common/CustomButton';
import { GlassCard } from '../components/common/GlassCard';
import { Logo } from '../components/common/Logo';
import { PressableScale } from '../components/common/PressableScale';
import { Screen } from '../components/layout/Screen';
import { Brand } from '../constants/colors';
import type { TranslationKey } from '../constants/i18n';
import { Fonts, Typography } from '../constants/typography';
import { useT, useTheme } from '../hooks/useGame';
import { syncAccount } from '../services/cloudSync';
import { nextRoute } from '../services/startRoute';
import { useProgressStore } from '../store/progressStore';

const RESEND_SECONDS = 30;

const ERROR_KEYS: Record<AuthError, TranslationKey> = {
  invalid_email: 'invalidEmail',
  invalid_code: 'invalidCode',
  rate_limit: 'tooManyRequests',
  network: 'usernameNetwork',
  unavailable: 'loginFailed',
  failed: 'loginFailed',
};

/** Email + 6-digit code sign-in. Progress, username and rewards belong to this account. */
export default function LoginScreen() {
  const t = useT();
  const theme = useTheme();
  const router = useRouter();
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<AuthError | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const verifying = useRef(false);

  useEffect(() => {
    if (cooldown <= 0) return;
    const id = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(id);
  }, [cooldown]);

  const sendCode = async () => {
    if (busy) return;
    if (!isValidEmail(email)) {
      setError('invalid_email');
      return;
    }
    setBusy(true);
    setError(null);
    const result = await requestEmailCode(email);
    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setCode('');
    setCooldown(RESEND_SECONDS);
    setStep('code');
  };

  const verify = async (value: string) => {
    if (verifying.current || !isValidCode(value)) return;
    verifying.current = true;
    setBusy(true);
    setError(null);
    const result = await verifyEmailCode(email, value);
    if (!result.ok) {
      setBusy(false);
      verifying.current = false;
      setError(result.error);
      return;
    }
    // Load the account's username before choosing the next screen; the save syncs in the background.
    const confirmed = await syncAccount({ identityTimeoutMs: 10000 });
    const p = useProgressStore.getState();
    router.replace(
      nextRoute({
        onboardingDone: p.onboardingDone,
        backendConfigured: true,
        signedIn: true,
        // If the server could not be asked, show the username step: claiming returns an existing name.
        usernameLocked: confirmed && p.usernameLocked,
      }),
    );
  };

  const onCodeChange = (v: string) => {
    const digits = v.replace(/\D/g, '').slice(0, OTP_LENGTH);
    setCode(digits);
    setError(null);
    if (digits.length === OTP_LENGTH) void verify(digits);
  };

  const inputStyle = [
    styles.input,
    {
      color: theme.text,
      backgroundColor: theme.surface,
      borderColor: error ? Brand.danger : theme.border,
    },
  ];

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
          <Logo compact />
          <GlassCard style={styles.card} padding={20}>
            <View style={styles.iconBubble}>
              <Mail size={30} color="#fff" />
            </View>
            <Text style={[styles.title, { color: theme.text }]}>{t('loginTitle')}</Text>

            {step === 'email' ? (
              <>
                <Text style={[styles.body, { color: theme.textMuted }]}>{t('loginBody')}</Text>
                <TextInput
                  value={email}
                  onChangeText={(v) => {
                    setEmail(v);
                    setError(null);
                  }}
                  placeholder={t('emailPlaceholder')}
                  placeholderTextColor={theme.textMuted}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete="email"
                  textContentType="emailAddress"
                  returnKeyType="send"
                  onSubmitEditing={sendCode}
                  accessibilityLabel={t('emailLabel')}
                  style={inputStyle}
                />
                <View style={styles.errorSlot}>
                  {error ? <Text style={styles.error}>{t(ERROR_KEYS[error])}</Text> : null}
                </View>
                <CustomButton
                  label={t('sendCode')}
                  variant="primary"
                  size="lg"
                  fullWidth
                  loading={busy}
                  disabled={email.length === 0}
                  onPress={sendCode}
                />
              </>
            ) : (
              <>
                <Text style={[styles.body, { color: theme.textMuted }]}>
                  {t('codeSentTo')} {normalizeEmail(email)}
                </Text>
                <TextInput
                  value={code}
                  onChangeText={onCodeChange}
                  placeholder="••••••"
                  placeholderTextColor={theme.textMuted}
                  keyboardType="number-pad"
                  maxLength={OTP_LENGTH}
                  autoFocus
                  autoComplete="one-time-code"
                  textContentType="oneTimeCode"
                  accessibilityLabel={t('enterCode')}
                  style={[inputStyle, styles.codeInput]}
                />
                <View style={styles.errorSlot}>
                  {error ? <Text style={styles.error}>{t(ERROR_KEYS[error])}</Text> : null}
                </View>
                <CustomButton
                  label={t('verifyCode')}
                  variant="success"
                  size="lg"
                  fullWidth
                  loading={busy}
                  disabled={code.length !== OTP_LENGTH}
                  onPress={() => verify(code)}
                />
                <View style={styles.links}>
                  <PressableScale
                    onPress={sendCode}
                    disabled={cooldown > 0 || busy}
                    accessibilityRole="button"
                    style={styles.link}
                  >
                    <Text
                      style={[
                        styles.linkText,
                        { color: cooldown > 0 ? theme.textMuted : Brand.primaryLight },
                      ]}
                    >
                      {cooldown > 0 ? `${t('resendIn')} ${cooldown}s` : t('resendCode')}
                    </Text>
                  </PressableScale>
                  <PressableScale
                    onPress={() => {
                      setStep('email');
                      setError(null);
                      setCode('');
                    }}
                    accessibilityRole="button"
                    style={styles.link}
                  >
                    <Text style={[styles.linkText, { color: Brand.primaryLight }]}>
                      {t('changeEmail')}
                    </Text>
                  </PressableScale>
                </View>
                <Text style={[styles.hint, { color: theme.textMuted }]}>{t('checkSpam')}</Text>
              </>
            )}

            <View style={styles.secure}>
              <ShieldCheck size={16} color={Brand.success} />
              <Text style={[styles.hint, { color: theme.textMuted }]}>{t('loginSaved')}</Text>
            </View>
          </GlassCard>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 20,
    paddingVertical: 16,
  },
  card: { alignSelf: 'stretch', gap: 12 },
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
  body: { ...Typography.body, textAlign: 'center' },
  input: {
    borderWidth: 2,
    borderRadius: 18,
    paddingHorizontal: 18,
    paddingVertical: 14,
    ...Typography.subheading,
  },
  codeInput: {
    textAlign: 'center',
    fontFamily: Fonts.headingExtra,
    fontSize: 28,
    letterSpacing: 10,
  },
  errorSlot: { minHeight: 20, alignItems: 'center' },
  error: { ...Typography.caption, color: Brand.danger, textAlign: 'center' },
  links: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 4 },
  link: { paddingVertical: 6, paddingHorizontal: 4 },
  linkText: { ...Typography.caption, textDecorationLine: 'underline' },
  hint: { ...Typography.caption, textAlign: 'center' },
  secure: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
});
